// PROTOTYPE - NOT FOR PRODUCTION
/* Kayfabe Kings - window.SFX
 * Everything is synthesized with Web Audio (oscillators, filtered noise, envelopes, simple FM).
 * No audio files. All melodies are original. Plain script, no modules.
 * Math.random is used here for purely cosmetic sound variation only.
 * API: init(ac,dest) play(name,opts) crowd(level) music(track|null) setVolume(v) mute(b)
 */
window.SFX = (function () {
  'use strict';
  var ac = null, master, comp, shaper, sfxBus, musBus, crowdBus, noiseW, noiseB;
  var vol = 0.8, muted = false, MUSIC_LEVEL = 0.35, LOOKAHEAD = 0.25, pulseCache = {};
  var cur = null;                       // running music: {name,tr,mg,step,next,timer,done}
  var crowdSt = { level: 0, m: null, s: null, nodes: [], swellT: null, stopT: null };
  var rnd = Math.random;
  var SOUNDS = ['chair', 'cage', 'bell', 'punch', 'chop', 'kick', 'slam', 'bodyslam_big', 'thud', 'rope', 'count', 'kickout',
    'pop', 'boo', 'cheer', 'gasp', 'cash', 'click', 'page', 'phone', 'typewriter', 'news', 'bad', 'good', 'flash'];

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function now() { return ac.currentTime; }
  function wake() {                                    // resume a suspended realtime context (autoplay policy)
    try { if (ac.state === 'suspended' && !ac.startRendering) { var p = ac.resume(); if (p && p.catch) p.catch(function () { }); } } catch (e) { }
  }

  // ---------------------------------------------------------------- envelopes
  // percussive envelope: ramp up (a), optional hold, exponential decay (dec)
  function perc(p, t, v, a, dec, hold) {
    a = Math.max(a, 0.001); dec = Math.max(dec, 0.01);
    p.setValueAtTime(0.0001, t);
    p.linearRampToValueAtTime(Math.max(v, 0.0002), t + a);
    var e = t + a;
    if (hold) { p.setValueAtTime(Math.max(v, 0.0002), e + hold); e += hold; }
    p.exponentialRampToValueAtTime(0.0001, e + dec);
  }
  // sustained envelope for sequenced notes
  function adsr(p, t, dur, v, a, d, s, r) {
    var sus = Math.max(v * s, 0.0002);
    p.setValueAtTime(0.0001, t);
    p.linearRampToValueAtTime(Math.max(v, 0.0002), t + a);
    if (d > 0) p.exponentialRampToValueAtTime(sus, t + a + d);
    var end = t + Math.max(dur, a + d);
    p.setValueAtTime(d > 0 ? sus : Math.max(v, 0.0002), end);
    p.exponentialRampToValueAtTime(0.0001, end + r);
  }
  function vibrato(os, t, dur, rate, cents, delay) {
    var lo = ac.createOscillator(), lg = ac.createGain();
    lo.frequency.value = rate;
    lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(cents, t + (delay || 0.1));
    lo.connect(lg); lg.connect(os.detune);
    lo.start(t); lo.stop(t + dur + 0.1);
  }

  // ---------------------------------------------------------------- voices
  // tone: {t,type|wave,f,f2,fd,det,dur,v,a,hold,lp,lq,vib:[rate,cents],dest}
  function tone(o) {
    var t = o.t, a = o.a || 0.003, os = ac.createOscillator(), g = ac.createGain(), n = os;
    if (o.wave) os.setPeriodicWave(o.wave); else os.type = o.type || 'sine';
    os.frequency.setValueAtTime(o.f, t);
    if (o.f2) os.frequency.exponentialRampToValueAtTime(o.f2, t + (o.fd || o.dur));
    if (o.det) os.detune.value = o.det;
    if (o.lp) {
      var lf = ac.createBiquadFilter(); lf.type = 'lowpass'; lf.frequency.value = o.lp; lf.Q.value = o.lq || 0.7;
      os.connect(lf); n = lf;
    }
    n.connect(g);
    perc(g.gain, t, o.v, a, o.dur - a - (o.hold || 0), o.hold);
    g.connect(o.dest || sfxBus);
    if (o.vib) vibrato(os, t, o.dur, o.vib[0], o.vib[1], 0.12);
    os.start(t); os.stop(t + o.dur + 0.05);
    return os;
  }
  // makeup gain so narrow noise bands are not inaudible (noise level ~ bandwidth)
  function mkup(type, f, q) {
    if (type === 'highpass') return 0.7;
    var bw = type === 'lowpass' ? f : f / (q || 1);
    return Math.min(14, Math.max(0.6, 0.6 * Math.sqrt(22050 / bw)));
  }
  // nz: {t,dur,v,a,hold,type,f,f2,q,brown,dest}
  function nz(o) {
    var t = o.t, a = o.a || 0.002, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    var type = o.type || 'bandpass', fc = o.f || 1000, q = o.q || 1;
    s.buffer = o.brown ? noiseB : noiseW; s.loop = true;
    f.type = type; f.frequency.setValueAtTime(fc, t);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + o.dur);
    f.Q.value = q;
    perc(g.gain, t, o.v * (o.brown ? 1 : mkup(type, o.f2 ? Math.sqrt(fc * o.f2) : fc, q)), a, o.dur - a - (o.hold || 0), o.hold);
    s.connect(f); f.connect(g); g.connect(o.dest || sfxBus);
    s.start(t, rnd() * 2); s.stop(t + o.dur + 0.05);
  }
  // simple 2-op FM: {t,fc,ratio,idx,dur,v,dest}
  function fm(o) {
    var t = o.t, c = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain(), g = ac.createGain();
    c.frequency.value = o.fc; m.frequency.value = o.fc * o.ratio;
    mg.gain.setValueAtTime(o.fc * o.idx, t);
    mg.gain.exponentialRampToValueAtTime(Math.max(1, o.fc * o.idx * 0.02), t + o.dur);
    m.connect(mg); mg.connect(c.frequency); c.connect(g);
    perc(g.gain, t, o.v, 0.002, o.dur - 0.002); g.connect(o.dest || sfxBus);
    c.start(t); m.start(t); c.stop(t + o.dur + 0.05); m.stop(t + o.dur + 0.05);
  }
  // detuned saw "brass": f, dur, v, {lp:[start,peak,end mult], vib:[rate,cents,delay], f2, dest}
  function saws(t, f, dur, v, o) {
    o = o || {};
    [-10, 0, 10].forEach(function (dt) {
      var os = ac.createOscillator(), lf = ac.createBiquadFilter(), g = ac.createGain(), L = o.lp || [1.5, 5, 2.5];
      os.type = 'sawtooth'; os.frequency.setValueAtTime(f, t);
      if (o.f2) os.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
      os.detune.value = dt;
      lf.type = 'lowpass'; lf.Q.value = 1.2;
      lf.frequency.setValueAtTime(f * L[0], t);
      lf.frequency.linearRampToValueAtTime(f * L[1], t + 0.06);
      lf.frequency.exponentialRampToValueAtTime(f * L[2], t + Math.max(dur, 0.1));
      adsr(g.gain, t, dur, v / 3, 0.015, 0.06, 0.8, 0.08);
      os.connect(lf); lf.connect(g); g.connect(o.dest || sfxBus);
      if (o.vib) vibrato(os, t, dur, o.vib[0], o.vib[1], o.vib[2] || 0.1);
      os.start(t); os.stop(t + dur + 0.2);
    });
  }
  function twang(t, base, v) {
    var c = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain(), g = ac.createGain();
    c.type = 'triangle';
    c.frequency.setValueAtTime(base * 1.7, t); c.frequency.exponentialRampToValueAtTime(base, t + 0.45);
    m.frequency.value = 24 + rnd() * 6;
    mg.gain.setValueAtTime(base * 0.9, t); mg.gain.exponentialRampToValueAtTime(1, t + 0.7);
    m.connect(mg); mg.connect(c.frequency); c.connect(g);
    perc(g.gain, t, v, 0.003, 0.7); g.connect(sfxBus);
    c.start(t); m.start(t); c.stop(t + 0.8); m.stop(t + 0.8);
  }
  function rattle(t, n, span, v, fLo, fHi) {      // mat/board rattle: short random bandpassed bursts
    for (var i = 0; i < n; i++)
      nz({ t: t + (i / n) * span + rnd() * 0.02, dur: 0.04 + rnd() * 0.05, v: v * (1 - i / (n + 2)),
        type: 'bandpass', f: fLo + rnd() * (fHi - fLo), q: 3 });
  }

  // ---------------------------------------------------------------- one-shot SFX
  var S = {};
  S.bell = function (t, o) {
    var n = Math.max(1, (o.times | 0) || 1), gap = o.gap || 0.36, base = o.pitch || 560;
    var P = [[1, 1, 1.5], [1.59, 0.8, 1.2], [2.14, 0.65, 1.0], [2.66, 0.5, 0.8], [3.01, 0.45, 0.7], [4.2, 0.3, 0.5], [5.43, 0.2, 0.35]];
    for (var k = 0; k < n; k++) {
      var tk = t + k * gap;
      nz({ t: tk, dur: 0.05, v: 0.3, type: 'bandpass', f: 3200, q: 1.5 });
      tone({ t: tk, type: 'square', f: base * 0.5, f2: base * 0.25, dur: 0.06, v: 0.1, lp: 1500 });
      P.forEach(function (p) { tone({ t: tk, f: base * p[0] * (1 + rnd() * 0.004), dur: p[2] + 0.3, v: 0.13 * p[1], a: 0.002 }); });
      fm({ t: tk, fc: base, ratio: 1.4142, idx: 2.2, dur: 1.2, v: 0.15 });
    }
  };
  S.punch = function (t) {
    nz({ t: t, dur: 0.09, v: 0.7, type: 'bandpass', f: 1500, f2: 500, q: 0.8 });
    tone({ t: t, f: 160, f2: 50, dur: 0.16, v: 0.9 });
  };
  S.chop = function (t) {
    nz({ t: t, dur: 0.03, v: 0.8, type: 'highpass', f: 3500, q: 0.7 });
    nz({ t: t, dur: 0.12, v: 0.5, type: 'bandpass', f: 2200, f2: 900, q: 1.2 });
    tone({ t: t, type: 'triangle', f: 220, f2: 90, dur: 0.1, v: 0.6 });
  };
  S.kick = function (t) {
    nz({ t: t, dur: 0.12, v: 0.55, type: 'lowpass', f: 1800, f2: 300, q: 0.7 });
    tone({ t: t, f: 130, f2: 40, dur: 0.22, v: 0.95 });
    tone({ t: t, type: 'square', f: 90, f2: 45, dur: 0.05, v: 0.2, lp: 800 });
  };
  S.slam = function (t) {
    tone({ t: t, f: 95, f2: 28, fd: 0.5, dur: 0.7, v: 0.9 });
    nz({ t: t, dur: 0.35, v: 0.7, type: 'lowpass', f: 900, f2: 120, q: 0.7 });
    rattle(t + 0.03, 9, 0.4, 0.22, 2500, 5000);
  };
  S.bodyslam_big = function (t) {
    tone({ t: t, f: 70, f2: 20, fd: 0.9, dur: 1.2, v: 0.8 });
    tone({ t: t, f: 140, f2: 45, fd: 0.35, dur: 0.5, v: 0.45 });
    tone({ t: t + 0.17, f: 85, f2: 30, dur: 0.5, v: 0.3 });
    nz({ t: t, dur: 0.6, v: 0.6, type: 'lowpass', f: 1100, f2: 100, q: 0.7 });
    nz({ t: t, dur: 0.04, v: 0.7, type: 'highpass', f: 2000 });
    rattle(t + 0.04, 16, 0.9, 0.26, 1800, 5500);
  };
  S.thud = function (t) {
    tone({ t: t, f: 90, f2: 45, dur: 0.14, v: 0.9 });
    nz({ t: t, dur: 0.07, v: 0.4, type: 'lowpass', f: 400, q: 0.7 });
  };
  // v2 additions: a steel chair and the cage
  S.chair = function (t) {
    fm({ t: t, fc: 520, ratio: 2.76, idx: 3.2, dur: 0.42, v: 0.38 });
    fm({ t: t + 0.004, fc: 780, ratio: 1.41, idx: 2.4, dur: 0.3, v: 0.22 });
    tone({ t: t, f: 120, f2: 60, dur: 0.12, v: 0.7 });
    nz({ t: t, dur: 0.05, v: 0.5, type: 'highpass', f: 2500 });
  };
  S.cage = function (t) {
    tone({ t: t, f: 80, f2: 50, dur: 0.16, v: 0.8 });
    for (var k = 0; k < 7; k++) nz({ t: t + 0.02 + k * 0.035, dur: 0.05, v: 0.32 - k * 0.035, type: 'bandpass', f: 2600 + (k % 2) * 900, q: 3 });
  };
  S.rope = function (t) {
    twang(t, 190, 0.42); twang(t + 0.06, 285, 0.22);
    nz({ t: t, dur: 0.1, v: 0.3, type: 'bandpass', f: 900, f2: 300, q: 2 });
  };
  S.count = function (t, o) {
    var n = Math.max(1, (o.times | 0) || 1);
    for (var k = 0; k < n; k++) {
      var tk = t + k * 0.55;
      nz({ t: tk, dur: 0.06, v: 0.7, type: 'bandpass', f: 1800, q: 0.9 });
      nz({ t: tk, dur: 0.015, v: 0.6, type: 'highpass', f: 5000 });
      tone({ t: tk, type: 'triangle', f: 260, f2: 110, dur: 0.09, v: 0.7 });
    }
  };
  S.kickout = function (t) {
    nz({ t: t, dur: 0.38, v: 0.6, a: 0.12, type: 'bandpass', f: 250, f2: 3500, q: 1.5 });
    nz({ t: t, dur: 0.3, v: 0.25, a: 0.1, type: 'highpass', f: 2500 });
  };
  S.pop = function (t, o) {
    var d = o.dur || 1.5;
    nz({ t: t, dur: d, v: 0.7, a: 0.07, hold: 0.35, type: 'bandpass', f: 800, f2: 1200, q: 0.6 });
    nz({ t: t, dur: d, v: 0.5, a: 0.05, hold: 0.3, type: 'bandpass', f: 2400, q: 0.5 });
    nz({ t: t, dur: d, v: 0.6, a: 0.07, hold: 0.35, type: 'lowpass', f: 350, brown: true });
    for (var i = 0; i < 4; i++) {
      var f = 380 + rnd() * 200;
      tone({ t: t + 0.03 * i, type: 'sawtooth', f: f, f2: f * 1.3, fd: 0.5, dur: 0.9, v: 0.05, a: 0.05, lp: 1600, vib: [6, 25] });
    }
  };
  S.boo = function (t) {
    var d = 1.5;
    nz({ t: t, dur: d, v: 0.55, a: 0.18, hold: 0.7, type: 'bandpass', f: 330, q: 2.5 });
    nz({ t: t, dur: d, v: 0.3, a: 0.18, hold: 0.7, type: 'bandpass', f: 760, q: 2.5 });
    nz({ t: t, dur: d, v: 0.5, a: 0.1, hold: 0.7, type: 'lowpass', f: 250, brown: true });
    [98, 103, 108].forEach(function (f, i) {
      tone({ t: t + i * 0.02, type: 'sawtooth', f: f * 1.12, f2: f * 0.86, fd: d, dur: d, v: 0.16, a: 0.2, hold: 0.6, lp: 520, lq: 2, vib: [5, 18] });
    });
  };
  S.cheer = function (t) {
    var d = 1.4;
    nz({ t: t, dur: d, v: 0.6, a: 0.1, hold: 0.5, type: 'bandpass', f: 900, f2: 1300, q: 1.5 });
    nz({ t: t, dur: d, v: 0.35, a: 0.1, hold: 0.45, type: 'bandpass', f: 2600, q: 0.8 });
    for (var i = 0; i < 4; i++) {
      var f = 500 + rnd() * 300;
      tone({ t: t + rnd() * 0.3, type: 'sawtooth', f: f, f2: f * 1.28, fd: 0.35, dur: 0.8, v: 0.07, a: 0.04, lp: 1800, vib: [6, 20] });
    }
  };
  S.gasp = function (t) {
    nz({ t: t, dur: 0.6, v: 0.55, a: 0.28, hold: 0.05, type: 'bandpass', f: 500, f2: 1800, q: 2 });
    nz({ t: t, dur: 0.5, v: 0.25, a: 0.25, type: 'highpass', f: 3500 });
    for (var i = 0; i < 3; i++)
      tone({ t: t + 0.05 * i, type: 'triangle', f: 330 + i * 20, f2: 420, dur: 0.6, v: 0.09, a: 0.2, lp: 800 });
  };
  S.cash = function (t) {
    nz({ t: t, dur: 0.05, v: 0.5, type: 'bandpass', f: 1800, q: 1.5 });
    tone({ t: t, type: 'square', f: 200, f2: 80, dur: 0.07, v: 0.22, lp: 1500 });
    var u = t + 0.09, i;
    [[2637, 0.28, 1.1], [3520, 0.2, 0.9], [4186, 0.13, 0.7], [5274, 0.08, 0.5]].forEach(function (p) {
      tone({ t: u, f: p[0], dur: p[2], v: p[1] * 0.9, a: 0.002 });
    });
    fm({ t: u, fc: 2093, ratio: 2.76, idx: 1.2, dur: 0.8, v: 0.15 });
    for (i = 0; i < 7; i++) nz({ t: u + 0.12 + i * 0.035 + rnd() * 0.015, dur: 0.03, v: 0.3, type: 'bandpass', f: 3500 + rnd() * 2500, q: 4 });
    for (i = 0; i < 4; i++) tone({ t: u + 0.18 + rnd() * 0.3, f: 3000 + rnd() * 2500, dur: 0.12, v: 0.1 });
  };
  S.click = function (t) {
    tone({ t: t, type: 'square', f: 1500, f2: 900, dur: 0.03, v: 0.5, lp: 4000 });
    nz({ t: t, dur: 0.012, v: 0.5, type: 'highpass', f: 3000 });
  };
  S.page = function (t) {
    nz({ t: t, dur: 0.16, v: 0.25, a: 0.01, type: 'highpass', f: 3500, f2: 7000 });
    for (var i = 0; i < 4; i++) nz({ t: t + i * 0.03, dur: 0.05, v: 0.3, type: 'bandpass', f: 4000 + rnd() * 3000, q: 0.8 });
  };
  S.phone = function (t, o) {
    var rings = Math.max(1, (o.times | 0) || 1);
    function burst(s) {
      var d = 0.4, env = ac.createGain(), am = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
      am.gain.value = 0.5; lfo.type = 'square'; lfo.frequency.value = 22; lg.gain.value = 0.5;
      lfo.connect(lg); lg.connect(am.gain);
      adsr(env.gain, s, d, 0.35, 0.005, 0, 1, 0.03);
      [1380, 1500].forEach(function (f) {
        var os = ac.createOscillator(); os.type = 'triangle'; os.frequency.value = f;
        os.connect(am); os.start(s); os.stop(s + d + 0.1);
      });
      am.connect(env); env.connect(sfxBus); lfo.start(s); lfo.stop(s + d + 0.1);
    }
    for (var r = 0; r < rings; r++) { burst(t + r * 1.5); burst(t + r * 1.5 + 0.55); }
  };
  S.typewriter = function (t, o) {
    var n = o.n || 8, tt = t;
    for (var i = 0; i < n; i++) {
      nz({ t: tt, dur: 0.025, v: 0.5, type: 'bandpass', f: 2800, q: 2 });
      tone({ t: tt, type: 'square', f: 220, f2: 110, dur: 0.03, v: 0.2, lp: 1200 });
      tt += 0.07 + rnd() * 0.07;
    }
    if (o.ding) tone({ t: tt + 0.05, f: 2200, dur: 0.6, v: 0.2 });
  };
  S.news = function (t) {
    var N = [[392, 0, 0.16], [392, 0.18, 0.16], [587.33, 0.36, 0.16], [783.99, 0.54, 0.95]];
    N.forEach(function (n, i) {
      saws(t + n[1], n[0], n[2], 0.3, { lp: [1.5, 5, 2.5] });
      if (i === 3) saws(t + n[1], n[0] / 2, n[2], 0.2, { lp: [2, 4, 2] });
    });
    tone({ t: t + 0.54, f: 110, f2: 50, dur: 0.5, v: 0.5 });
    nz({ t: t + 0.54, dur: 0.9, v: 0.15, type: 'highpass', f: 5000 });
  };
  S.bad = function (t) {
    var N = [[233.08, 0, 0.36], [220, 0.4, 0.36], [207.65, 0.8, 0.36], [196, 1.2, 1.0]];
    N.forEach(function (n, i) {
      saws(t + n[1], n[0], n[2], 0.3, { lp: [1.2, 3, 1.5], vib: [5.5, i === 3 ? 40 : 15, 0.05], f2: i === 3 ? n[0] * 0.93 : 0 });
    });
    tone({ t: t + 1.2, type: 'triangle', f: 98, f2: 92, dur: 1, v: 0.4 });
  };
  S.good = function (t) {
    [[523.25, 0, 0.09], [659.25, 0.09, 0.09], [783.99, 0.18, 0.09], [1046.5, 0.27, 0.5]].forEach(function (n) {
      tone({ t: t + n[1], type: 'square', f: n[0], dur: n[2] + 0.06, v: 0.2, lp: 4000, a: 0.004 });
    });
    [523.25, 659.25, 783.99].forEach(function (f) { tone({ t: t + 0.27, type: 'square', f: f, dur: 0.55, v: 0.08, lp: 2500 }); });
    tone({ t: t + 0.27, type: 'triangle', f: 130.8, dur: 0.55, v: 0.4 });
  };
  S.flash = function (t) {
    tone({ t: t, f: 1200, f2: 6500, dur: 0.3, v: 0.16, a: 0.02 });
    nz({ t: t + 0.3, dur: 0.07, v: 0.6, type: 'highpass', f: 3000 });
    tone({ t: t + 0.3, f: 800, f2: 200, dur: 0.09, v: 0.3 });
  };

  // ---------------------------------------------------------------- crowd bed
  function crowdOn() {
    var c = crowdSt, t = now();
    c.m = ac.createGain(); c.m.gain.value = 0;
    c.s = ac.createGain(); c.s.gain.value = 0.7;
    c.s.connect(c.m); c.m.connect(crowdBus); c.nodes = [];
    function layer(buf, type, f, q, g, rate, lfoHz, lfoD) {
      var src = ac.createBufferSource(), fl = ac.createBiquadFilter(), gg = ac.createGain();
      src.buffer = buf; src.loop = true; src.playbackRate.value = rate;
      fl.type = type; fl.frequency.value = f; fl.Q.value = q; gg.gain.value = g;
      src.connect(fl); fl.connect(gg); gg.connect(c.s);
      c.nodes.push(src);
      if (lfoHz) {
        var lo = ac.createOscillator(), ld = ac.createGain();
        lo.frequency.value = lfoHz; ld.gain.value = lfoD; lo.connect(ld); ld.connect(fl.frequency); lo.start(t);
        c.nodes.push(lo);
      }
      src.start(t, rnd() * 2);
    }
    layer(noiseW, 'bandpass', 480, 0.8, 0.6 * mkup('bandpass', 480, 0.8), 0.97, 0.11, 90);
    layer(noiseW, 'bandpass', 1300, 0.6, 0.35 * mkup('bandpass', 1300, 0.6), 1.03, 0.17, 260);
    layer(noiseW, 'bandpass', 2600, 0.7, 0.1 * mkup('bandpass', 2600, 0.7), 1.0, 0.23, 500);
    layer(noiseB, 'lowpass', 300, 0.7, 0.8, 1.0, 0, 0);
    (function swell() {
      if (!crowdSt.s) return;
      var big = rnd() < 0.15;
      crowdSt.s.gain.setTargetAtTime(big ? 1 : 0.45 + rnd() * 0.45, now(), 0.6);
      crowdSt.swellT = setTimeout(swell, 1200 + rnd() * 2200);
    })();
  }
  function crowdOff() {
    var c = crowdSt;
    clearTimeout(c.swellT); clearTimeout(c.stopT); c.swellT = c.stopT = null;
    c.nodes.forEach(function (n) { try { n.stop(); } catch (e) { } });
    try { if (c.m) c.m.disconnect(); } catch (e) { }
    c.nodes = []; c.m = c.s = null;
  }

  // ---------------------------------------------------------------- music
  var NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function mf(s) {
    var m = /^([A-G])([#b]?)(-?\d)$/.exec(s);
    if (!m) return 0;
    var n = NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12;
    return 440 * Math.pow(2, (n - 69) / 12);
  }
  function pw(d) {
    if (!pulseCache[d]) {
      var N = 48, re = new Float32Array(N), im = new Float32Array(N);
      for (var n = 1; n < N; n++) {
        var k = 2 / (n * Math.PI), s = Math.sin(n * Math.PI * d);
        re[n] = k * s * Math.cos(n * Math.PI * d); im[n] = k * s * s;
      }
      pulseCache[d] = ac.createPeriodicWave(re, im);
    }
    return pulseCache[d];
  }
  // pattern helpers: R maps a 16-char rhythm to a bar of tokens ('=' sustain, '.' rest)
  function R(rh, map) {
    return rh.replace(/\s/g, '').split('').map(function (c) { return c === '=' ? '=' : (map[c] || '-'); }).join(' ');
  }
  function ARP(n) { return [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 3, 2, 1, 2].map(function (i) { return n[i]; }).join(' '); }
  var Z = '- - - - - - - - - - - - - - - -';

  var TR = {};
  (function () {
    // ---- TITLE: bombastic arena-rock riff, E minor, 140 bpm, 8 bars
    var GA = 'x.xx.xxx.xx.xxx.', GB = 'x===..x.x=..x.x=', GC = 'xxxxxxxxxxxxxxxx';
    var Em = 'E3+B3', Cc = 'C3+G3', Dd = 'D3+A3', Gg = 'G3+D4', Bb = 'B2+F#3';
    var BA = 'x.x.x.x.x.x.x.x.', BB = 'xxoxxoxxxxoxxoxx';
    TR.title = {
      bpm: 140, bars: 8, loop: true, swing: 0,
      ch: [
        { w: 'p25', v: 0.24, a: 0.003, d: 0.09, s: 0.75, r: 0.04, gate: 0.85, lp: 3600,
          bars: [R(GA, { x: Em }), R(GA, { x: Em }), R(GB, { x: Cc }), R(GB, { x: Dd }), R(GA, { x: Em }), R(GA, { x: Gg }), R(GB, { x: Cc }), R(GC, { x: Bb })] },
        { w: 'p50', v: 0.2, a: 0.01, d: 0.05, s: 0.85, r: 0.05, gate: 0.95, vib: [5.5, 14],
          bars: [
            'E5 - - G5 - - B5 - A5 - G5 - E5 = - -',
            'G5 - - A5 - - B5 = = = D6 - B5 - - -',
            'C6 - - B5 - - G5 - E5 - G5 - A5 = = =',
            'F#5 - - A5 - - D6 = = = C#6 - A5 = = -',
            'E5 - E5 G5 - - B5 - D6 - B5 - G5 - E5 -',
            'G5 - - B5 - - D6 - E6 = = = D6 = B5 -',
            'E6 - - D6 - - C6 - B5 - C6 - D6 - E6 -',
            'F#6 = = = E6 - D6 - B5 = = = = = = ='] },
        { w: 'tri', v: 0.55, a: 0.004, d: 0.05, s: 0.9, r: 0.04, gate: 0.8,
          bars: [R(BB, { x: 'E2', o: 'E3' }), R(BB, { x: 'E2', o: 'E3' }), R(BA, { x: 'C3' }), R(BA, { x: 'D3' }),
            R(BB, { x: 'E2', o: 'E3' }), R(BB, { x: 'G2', o: 'G3' }), R(BA, { x: 'C3' }), R(BB, { x: 'B2', o: 'B3' })] }
      ],
      dr: { v: 1, bars: ['x.h.S.h.K.K.S.h.', 'K.h.S.h.K.KkS.h.', 'K.h.S.h.K.K.S.h.', 'K.h.S.hsK.K.StSt',
        'x.hkS.h.K.K.S.h.', 'K.hkS.h.K.KkS.h.', 'K.hkS.h.K.K.S.h.', 'K.h.s.s.s.s.tttt'] }
    };

    // ---- OFFICE: laid-back synth funk, D dorian, 100 bpm, swung 16ths
    var St1 = '..x...x...x..x..', St2 = '..x..x....x.x...';
    var Dm9 = 'F4+A4+C5+E5', G9 = 'B3+D4+F4+A4', CM7 = 'E4+G4+B4+D5', Am7 = 'E4+G4+A4+C5', Dm7 = 'F4+A4+C5+D5', G7 = 'B3+D4+F4+G4';
    TR.office = {
      bpm: 100, bars: 8, loop: true, swing: 0.12,
      ch: [
        { w: 'p50', v: 0.36, a: 0.003, d: 0.07, s: 0.6, r: 0.04, gate: 0.8, lp: 900, lq: 2,
          bars: [
            'D2! - - D2 - D3 - - A2 - - F2 A2 - C3 -',
            'D2! - - D2 - D3 - - A2 - D3! - C3 - A2 -',
            'G2! - - G2 - G3 - - D3 - - B2 D3 - F3 -',
            'G2! - - G2 - G3 - - D3 - G3! - F3 - D3 -',
            'C2! - - C2 - C3 - - G2 - - E2 G2 - B2 -',
            'A2! - - A2 - A3 - - E3 - - C3 E3 - G3 -',
            'D2! - - D2 - D3 - - A2 - F2 - A2 - C3 D3',
            'G2! - G2 - - B2 D3 - F3 - G3! - F3 - D3 B2'] },
        { w: 'p25', v: 0.16, a: 0.002, d: 0.12, s: 0.15, r: 0.06, gate: 0.6, lp: 3000,
          bars: [R(St1, { x: Dm9 }), R(St2, { x: Dm9 }), R(St1, { x: G9 }), R(St2, { x: G9 }),
            R(St1, { x: CM7 }), R(St1, { x: Am7 }), R(St2, { x: Dm7 }), R(St1, { x: G7 })] },
        { w: 'p25', v: 0.16, a: 0.01, d: 0.05, s: 0.8, r: 0.08, gate: 0.9, lp: 2500, vib: [5, 10],
          bars: [
            '- - - - A4 - C5 - D5 = = - C5 - A4 -',
            'F4 = - - - - A4 - G4 - F4 - E4 = = -',
            '- - D5 - - B4 - - D5 - F5 - E5 = = -',
            'D5 = = = - - B4 - A4 - B4 - D5 = = -',
            'E5 - - D5 - - B4 - - - G4 - B4 = = -',
            'A4 - C5 - E5 = = - D5 - C5 - A4 = = -',
            'F5 = - E5 - D5 - - C5 - A4 - - - D5 -',
            'B4 - D5 - F5 - E5 - D5 = = = - - - -'] }
      ],
      dr: { v: 0.8, bars: ['K.hhS.hhK.hKS.h.', 'K.hhS.hhK.hKS.h.', 'K.hhS.hhK.hkS.ho', 'K.hhS.hhK.hKS.h.',
        'K.hhS.hhK.hKS.h.', 'K.hhS.hhK.hKS.h.', 'K.hhS.hhK.hkS.ho', 'K.hhS.hhK.hkSsSs'] }
    };

    // ---- SHOW: entrance hype, A minor, 150 bpm, four on the floor
    var Am = 'A3+C4+E4', Fm = 'F3+A3+C4', Gm = 'G3+B3+D4', Ee = 'E3+G#3+B3', SX = 'x..x..x...x.....';
    TR.show = {
      bpm: 150, bars: 8, loop: true, swing: 0,
      ch: [
        { w: 'p25', v: 0.14, a: 0.002, d: 0.05, s: 0.5, r: 0.03, gate: 0.7, lp: 4500,
          bars: [ARP(['A3', 'C4', 'E4', 'A4']), ARP(['F3', 'A3', 'C4', 'F4']), ARP(['C4', 'E4', 'G4', 'C5']), ARP(['G3', 'B3', 'D4', 'G4']),
            ARP(['A3', 'C4', 'E4', 'A4']), ARP(['F3', 'A3', 'C4', 'F4']), ARP(['G3', 'B3', 'D4', 'G4']), ARP(['E3', 'G#3', 'B3', 'E4'])] },
        { w: 'p50', v: 0.2, a: 0.01, d: 0.05, s: 0.85, r: 0.05, gate: 0.95, vib: [6, 14],
          bars: [
            'A4 - - - C5 - - - E5 = = = D5 - C5 -',
            'A4 - - - C5 - - - F5 = = = E5 - C5 -',
            'G4 - - - C5 - - - E5 = = = G5 - E5 -',
            'D5 - - - G5 - - - B5 = = = A5 - G5 -',
            'A5 = = - E5 - A5 - C6 = = = B5 - A5 -',
            'A5 = = - F5 - A5 - C6 = = = A5 - F5 -',
            'B5 - B5 - D6 = = = B5 - G5 - B5 = = -',
            'E6 = = = D6 - C6 - B5 - G#5 - E5 = = ='] },
        { w: 'saw', v: 0.14, a: 0.004, d: 0.1, s: 0.4, r: 0.06, gate: 0.8, lp: 2500,
          bars: [Z, Z, Z, Z, R(SX, { x: Am }), R(SX, { x: Fm }), R(SX, { x: Gm }), R('x.x.x.x.x.x.xxxx', { x: Ee })] },
        { w: 'tri', v: 0.5, a: 0.004, d: 0.05, s: 0.9, r: 0.04, gate: 0.9,
          bars: ['A2', 'F2', 'C3', 'G2', 'A2', 'F2', 'G2', 'E2'].map(function (n, i) {
            var oc = n.charAt(0) + '3'; if (i === 2) oc = 'C4';
            return R('x=o=x=o=x=o=x=o=', { x: n, o: oc });
          }) }
      ],
      dr: { v: 1, bars: ['x.o.B.o.k.o.B.o.', 'k.o.B.o.k.o.B.o.', 'k.o.B.o.k.o.B.o.', 'k.o.B.o.k.s.sstt',
        'x.o.B.o.k.o.B.o.', 'k.ohB.ohk.ohB.oh', 'k.ohB.ohk.ohB.oh', 'k.s.B.s.k.s.sstt'] }
    };

    // ---- WIN: short triumphant jingle, C major, non-loop
    TR.win = {
      bpm: 150, bars: 2, loop: false, swing: 0,
      ch: [
        { w: 'p50', v: 0.24, a: 0.005, d: 0.05, s: 0.85, r: 0.1, gate: 0.95, vib: [6, 12],
          bars: ['C5 - E5 - G5 - C6 - - - G5 - C6 = = =', 'E6 - - D6 - E6 - G6 = = = = = = = =']},
        { w: 'p25', v: 0.15, a: 0.004, d: 0.1, s: 0.5, r: 0.12, gate: 0.95, lp: 3500,
          bars: [R('x...x...x...x...', { x: 'C4+E4+G4' }), R('x===============', { x: 'C4+E4+G4+C5' })] },
        { w: 'tri', v: 0.5, a: 0.004, d: 0.05, s: 0.9, r: 0.1, gate: 0.9,
          bars: [R('x.x.x.x.x.x.x.x.', { x: 'C3' }), R('x===============', { x: 'C3' })] }
      ],
      dr: { v: 1, bars: ['x.h.s.h.k.h.sstt', 'x...............'] }
    };

    // ---- LOSE: short sad jingle, A minor, non-loop
    TR.lose = {
      bpm: 66, bars: 1, loop: false, swing: 0,
      ch: [
        { w: 'p50', v: 0.22, a: 0.01, d: 0.1, s: 0.8, r: 0.25, gate: 0.97, lp: 2200, vib: [5, 18],
          bars: ['E5 = = - D5 = = - C5 = = - A4 = = =']},
        { w: 'p25', v: 0.14, a: 0.01, d: 0.15, s: 0.6, r: 0.25, gate: 0.97, lp: 1800,
          bars: [R('x=======y=======', { x: 'A3+C4+E4', y: 'F3+A3+C4' })] },
        { w: 'tri', v: 0.5, a: 0.01, d: 0.05, s: 0.9, r: 0.2, gate: 0.97,
          bars: [R('x=======y=======', { x: 'A2', y: 'F2' })] }
      ],
      dr: { v: 0.9, bars: ['x...........t...'] }
    };
  })();

  function buildEv(bars) {
    var toks = [], i;
    bars.forEach(function (b, bi) {
      var a = b.trim().split(/\s+/);
      if (a.length !== 16) console.warn('SFX: bar ' + bi + ' has ' + a.length + ' tokens: ' + b);
      while (a.length < 16) a.push('-');
      toks = toks.concat(a.slice(0, 16));
    });
    var ev = new Array(toks.length);
    for (i = 0; i < toks.length; i++) {
      var tk = toks[i]; ev[i] = null;
      if (tk === '-' || tk === '=') continue;
      var len = 1; while (i + len < toks.length && toks[i + len] === '=') len++;
      ev[i] = { f: tk.replace('!', '').split('+').map(mf), len: len, acc: tk.slice(-1) === '!' };
    }
    return ev;
  }
  function prep(tr) {
    if (tr.p) return tr.p;
    var p = { ch: tr.ch.map(function (c) { return { c: c, ev: buildEv(c.bars) }; }), dr: [] };
    if (tr.dr) {
      tr.dr.bars.forEach(function (b, i) {
        var s = b.replace(/\s/g, '');
        if (s.length !== 16) console.warn('SFX: drum bar ' + i + ' has ' + s.length + ' steps: ' + b);
        p.dr = p.dr.concat(s.split(''));
      });
    }
    return (tr.p = p);
  }
  var WAVES = { p12: 0.125, p25: 0.25, p50: 0.5 }, TYPES = { tri: 'triangle', saw: 'sawtooth', sq: 'square', sin: 'sine' };

  function playNote(c, ev, t, sd, dest) {
    var dur = ev.len * sd * (c.gate || 0.92), n = ev.f.length, v = c.v / Math.pow(n, 0.6);
    ev.f.forEach(function (f) {
      var os = ac.createOscillator(), g = ac.createGain(), out = os;
      if (WAVES[c.w]) os.setPeriodicWave(pw(WAVES[c.w])); else os.type = TYPES[c.w] || 'square';
      os.frequency.setValueAtTime(f, t);
      if (c.lp) {
        var lf = ac.createBiquadFilter(); lf.type = 'lowpass'; lf.frequency.value = c.lp; lf.Q.value = c.lq || 0.7;
        os.connect(lf); out = lf;
      }
      out.connect(g); g.connect(dest);
      adsr(g.gain, t, dur, v, c.a || 0.005, c.d || 0, c.s == null ? 1 : c.s, c.r || 0.04);
      if (c.vib && ev.len >= 3) vibrato(os, t, dur, c.vib[0], c.vib[1], 0.15);
      os.start(t); os.stop(t + dur + (c.r || 0.04) + 0.05);
    });
    if (ev.acc) {                                     // slap-ish pop: octave blip + string click
      tone({ t: t, type: 'square', f: ev.f[0] * 2, f2: ev.f[0] * 4, dur: 0.045, v: c.v * 0.5, lp: 3000, dest: dest });
      nz({ t: t, dur: 0.02, v: 0.25, type: 'bandpass', f: 2200, q: 2, dest: dest });
    }
  }
  var DR = {
    k: function (t, d, v) { tone({ t: t, f: 150, f2: 42, fd: 0.1, dur: 0.2, v: 0.95 * v, dest: d }); nz({ t: t, dur: 0.02, v: 0.3 * v, type: 'highpass', f: 2500, dest: d }); },
    s: function (t, d, v) { nz({ t: t, dur: 0.14, v: 0.55 * v, type: 'bandpass', f: 2200, f2: 1400, q: 0.8, dest: d }); tone({ t: t, type: 'triangle', f: 210, f2: 130, dur: 0.09, v: 0.45 * v, dest: d }); },
    h: function (t, d, v) { nz({ t: t, dur: 0.04, v: 0.22 * v, type: 'highpass', f: 7500, dest: d }); },
    o: function (t, d, v) { nz({ t: t, dur: 0.22, v: 0.2 * v, type: 'highpass', f: 7000, dest: d }); },
    c: function (t, d, v) { nz({ t: t, dur: 0.9, v: 0.28 * v, type: 'highpass', f: 4500, dest: d }); },
    t: function (t, d, v, i) { var f = [210, 165, 130, 100][i & 3]; tone({ t: t, f: f, f2: f * 0.5, fd: 0.15, dur: 0.2, v: 0.6 * v, dest: d }); }
  };
  var DM = { k: 'k', K: 'kh', s: 's', S: 'sh', h: 'h', o: 'o', c: 'c', x: 'kc', B: 'ks', t: 't' };

  function playStep(m, step, t) {
    var tr = m.tr, p = prep(tr), sd = m.stepDur;
    if (tr.swing && (step & 1)) t += tr.swing * sd;
    p.ch.forEach(function (c) { var ev = c.ev[step % c.ev.length]; if (ev) playNote(c.c, ev, t, sd, m.mg); });
    if (p.dr.length) {
      var ch = DM[p.dr[step % p.dr.length]];
      if (ch) for (var i = 0; i < ch.length; i++) DR[ch.charAt(i)](t, m.mg, tr.dr.v, step);
    }
  }
  // lookahead scheduler: schedules every step whose start time falls before horizon h
  function pump(m, h) {
    var tr = m.tr, total = tr.bars * 16;
    if (m.next < now() - 0.05) m.next = now() + 0.03;       // fell behind (tab throttled): resync
    while (!m.done && m.next < h) {
      playStep(m, m.step, m.next);
      m.next += m.stepDur; m.step++;
      if (m.step >= total) {
        if (tr.loop) m.step = 0;
        else {
          m.done = true; clearInterval(m.timer);
          setTimeout(function () { if (cur === m) stopMusic(); }, Math.max(0, (m.next - now()) * 1000) + 1800);
        }
      }
    }
  }
  function stopMusic() {
    if (!cur) return;
    var m = cur; cur = null; clearInterval(m.timer);
    try { m.mg.gain.setTargetAtTime(0, now(), 0.05); } catch (e) { }
    setTimeout(function () { try { m.mg.disconnect(); } catch (e) { } }, 700);
  }
  function startMusic(name) {
    var tr = TR[name];
    if (!tr) return;
    if (cur && cur.name === name && !cur.done) return;      // already playing
    stopMusic();
    var mg = ac.createGain(); mg.gain.value = 1; mg.connect(musBus);
    var m = cur = { name: name, tr: tr, mg: mg, step: 0, next: now() + 0.06, done: false, stepDur: 60 / tr.bpm / 4, timer: null };
    pump(m, now() + LOOKAHEAD);
    if (!m.done) m.timer = setInterval(function () { if (cur !== m) { clearInterval(m.timer); return; } pump(m, now() + LOOKAHEAD); }, 40);
  }

  // ---------------------------------------------------------------- public API
  function makeNoise(kind) {
    var len = (ac.sampleRate * 3) | 0, b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0), last = 0;
    for (var i = 0; i < len; i++) {
      var w = rnd() * 2 - 1;
      if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 8; } else d[i] = w;
    }
    return b;
  }
  function applyGain() { if (master) master.gain.setTargetAtTime(muted ? 0 : vol, now(), 0.02); }

  return {
    sounds: SOUNDS,
    tracks: ['title', 'office', 'show', 'win', 'lose'],
    init: function (ctx, dest) {
      if (!ctx) return;
      if (cur) clearInterval(cur.timer);                  // re-init: forget state tied to the old context
      cur = null; clearTimeout(crowdSt.swellT); clearTimeout(crowdSt.stopT);
      crowdSt.m = crowdSt.s = null; crowdSt.nodes = []; crowdSt.level = 0; pulseCache = {};
      ac = ctx;
      master = ac.createGain(); master.gain.value = muted ? 0 : vol;
      comp = ac.createDynamicsCompressor();
      comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 8; comp.attack.value = 0.002; comp.release.value = 0.15;
      shaper = ac.createWaveShaper();                      // soft clip: output can never reach 1.0 (max 0.95)
      var n = 1024, cv = new Float32Array(n);
      for (var i = 0; i < n; i++) cv[i] = 0.95 * Math.tanh(i / (n - 1) * 2 - 1) / Math.tanh(1);
      shaper.curve = cv; shaper.oversample = '2x';
      master.connect(comp); comp.connect(shaper); shaper.connect(dest || ac.destination);
      sfxBus = ac.createGain(); sfxBus.connect(master);
      crowdBus = ac.createGain(); crowdBus.gain.value = 0.8; crowdBus.connect(master);
      musBus = ac.createGain(); musBus.gain.value = MUSIC_LEVEL; musBus.connect(master);
      noiseW = makeNoise('white'); noiseB = makeNoise('brown');
    },
    play: function (name, opts) {
      if (!ac || muted || vol <= 0) return;
      var f = S[name]; if (!f) return;
      try {
        wake();
        f(now() + 0.005, opts || {});
      } catch (e) { console.error('SFX.play(' + name + ')', e); }
    },
    crowd: function (level) {
      if (!ac) return;
      try {
        level = clamp(+level || 0, 0, 1);
        var c = crowdSt, t = now(); c.level = level;
        if (level > 0) {
          clearTimeout(c.stopT); c.stopT = null;
          if (!c.m) crowdOn();
          c.m.gain.setTargetAtTime(level * 0.5, t, 0.45);
        } else if (c.m) {
          c.m.gain.setTargetAtTime(0, t, 0.25);
          if (!c.stopT) c.stopT = setTimeout(crowdOff, 1500);
        }
      } catch (e) { console.error('SFX.crowd', e); }
    },
    music: function (track) {
      if (!ac) return;
      try {
        wake();
        if (!track) stopMusic(); else startMusic(track);
      } catch (e) { console.error('SFX.music', e); }
    },
    setVolume: function (v) { vol = clamp(+v || 0, 0, 1); applyGain(); },
    mute: function (b) { muted = !!b; applyGain(); },
    _pump: function (h) { if (ac && cur) pump(cur, h); }  // test hook: schedule music up to time h (offline renders)
  };
})();
