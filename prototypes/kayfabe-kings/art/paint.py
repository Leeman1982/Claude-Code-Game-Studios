# PROTOTYPE - NOT FOR PRODUCTION
# Paints gear, tattoos, masks and muscle lines onto the body in rest-pose coordinates, and builds
# the colour ramps. Landmarks (metres): sole -.82, knee -.30, crotch .06, waist .22, navel .24,
# pec line .44, collar .64, chin .71, mouth .752, eyes .821, hairline .885, crown .93.
import numpy as np, colorsys
MATS = ['skin', 'hair', 'gear', 'gear2', 'boots', 'lace', 'knee', 'tape', 'white', 'black', 'gold', 'lips', 'mask', 'mask2', 'paint', 'paint2',
        'shirt', 'ink', 'metal', 'wood', 'eyew', 'eyed', 'brow', 'glass', 'belt', 'acc', 'acc2', 'mouth', 'blood', 'lash', 'bottle']
M = {m: i for i, m in enumerate(MATS)}
NS = 6
def rgb(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
def ramp(h, kind=''):
    """Six tones, dark to light. Shadows turn toward red-violet, lights toward yellow, as arcade artists did."""
    r, g, b = rgb(h); hh, l, s = colorsys.rgb_to_hls(r, g, b); out = []
    if kind == 'skin':                  # wide steps: maroon lines, warm middle, cream shine
        l = min(l, .645); s = max(s, .62); tp = min(.93, l + .33)
        for a, dh, ds in ((.24, -.050, 1.05), (.50, -.036, .92), (.76, -.024, .88), (1.02, -.012, .94), (1.5, .000, 1.0), (2.0, .016, 1.1)):
            c = colorsys.hls_to_rgb((hh + dh) % 1, l * a if a <= 1 else l + (tp - l) * (a - 1), min(1, s * ds)); out.append(tuple(int(round(max(0, min(1, v)) * 255)) for v in c))
        return out
    else:
        ks = [(.26, 0, 1.0), (.45, 0, 1.05), (.66, 0, 1.05), (.90, 0, 1.0), (1.16, 0, .98), (1.52, 0, .9)]
    for k, dh, ds in ks:
        if s < .08 and kind != 'skin':      # neutrals: blue shadows
            t = (.10 + .90 * l * k) if l < .3 else l * (.30 + .70 * k / 1.05); t = min(1, t)
            c = (t * (.93 if k < .9 else 1), t * (.95 if k < .9 else 1), min(1, t * (1.12 if k < .9 else 1.0) + (.03 if k < .5 else 0)))
        else:
            tow = .72 if kind != 'skin' else 0
            hs = hh + dh
            if kind != 'skin':              # nudge hue: dark -> violet, light -> yellow
                d = ((.75 if k < .9 else .15) - hh + .5) % 1 - .5; hs = hh + d * (.10 * abs(1 - k) if abs(d) < .45 else 0)
            c = colorsys.hls_to_rgb(hs % 1, min(.95, max(.03, l * k + (.05 if k > 1.2 else 0))), min(1, s * ds))
        out.append(tuple(int(round(max(0, min(1, v)) * 255)) for v in c))
    return out
SKIN = {'#4a2c1c': '#5e3a26', '#6a4228': '#7c4e30'}

def seg(p, q, X, Y): # distance from (X,Y) to a segment
    px, py = p; qx, qy = q; dx, dy = qx - px, qy - py
    t = np.clip(((X - px) * dx + (Y - py) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1)
    return np.hypot(X - px - t * dx, Y - py - t * dy)
def star(u, v, r):
    a = np.arctan2(u, v); d = np.hypot(u, v); k = np.abs(((a / (2 * np.pi) * 5) % 1) - .5) * 2     # 1 at the tips
    return d < r * (.42 + .58 * k ** 1.3)

def zones(L):
    """What the gear covers, as canonical limits."""
    g = L.get('gear', 'trunks')
    z = dict(top=None, straps=False, legs=.02, sleeve=None, waist=.215)
    if g == 'trunks': z['legs'] = -.055
    if g == 'briefs': z['legs'] = -.02
    if g in ('tights', 'jeans'): z['legs'] = -.9
    if g == 'singlet': z.update(legs=-.10, top='singlet')
    if g == 'leotard': z.update(legs='brief', top='leotard')
    if g == 'overalls': z.update(legs=-.9, top='bib')
    if g == 'longjohns': z.update(legs=-.9, top='full', sleeve=1.9)
    if g == 'halfsinglet': z.update(legs=-.9, top='onestrap')
    if g in ('suit', 'tux'): z.update(legs=-.9, top='full', sleeve=1.92)
    if g == 'striped': z.update(legs=-.9, top='full', sleeve=.55)
    if g == 'kilt': z['legs'] = -.02
    return z

def paint(L, C, aw, a, hw):
    """C: (n,3) rest coords. aw: arm weight, a: 0..1 upper arm, 1..2 forearm, >2 hand, hw: head weight. -> (material, etch)"""
    x, y, z = C[:, 0], C[:, 1], C[:, 2]; ax = np.abs(x); n = len(x)
    m = np.zeros(n, np.int8); et = np.zeros(n, np.float32)
    g = L.get('gear', 'trunks'); Z = zones(L); arm = aw > .5; tor = ~arm & (y < .69) & (hw < .5); front = z > .02
    fem = L.get('body') == 'female'
    # ---- drawn muscle lines, strongest on cut bodies
    cut = L['cut']
    if cut > 0:
        def line(d, w, k): np.maximum(et, np.clip(1 - d / w, 0, 1) * k * cut, out=et)
        t = tor & front & (y > .1)
        ln = np.full(n, 9.); ln[t] = np.minimum(seg((0, .26), (0, .60), ax[t], y[t]), 9)
        line(ln, .012, .55)
        for yy in (.405, .345, .285): 
            d = np.full(n, 9.); q = t & (ax < .085); d[q] = np.abs(y[q] - yy + .10 * ax[q]); line(d, .010, .50)
        d = np.full(n, 9.); d[t] = np.minimum(seg((.088, .40), (.070, .16), ax[t], y[t]), seg((.150, .24), (.055, .11), ax[t], y[t])); line(d, .012, .42)
        d = np.full(n, 9.); d[t] = np.minimum.reduce([seg((.015, .452), (.08, .436), ax[t], y[t]), seg((.08, .436), (.15, .462), ax[t], y[t]), seg((.15, .462), (.19, .515), ax[t], y[t])]); line(d, .016, .75)
        for k in range(3): d = np.full(n, 9.); d[t] = seg((.150, .42 - k * .045), (.112, .395 - k * .045), ax[t], y[t]); line(d, .010, .40)
        d = np.full(n, 9.); q = arm & (a > .30) & (a < .40); d[q] = np.abs(a[q] - .345) * .2; line(d, .012, .28)
        bk = tor & (z < 0); d = np.full(n, 9.); d[bk] = np.minimum(ax[bk], 9); line(d, .014, .5)
        d[bk] = np.minimum(seg((.07, .60), (.10, .46), ax[bk], y[bk]), seg((.03, .40), (.15, .52), ax[bk], y[bk])); line(d, .013, .35)
        lg = ~arm & (y < .02) & (y > -.27) & front; d = np.full(n, 9.); lx = ax - .115 - (.02 - y) * .10
        d[lg] = np.minimum(np.abs(lx[lg] - .02), seg((-.03, -.18), (.0, -.27), lx[lg], y[lg])); line(d, .010, .30)
    if L.get('chesthair'):
        q = tor & front & (y > .30) & (y < .60) & (ax < .13 - .25 * np.maximum(0, .42 - y)); h = np.sin(x * 310) * np.sin(y * 270 + x * 90)
        et[q & (h > .15)] += .30
    # ---- tattoos
    tt = L.get('tattoo')
    if tt in ('arms', 'full'):
        q = arm & (a < 1.8) & (a > .12) & ((np.sin(a * 21 + z * 30) + np.sin(y * 65 - z * 40)) > .1); m[q] = M['ink']
    if tt in ('chest', 'full'):
        q = tor & front & (y > .47) & (y < .585) & (((ax - .10) ** 2 / .0050 + (y - .525) ** 2 / .0018 < 1) & (np.sin(ax * 95) * np.sin(y * 120) > -.25)); m[q] = M['ink']
    # ---- gear
    pat = L.get('pattern'); top = Z['top']; w = Z['waist']
    bot = tor & (y < w)
    if Z['legs'] == 'brief': bot &= y > np.where(front, .035 + ax * .62, -.005 + ax * .22)
    else: bot &= y > Z['legs']
    if g == 'kilt': bot &= y > .05
    cov = bot.copy()
    if top == 'full': cov |= tor & (y < .645 - .9 * np.maximum(0, .07 - ax) * front) | (arm & (a < Z['sleeve']))
    if top == 'singlet': cov |= tor & (y < np.where(front, .36 + np.clip((ax - .035) * 3.6, 0, .30) * (ax < .125) + 9 * 0, .34 + np.clip((ax - .02) * 3, 0, .3) * (ax < .11))) & (ax < .16 - .0 * y + .05 * (y < .40))
    if top == 'leotard':
        nk = np.where(front, .52 + np.clip((ax - .03) * 1.9, 0, .15), .50 + np.clip((ax - .03) * 2, 0, .16))
        cov |= tor & (y < nk) & ((ax < .165) | (y < .47)) & (ax < .185)
    if top == 'bib': cov |= tor & ((front & (y < .43) & (ax < .115)) | (y < .27) | ((y < .66) & (np.abs(ax - .085) < .020) & (front | (y > .30))))
    if top == 'onestrap': cov |= tor & (y < .36 + np.clip((x + .02) * 2.2, -.12, .32)) & (x < .15)
    m[cov] = M['gear']
    # patterns run over the gear
    if pat:
        u = np.where(front, x, -x); 
        if pat == 'stripes': q = np.sin((x if tt is None else x) * 150) > .15
        elif pat == 'checker': q = (np.floor(x / .045) + np.floor(y / .045) + np.floor(z / .06)).astype(int) % 2 == 0
        elif pat == 'stars': q = star(((x + .5) % .10) - .05, ((y + 1 + np.floor((x + .5) / .10) % 2 * .05) % .10) - .05, .046)
        elif pat == 'lightning': yy = (y * 9) % 1; q = np.abs(ax - .165 + np.where(yy < .5, yy, 1 - yy) * .09 + (y < -.2) * .0) < .026
        elif pat == 'flames': q = y < (-.42 if Z['legs'] == -.9 else -.02) + (.17 if Z['legs'] == -.9 else .10) * np.abs(np.sin(x * 38 + z * 22)) + .05 * np.sin(x * 90)
        elif pat == 'leopard': q = np.hypot(((x * 1 + .5 + .02 * np.sin(y * 40)) % .055) - .027, ((y + z + 2) % .055) - .027) < .016
        else: q = np.zeros(n, bool)
        m[cov & q & (arm | (y < .70))] = M['gear2']
    elif g in ('tights', 'halfsinglet', 'trunks'): m[cov & bot & (np.abs(np.where(front, 0, 0) + z - .035) < .020) & (ax > .10)] = M['gear2']   # side stripe
    elif g == 'singlet':
        e = tor & cov & (ax > .118) & (y > .02) & (y < .40); m[e] = M['gear2']
    if g in ('trunks', 'briefs', 'tights', 'jeans', 'striped', 'kilt', 'overalls'): m[tor & (y < w + .004) & (y > w - .034) & cov] = M['gear2'] if g not in ('jeans', 'striped', 'overalls') else M['belt']
    if g == 'striped':                  # referee shirt
        q = cov & ((y > w) | arm); m[q] = np.where(np.sin(np.where(arm, a * .5, x)[q] * 105) > 0, M['white'], M['black']); m[cov & ~q & (m != M['belt'])] = M['gear2']
    if g in ('suit', 'tux'):
        v = tor & front & (y > .27) & (y < .66) & (ax < .012 + (y - .27) * .20); m[v] = M['shirt']
        lp = tor & front & (y > .27) & (y < .62) & (np.abs(ax - .034 - (y - .27) * .20) < .020); m[lp] = M['gear2'] if g == 'tux' else M['gear']; et[lp & (ax > .044 + (y - .27) * .20)] = .5
        if g == 'suit': m[v & (ax < .020 + (.44 - np.minimum(y, .44)) * .03) & (y < .635)] = M['gear2']
        else: m[v & (ax < .038) & (np.abs(y - .625) < .012 + ax * .35)] = M['black']
        m[tor & front & (ax < .008) & (np.abs((y % .06) - .03) < .008) & (y < .27) & (y > .12)] = M['gold']
        et[tor & front & (ax < .006) & (y < .27) & (y > .02)] = .6
        m[arm & (a > 1.80) & (a < 1.96)] = M['shirt']
        m[tor & (y > .635) & (y < .672)] = M['shirt']
    if g == 'overalls': m[tor & front & (np.hypot(ax - .085, y - .425) < .018)] = M['gold']; m[tor & front & (np.abs(y - .37) < .055) & (ax < .055) & ((np.abs(ax - .055) < .008) | (np.abs(y - .42) < .008) | (np.abs(y - .32) < .008))] = M['gear2']
    if g == 'longjohns': m[tor & front & (ax < .010) & (np.abs((y % .07) - .035) < .011) & (y > .22)] = M['white']
    # ---- boots, pads, tape
    if L.get('boots') and not arm.all():
        if g in ('suit', 'tux', 'striped'): bt = ~arm & (y < -.745)
        elif g in ('jeans', 'overalls', 'longjohns'): bt = ~arm & (y < -.60)
        else: bt = ~arm & (y < -.47 - .03 * (z < 0))
        m[bt] = M['boots']
        if y.min() < -.7 and g not in ('suit', 'tux', 'striped'):
            cx = .185 + (-.47 - y) * .09; fl = bt & (z > .035) & (np.abs(ax - cx) < .020) & (y < -.50); m[fl & (np.abs((y % .036) - .018) < .009)] = M['lace']
            m[bt & (y > (-.50 if g not in ('jeans', 'overalls', 'longjohns') else -.63))] = M['lace']
        m[bt & (y < -.803)] = M['black']
    if L.get('kneepads') and g not in ('suit', 'tux', 'striped', 'jeans', 'overalls'): m[~arm & (y < -.225) & (y > -.385)] = M['knee']
    if L.get('wristtape'): m[arm & (a > 1.62) & (a < 2.08)] = M['tape']
    if L.get('elbowpad'): m[arm & (a > .80) & (a < 1.26)] = M['knee'] if L.get('kneepads') else M['tape']
    ac = L.get('acc')
    if ac == 'armband': m[arm & (a > .52) & (a < .66)] = M['acc']
    if ac == 'glove': m[arm & (a > 1.7)] = M['acc']
    if ac == 'chain':
        d = np.minimum(seg((.115, .655), (.05, .55), ax, y), seg((.05, .55), (0, .525), ax, y)); q = tor & front & (d < .013) & (np.sin((y + ax) * 330) > -.6); m[q] = M['gold']; m[tor & front & (np.hypot(x, y - .50) < .024)] = M['gold']
    # ---- head
    hd = (hw > .5) & ~arm
    face = hd & (z > .085)
    if L.get('gear') not in ('suit', 'tux', 'striped') or True: m[hd & (np.hypot(ax * .9, (y - .751) * 2.1) < .025) & (z > .125)] = M['lips']
    st = L.get('stubbleMask')
    b = L.get('beard') or 'none'; jaw = hd & (z > .045) & (y < .772 - .28 * np.maximum(0, .125 - z) * 0) & (y < .770 + .5 * np.maximum(0, ax - .045)) & ~(hd & (y > .80))
    lipz = np.hypot(ax * .85, (y - .751) * 2.0) < .024
    must = hd & (z > .12) & (y > .757) & (y < .773) & (ax < .034)
    if b == 'stubble': et[(jaw & (z > .06)) | must] += .20
    if b == 'full': m[(jaw | must) & ~lipz] = M['hair']
    if b == 'goatee': m[((hd & (z > .115) & (ax < .030) & (y < .772)) & ~lipz) | must] = M['hair']
    if b in ('moustache', 'handlebar'): m[must] = M['hair']
    if b == 'handlebar': m[hd & (z > .10) & (np.abs(ax - .033) < .009) & (y < .772) & (y > .718)] = M['hair']
    if b == 'chops': m[hd & (z > .05) & (z < .125) & (y < .80) & (y > .735) & (ax > .038)] = M['hair']
    # brows painted for the big portraits
    m[hd & (z > .11) & (np.abs(y - .8375 + .10 * np.abs(ax - .030)) < .0055) & (ax > .012) & (ax < .050)] = M['brow']
    fp = L.get('facepaint'); f = hd & (z > .055) & (y > .705) & (y < .895)
    if fp:
        if fp == 'skull': m[f] = M['paint']; m[f & (np.hypot(ax - .031, (y - .822) * 1.05) < .023)] = M['paint2']; m[f & (ax < .012) & (np.abs(y - .790) < .012)] = M['paint2']; m[f & (np.abs(y - .752) < .013) & (ax < .040) & ((np.abs(y - .752) < .004) | (np.sin(x * 420) > .3))] = M['paint2']
        if fp == 'stripes': m[f & (np.sin((ax * .8 + y) * 190) > 0) & (y > .77)] = M['paint']; m[f & (np.sin((ax * .8 + y) * 190) <= 0) & (y > .80) & (ax > .02)] = M['paint2']
        if fp == 'star': m[f & star(ax - .031 if False else x + .031, y - .822, .045)] = M['paint']
        if fp == 'demon': m[f & (y > .79 + .5 * ax)] = M['paint']; m[f & (np.abs(ax - .031) < .010) & (y > .74)] = M['paint2']
        if fp == 'warpaint': m[f & (np.abs(y - .797) < .007) & (ax > .015)] = M['paint']; m[f & (np.abs(y - .815) < .006) & (ax > .012)] = M['paint2']
    if L.get('mask'):
        k = L['mask'].get('style', 'full'); all_ = hd & (y > .70); m[all_] = M['mask']
        m[hd & (np.hypot(ax - .031, (y - .820) * 1.1) < .026) & (z > .08)] = M['mask2']; m[hd & (ax < .007) & (z < .11)] = M['mask2']
        m[hd & (np.abs(ax - .020 - (y - .86) * .6) < .009) & (y > .845) & (z > .03)] = M['mask2']
        m[hd & (np.hypot(ax, (y - .752) * 1.6) < .031) & (z > .11)] = M['mask2']; m[hd & lipz & (z > .11)] = M['lips']; m[hd & (np.hypot(ax - .031, (y - .821) * 1.6) < .017) & (z > .09)] = M['skin']
    m[hd & (np.hypot(ax - .0305, (y - .8205) * 2.0) < .0135) & (z > .085)] = M['lash']
    if ac == 'headband': m[hd & (y > .862 - .02 * (z < .02)) & (y < .886 - .02 * (z < .02))] = M['acc']
    if ac == 'bandana': m[hd & (y > .872 - .25 * np.maximum(0, .06 - z)) & (y > .80)] = M['acc']
    if ac == 'eyepatch': m[hd & (((np.hypot(x + .031, y - .822) < .020) & (z > .08)) | (np.abs(y - .835 - .35 * (x + .03)) < .005))] = M['black']
    return m, et

def lift(L, C, aw, a, hw):
    """How far the clothing stands off the skin (metres)."""
    m, _ = paint({**L, 'cut': 0}, C, aw, a, hw); g = L.get('gear'); d = np.zeros(len(m)); x, y, z = np.abs(C[:, 0]), C[:, 1], C[:, 2]
    th = {'jeans': .010, 'overalls': .013, 'longjohns': .008, 'suit': .020, 'tux': .020, 'striped': .010}.get(g, .004)
    for k in ('gear', 'gear2', 'shirt', 'belt'): d[m == M[k]] = th
    if g in ('suit', 'tux', 'striped', 'overalls', 'jeans'): d[(aw < .5) & (y < -.45)] += .016
    d[(m == M['boots']) | (m == M['lace'])] = .013; d[m == M['knee']] = .010
    kn = (aw < .5) & (np.abs(y + .30) < .085)
    if L.get('kneepads') and g not in ('suit', 'tux', 'striped', 'jeans', 'overalls'): d[kn] = .012 + .022 * np.clip(1 - np.abs(y[kn] + .30) / .085, 0, 1) * (z[kn] > .02)
    d[m == M['tape']] = .005; d[(m == M['hair']) & (hw > .5)] = .011; d[(m == M['acc']) & (hw > .5)] = .007
    return d
