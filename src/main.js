import * as T from 'three';
import { FlowField, rectGrid, NAV } from './nav.js';
import { placeLabel } from './labels.js';
import { SFX, BEDS, BED_NAMES, bedLevels, BLOWS, blowClips, stepPick } from './sounds.js';
import { CLIP_BYTES, CLIP_INFO } from './sfx-data.js';
import { GORE, spray, fly, spread } from './gore.js';
import { COLLAPSE, collapse, fallSide } from './collapse.js';
import { PICTURE, createPost } from './post.js';
import { swayState, sway, bob } from './feel.js';
import { FLOORS, upperRoom, stairOf, toLocal, toWorld, elevation, stairBlocked, settleLevel } from './floors.js';
const $ = (id) => document.getElementById(id),
  V = $('view'),
  H = $('hud'),
  G = H.getContext('2d'),
  pi = Math.PI,
  { sin, cos, abs, sqrt, floor, hypot, atan2, min, max, round, exp } = Math,
  cl = (n, a = 0, b = 1) => min(b, max(a, n)),
  mix = (a, b, x) => a + (b - a) * x,
  dist = (a, b) => hypot(a.x - b.x, a.z - b.z),
  angle = (a, b) => atan2(b.x - a.x, b.z - a.z),
  wrap = (a) => atan2(sin(a), cos(a));
let seed = 4829;
function rnd() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const pick = (a) => a[floor(rnd() * a.length)],
  rand = Math.random;
const R = new T.WebGLRenderer({ canvas: V, antialias: false, alpha: false }),
  scene = new T.Scene(),
  cam = new T.PerspectiveCamera(69, 1, 0.045, 255),
  vec = new T.Vector3();
R.autoClear = false;
const A = document.createElement('canvas');
A.width = A.height = 2048;
let C = A.getContext('2d', { willReadFrequently: true }),
  id = 0;
const rect = (x, y, w, h, c) => {
    C.fillStyle = c;
    C.fillRect(x, y, w, h);
  },
  line = (x, y, u, v, w, c) => {
    C.strokeStyle = c;
    C.lineWidth = w;
    C.beginPath();
    C.moveTo(x, y);
    C.lineTo(u, v);
    C.stroke();
  },
  dot = (x, y, r, c) => {
    C.fillStyle = c;
    C.beginPath();
    C.arc(x, y, r, 0, pi * 2);
    C.fill();
  };
function tile(bg, f = () => {}, grain = 0) {
  let i = id++,
    x = (i % 16) * 128,
    y = (i >> 4) * 128;
  C.save();
  C.translate(x, y);
  C.beginPath();
  C.rect(0, 0, 128, 128);
  C.clip();
  if (bg) rect(0, 0, 128, 128, bg);
  f();
  if (grain) {
    let d = C.getImageData(x, y, 128, 128),
      a = d.data;
    for (let i = 0; i < a.length; i += 4) {
      let n = (rnd() - 0.5) * grain;
      for (let j = 0; j < 3; j++) a[i + j] += n;
    }
    C.putImageData(d, x, y);
  }
  C.restore();
  return i;
}
const grime = (n, w = 4, h = 8) => {
  for (let i = 0; i < n; i++)
    rect(rnd() * 128, rnd() * 128, rnd() * w, rnd() * h, pick(['#100a0825', '#fff5d815', '#15121018']));
};
const plain = tile('#fff'),
  rough = tile('#bbb9af', () => grime(380), 45),
  road = tile(
    '#525054',
    () => {
      grime(550, 4, 3);
      for (let j = 0; j < 6; j++) {
        let x = rnd() * 128,
          y = rnd() * 128;
        for (let k = 0; k < 10; k++) {
          let a = x + rnd() * 9 - 3,
            b = y + rnd() * 10 - 4;
          line(x, y, a, b, 0.7, '#1e1a1a88');
          x = a;
          y = b;
        }
      }
    },
    37,
  );
const grass = tile(
  '#545439',
  () => {
    grime(1100, 8, 6);
    for (let i = 0; i < 1300; i++)
      rect(rnd() * 128, rnd() * 128, 2, 1, pick(['#91824a', '#43432d', '#353623']));
  },
  45,
);
const pave = tile(
  '#83807a',
  () => {
    for (let i = 0; i <= 128; i += 32) {
      rect(i, 0, 1, 128, '#45403c');
      for (let j = 0; j <= 160; j += 64) rect(i, j - (i % 64), 32, 1, '#48433b');
    }
    grime(250);
  },
  28,
);
const brick = tile(
  '#827168',
  () => {
    for (let y = 0; y < 128; y += 8)
      for (let x = -(y % 16) * 2; x < 128; x += 32)
        rect(x, y, 31, 7, pick(['#895445', '#743c30', '#603d35', '#874738', '#724537', '#744235']));
    grime(200);
  },
  36,
);
const stone = tile(
  '#48413a',
  () => {
    for (let y = 0; y < 128; y += 16)
      for (let x = -rnd() * 25; x < 128;) {
        let w = 18 + rnd() * 22;
        rect(x, y, w - 1, 15, pick(['#897e6a', '#817666', '#6e685b', '#736963']));
        x += w;
      }
    grime(300);
  },
  42,
);
const slate = tile(
  '#292832',
  () => {
    for (let y = 0; y < 128; y += 16)
      for (let x = -(y % 32) / 2; x < 128; x += 16) {
        rect(x, y, 15, 14, pick(['#424049', '#3e3b3b', '#4d4949', '#514942']));
        rect(x, y + 1, 15, 1, '#796b64');
      }
  },
  28,
);
const wood = tile(
  '#946647',
  () => {
    for (let i = 0; i < 128; i += 16) {
      rect(i, 0, 1, 128, '#342119');
      rect(i + 1, 0, 1, 128, '#bd996e');
    }
    grime(480, 2, 38);
  },
  24,
);
const bark = tile('#4d4034', () => grime(780, 4, 40), 38);
function windowTex(lit) {
  return tile(
    '#c6b99d',
    () => {
      for (let x of [6, 67])
        for (let y of [7, 52]) {
          rect(x - 2, y - 2, 59, y == 7 ? 43 : 73, '#554e47');
          rect(x, y, 55, y == 7 ? 39 : 69, lit ? '#df9654' : '#212329');
          rect(x + 2, y + 2, 51, 12, lit ? '#ffc776' : '#424046');
          for (let j = 0; j < 7; j++) rect(x + rnd() * 51, y, 2, 36 + rnd() * 27, '#c6a07822');
        }
      for (let x of [6, 114]) rect(x, 7, 8, 113, '#cebaa252');
      grime(120);
    },
    16,
  );
}
const win = windowTex(false),
  glow = windowTex(true);
const door = tile(
  '#40342e',
  () => {
    rect(7, 4, 114, 124, '#493333');
    rect(14, 8, 100, 38, '#17191b');
    for (let x of [14, 70])
      for (let y of [54, 92]) {
        rect(x, y, 43, 30, '#201f20');
        rect(x + 3, y + 2, 38, 26, '#534037');
      }
    rect(32, 69, 62, 4, '#bb9150');
    dot(114, 65, 4, '#cfab65');
    grime(180);
  },
  23,
);
function label(str, bg = '#173932', ink = '#f5dfb2', size = 94) {
  return tile(
    bg,
    () => {
      rect(1, 5, 126, 4, ink);
      rect(1, 119, 126, 4, ink);
      C.fillStyle = ink;
      C.font = 'bold ' + size + 'px Georgia,serif';
      C.textAlign = 'center';
      C.fillText(str, 64, 64 + size * 0.34, 119);
      grime(105);
    },
    17,
  );
}
const phone = label('TELEPHONE', '#efe3c1', '#241914'),
  number = label('L 238 NOB', '#deb241', '#211419'),
  cross = label('✚', '#e6d6ab', '#a7211d'),
  supply = label('SUPPLIES', '#653426'),
  safeTex = label('SHELTER'),
  armTex = label('STORE', '#232634'),
  radioTex = label('BBC  •  93.6', '#1c2422'),
  pubs = [
    'THE RED LION',
    'FISH & CHIPS',
    'VHS VIDEO',
    'CO-OP',
    'JOHNSON & SONS',
    'BET FREDERICK',
    'M.O.T. CENTRE',
    'THE BELL',
    'THE BUTCHER',
    'NEWSAGENT',
    'HAIR FLAIR',
    'TANDORI NIGHTS',
    'THE OFF LICENCE',
    'FOX & HOUNDS',
  ].map((s, i) => label(s, ['#631f19', '#193547', '#36192a', '#18423b'][i % 4]));
const shadow = tile(null, () => {
  let g = C.createRadialGradient(64, 64, 3, 64, 64, 63);
  g.addColorStop(0, '#110805ed');
  g.addColorStop(1, '#130c0300');
  rect(0, 0, 128, 128, g);
});
function gore(bg) {
  return tile(
    bg,
    () => {
      for (let j = 0; j < 190; j++) {
        let a = rnd() * pi * 2,
          r = 57 * rnd(),
          x = 64 + cos(a) * r,
          y = 64 + sin(a) * r;
        dot(
          x,
          y,
          rnd() ** 3 * (59 - r) * 0.52 + 1,
          pick(['#5a0304', '#660001', '#930c08', '#430304', '#970707']),
        );
        if (j % 8 === 0) rect(x, y, 1, rnd() * 23, '#7e0905');
      }
    },
    19,
  );
}
const blood = gore(null),
  wound = gore('#927866'),
  cloth = tile(
    '#b6afa2',
    () => {
      grime(370, 4, 9);
      for (let j = 0; j < 25; j++) {
        let x = rnd() * 128,
          y = rnd() * 54;
        rect(x, y, rnd() * 8, rnd() * 65, '#671312b8');
        dot(x, y, rnd() * 7, '#430505');
      }
    },
    42,
  );
let face = tile(
  '#b5a081',
  () => {
    grime(390, 5, 8);
    for (let x of [33, 94]) {
      dot(x, 48, 19, '#605142');
      dot(x, 47, 13, '#231818');
      rect(x - 10, 44, 20, 6, '#d8d2a7');
      rect(x, 45, 3, 5, '#373021');
      rect(x - 8, 54, 3, 15, '#6b170b');
    }
    rect(55, 53, 17, 19, '#72644e');
    rect(55, 68, 17, 5, '#401914');
    dot(58, 98, 25, '#581014');
    rect(30, 85, 65, 22, '#210d0d');
    for (let i = 0; i < 8; i++) rect(34 + 7 * i, 85, 5, 4 + 7 * rnd(), '#d9b88b');
    for (let i = 0; i < 75; i++)
      dot(rnd() * 43, rnd() * 107, rnd() * 7, pick(['#490908', '#80241a', '#9b6241']));
    grime(100);
  },
  35,
);
const bush = tile(
  null,
  () => {
    for (let i = 0; i < 1500; i++) {
      let a = rnd() * pi * 2,
        r = sqrt(rnd()) * 59,
        x = 64 + cos(a) * r,
        y = 64 + sin(a) * r;
      rect(
        x,
        y,
        rnd() * 9,
        rnd() * 8,
        pick(['#666634', '#434c30', '#353d25', '#73733f', '#283323', '#9c8443']),
      );
    }
  },
  26,
);
const tuft = tile(
  null,
  () => {
    for (let i = 0; i < 105; i++) {
      let x = rnd() * 128;
      line(
        x,
        132,
        x + rnd() * 36 - 18,
        14 + rnd() * 107,
        1 + rnd() * 4,
        pick(['#505328', '#8d7736', '#403d21', '#6e5b33']),
      );
    }
  },
  22,
);
const pine = tile(
  null,
  () => {
    line(64, 128, 64, 10, 5, '#261e18');
    for (let i = 0; i < 350; i++) {
      let y = rnd() * 99 + 4,
        x = 64 + (rnd() - 0.5) * (y + 9);
      line(64, y, x, y + 17, 4, pick(['#19231b', '#35402d', '#292d24', '#414930']));
      for (let j = 0; j < 12; j++) rect(x + rnd() * 9 - 4, y + rnd() * 13 + 11, 2, 5, '#2c3423');
    }
  },
  22,
);
const clouds = tile(
  '#777',
  () => {
    for (let r of [31, 14, 7, 3])
      for (let j = 0; j < 28000 / r / r; j++) {
        let x = rnd() * 128,
          y = rnd() * 128,
          c = pick(['#fff3', '#0003']);
        for (let u of [-128, 0, 128]) for (let v of [-128, 0, 128]) dot(x + u, y + v, r, c);
      }
  },
  13,
);
// Actor textures use a separate seed so the county and old saves stay aligned.
const worldSeed = seed;
seed = 3918;
function wash(x, y, w, h, c, opacity = 1, rot = 0) {
  C.save();
  C.translate(x, y);
  C.rotate(rot);
  C.scale(w, h);
  let g = C.createRadialGradient(0, 0, 0.05, 0, 0, 1);
  g.addColorStop(0, c);
  g.addColorStop(1, c + '00');
  C.globalAlpha = opacity;
  rect(-1, -1, 2, 2, g);
  C.restore();
}
function oval(x, y, w, h, c, rot = 0) {
  C.fillStyle = c;
  C.beginPath();
  C.ellipse(x, y, w, h, rot, 0, pi * 2);
  C.fill();
}
function patch(x, y, w, h) {
  wash(x, y, w * 1.95, h * 1.75, '#583133', 0.84);
  for (let n = 0; n < 185; n++) {
    let a = rnd() * pi * 2,
      d = rnd() ** 0.65,
      u = x + w * d * cos(a),
      v = y + h * d * sin(a);
    oval(
      u,
      v,
      0.65 + rnd() * 3,
      1 + rnd() * 4,
      pick(['#461615', '#5e2018', '#691709', '#3a1714', '#230f0d', '#8b3726', '#341616']),
      rnd(),
    );
    if (n % 12 == 0) line(u, v, u - 1 + rnd() * 4, v + 4 + rnd() * 32, rnd() * 2.4, '#49100cb0');
  }
  wash(x, y, w * 0.86, h * 0.82, '#1b0e09', 0.85);
  for (let n = 0; n < 90; n++)
    dot(
      x + (rnd() - 0.5) * w * 3,
      y + (rnd() - 0.5) * h * 3,
      rnd() * 1.1,
      pick(['#2e1010', '#ab5444', '#56120e']),
    );
}
const humanFaces = Array.from({ length: 8 }, (_, i) =>
  tile(
    ['#9a937c', '#a99a87', '#938470', '#8a745f', '#827966', '#9f9687', '#706151', '#aca28b'][i],
    () => {
      wash(62, 34, 56, 35, '#ddd4ae', 0.57);
      for (let n = 0; n < 90; n++)
        wash(
          rnd() * 128,
          rnd() * 128,
          rnd() * 15 + 3,
          rnd() * 11 + 5,
          pick(['#544933', '#695b61', '#bba080', '#787744', '#593b39']),
          0.21,
        );
      for (let j of [-1, 1]) {
        let x = 64 + j * (23 + (i % 3)),
          y = 58 + (((i + 3) % 4) - 1) * j;
        wash(64 + j * 51, 66, 15, 56, '#372c26', 0.68);
        wash(x + j * 7, 85, 12, 28, '#372c27', 0.83, j * 0.59);
        wash(x + j * 5, 72, 22, 8, '#dfd0ac', 0.75, -j * 0.17);
        wash(x, y + 4, 24, 21, '#392529', 0.98);
        wash(x, y - 1, 19, 12, '#19171a', 0.92);
        wash(x, y - 9, 22, 4, '#28221c', 0.71, j * 0.11);
        wash(x, y - 14, 20, 5, '#dfc59c', 0.75, j * 0.1);
        let open = (i == 2 && j == 1) || (i == 4 && j == -1) ? 0.65 : 2.5 + 1.4 * rnd();
        oval(x, y, 12, open + 3.1, '#211816', -j * 0.14);
        oval(x, y + 0.4, 8.7, open, '#ada68e', -j * 0.13);
        oval(x + 0.4 * j, y, 3.1, open, '#807f6f');
        dot(x + 0.5, y - 0.4, 0.75, '#cdcbad');
        wash(x, y + 5, 13, 2.2, '#b68c70', 0.77);
        wash(x - 11 * j, 88, 3.2, 16, '#462e24', 0.73, j * 0.38);
        wash(64 + j * 7, 72, 5, 13, '#594034', 0.87, -j * 0.15);
        oval(64 + j * 5, 78, 3.6, 1.9, '#271a15', -j * 0.15);
        for (let n = 0; n < 11; n++)
          line(x - 12 + rnd() * 18, 47 + rnd() * 3, x + 8, 47 + rnd() * 4, 0.75, '#291f1b52');
      }
      wash(64, 67, 6.3, 19, '#c6b892', 0.92);
      wash(63, 74, 7, 4, '#e7c7a1', 0.76);
      wash(64, 80, 10, 3, '#2e211c', 0.85);
      let gape = [9, 6, 11, 4, 7, 12, 3, 7][i];
      wash(63, 98, 32, 17, '#541d19', 0.73);
      oval(64, 98, 18, gape + 3, '#492820', 0.083);
      oval(64, 98, 18, gape, '#1c100f', 0.083);
      for (let a = -3; a <= 3; a++) {
        if (rnd() > 0.19) rect(62 + 3.6 * a, 98 - gape + abs(a) * 0.78, 3.1, 1 + rnd() * 3, '#a38d6f');
        if (gape > 5) rect(62 + 3.6 * a, 96 + gape - abs(a) * 0.42, 2.8, 2, '#846858');
      }
      wash(64, 115, 14, 5, '#c9b48f', 0.59);
      if (i % 3 == 0)
        for (let j = 0; j < 1300; j++) {
          let x = rnd() * 112 + 9,
            y = rnd() * 44 + 83;
          if (y > 110 || abs(x - 64) > 18) rect(x, y, 1, 2, '#3023185a');
        }
      let [u, v, w, h] = [
        [26, 80, 13, 16],
        [97, 90, 14, 12],
        [87, 54, 17, 12],
        [12, 34, 12, 18],
        [34, 54, 11, 14],
        [64, 112, 15, 10],
        [96, 27, 17, 9],
        [15, 75, 12, 8],
      ][i];
      patch(u, v, w, h);
      if (i % 2 == 0)
        for (let a = 0; a < 10; a++)
          line(
            48 + rnd() * 32,
            97 + rnd() * 7,
            46 + rnd() * 32,
            110 + rnd() * 18,
            0.4 + rnd() * 2,
            '#3b110e98',
          );
      for (let n = 0; n < 1000; n++)
        dot(rnd() * 128, rnd() * 128, rnd() * 0.95, pick(['#f7eccc28', '#2d211f34']));
    },
    25,
  ),
);
const hairMat = tile(
  '#9b8e80',
  () => {
    for (let i = 0; i < 860; i++) {
      let x = rnd() * 130,
        y = rnd() * 146;
      line(
        x,
        y,
        x + rnd() * 9,
        y - 12 - rnd() * 32,
        0.4 + rnd() * 2,
        pick(['#2c221e66', '#352a1f99', '#e0d9c040']),
      );
    }
  },
  38,
);
const flesh = tile(
  '#aaa08a',
  () => {
    for (let i = 0; i < 140; i++)
      wash(rnd() * 128, rnd() * 128, 12, 12, pick(['#652d27', '#645148', '#787a51', '#564345']), 0.27);
    for (let i = 0; i < 90; i++) rect(rnd() * 128, rnd() * 128, 1, rnd() * 18, '#4e1c1880');
  },
  28,
);
const textile = tile(
  '#cbc4b8',
  () => {
    grime(440, 3, 6);
    for (let j = 0; j < 20; j++) wash(rnd() * 128, rnd() * 128, 23, 5, '#392e2a', 0.36, rnd() - 0.5);
  },
  21,
);
const outfits = ['#717160', '#79756b', '#494e57', '#877e6e', '#555e61', '#7c695c', '#514b42', '#868776'];
const fronts = outfits.map((base, i) =>
  tile(
    base,
    () => {
      for (let y = 0; y < 128; y += 3) rect(0, y, 128, 1, '#231f1d19');
      if (i == 3 || i == 6)
        for (let k = 0; k < 128; k += 17) {
          rect(0, k, 128, 7, '#231b1d50');
          rect(k, 0, 7, 128, '#3825227f');
          rect(k + 10, 0, 1, 128, '#ebdfbd80');
          rect(0, k + 11, 128, 1, '#ebdfbd66');
        }
      for (let j of [-1, 1]) {
        wash(64 + j * 52, 51, 28, 102, '#18171b', 0.85);
        for (let n = 0; n < 14; n++)
          wash(
            64 + j * (16 + rnd() * 25),
            rnd() * 121,
            12 + rnd() * 14,
            rnd() * 5 + 1,
            '#1e1916',
            0.51,
            j * (rnd() - 0.55),
          );
        if ([0, 2, 4].includes(i)) {
          rect(64 + j * 30 - 14, 47, 29, 24, '#17171755');
          rect(64 + j * 30 - 14, 47, 29, 4, '#dbd0b33d');
          dot(64 + j * 30, 51, 1.4, '#231e19');
        }
      }
      if (i != 5) {
        rect(61, 3, 7, 125, '#130f114d');
        rect(68, 5, 1, 123, '#d1c3b77d');
        for (let y = 21; y < 128; y += 14) dot(65, y, 1.65, '#201d19');
      }
      wash(63, 8, 36, 32, '#241813', 0.97);
      grime(300);
      let [x, y] = [
        [45, 22],
        [24, 80],
        [76, 68],
        [111, 28],
        [102, 86],
        [63, 14],
        [34, 43],
        [68, 102],
      ][i];
      patch(x, y, i == 5 ? 24 : 8 + rnd() * 10, 13 + rnd() * 8);
      for (let k = 0; k < 86; k++) {
        let u = x + (rnd() - 0.5) * 43,
          v = y + rnd() * 52;
        line(u, v, u + rnd() * 5, v + rnd() * 13, rnd() * 2, '#46100f83');
      }
    },
    31,
  ),
);
seed = worldSeed;

const atlas = new T.CanvasTexture(A);
atlas.magFilter = T.NearestFilter;
// PS1 look: no texture filtering and no mipmaps, so distant textures crawl.
atlas.minFilter = T.NearestFilter;
atlas.generateMipmaps = false;
// Local directional shadows. The held item is excluded from the shadow map.
const depthPass = new T.WebGLRenderTarget(1024, 1024, {
  minFilter: T.NearestFilter,
  magFilter: T.NearestFilter,
});
depthPass.depthTexture = new T.DepthTexture(1024, 1024, T.UnsignedIntType);
const sunCam = new T.OrthographicCamera(-26, 26, 26, -26, 0.2, 122);
const caster = new T.ShaderMaterial({
  side: T.DoubleSide,
  uniforms: { tex: { value: atlas } },
  vertexShader: `attribute float tileId;varying float id;varying vec2 st;
void main(){id=tileId;st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform sampler2D tex;varying float id;varying vec2 st;
void main(){float i=mod(floor(id+.5),256.);
if(id<-.5||i==${shadow}.||i==${blood}.)discard;
if(i==${bush}.||i==${tuft}.||i==${pine}.){
vec2 cell=vec2(mod(i,16.),15.-floor(i/16.));
if(texture2D(tex,(cell+.014+.972*fract(st))/16.).a<.45)discard;}
gl_FragColor=vec4(1.);}`,
});
const post = createPost(R);
function drawLit() {
  let b = roomAt();
  U.indoor.value = b ? 1 : 0;
  U.room.value.set(b?.x || 0, b?.z || 0, b?.w * 0.5 || 0, b?.d * 0.5 || 0);
  U.beams.value.set(P.x, P.z, ride ? sin(P.a) : 0, ride ? cos(P.a) : 0);
  U.lightDir.value.set(-0.58, 0.56, -0.76).normalize();
  let pic = PICTURE[quality];
  U.shadows.value = pic.shadows ? 1 : 0;
  if (pic.shadows) {
    let x = round(cam.position.x * 5) / 5,
      z = round(cam.position.z * 5) / 5,
      y = height(x, z);
    sunCam.position.set(x, y, z).addScaledVector(U.lightDir.value, 60);
    sunCam.lookAt(x, y, z);
    sunCam.updateMatrixWorld(true);
    U.lightSpace.value.multiplyMatrices(sunCam.projectionMatrix, sunCam.matrixWorldInverse);
    let hv = held?.visible;
    if (held) held.visible = false;
    scene.overrideMaterial = caster;
    R.setRenderTarget(depthPass);
    R.clear();
    R.render(scene, sunCam);
    scene.overrideMaterial = null;
    R.setRenderTarget(null);
    if (held) held.visible = hv;
  }
  if (pic.post) post.render(scene, cam, U.reach.value, U.sun.value);
  else {
    R.clear();
    R.render(scene, cam);
  }
  // Keep the first-person model in front of close scenery.
  if (held?.visible) {
    R.clearDepth();
    cam.layers.set(1);
    R.render(scene, cam);
    cam.layers.set(0);
  }
}

const U = {
  shadeTex: { value: depthPass.depthTexture },
  lightSpace: { value: new T.Matrix4() },
  lightDir: { value: new T.Vector3() },
  indoor: { value: 0 },
  room: { value: new T.Vector4() },
  beams: { value: new T.Vector4() },
  shadows: { value: 1 },
  tex: { value: atlas },
  mist: { value: new T.Vector3() },
  sun: { value: 1 },
  reach: { value: 160 },
  wet: { value: 0 },
  torch: { value: 1 },
  clock: { value: 0 },
  lamp: { value: new T.Vector3() },
  target: { value: new T.Vector3() },
  flash: { value: 0 },
  storm: { value: 0 },
  // PS1 look: vertices snap to the 240p pixel grid (half the render size in
  // NDC units) and textures map affinely, without perspective correction.
  snap: { value: new T.Vector2(213, 120) },
  affine: { value: 1 },
};
const mat = new T.ShaderMaterial({
  side: T.DoubleSide,
  uniforms: U,
  vertexShader: `
uniform vec2 snap;
attribute vec3 tint;attribute float tileId; varying vec3 loc,viewPos,col,stw;varying vec2 st;varying float tid;
void main(){st=uv;tid=tileId;col=tint;vec4 w=modelMatrix*vec4(position,1.);loc=w.xyz;vec4 v=viewMatrix*w;viewPos=v.xyz;gl_Position=projectionMatrix*v;
gl_Position.xy=floor(gl_Position.xy/gl_Position.w*snap+.5)*gl_Position.w/snap;
float k=max(gl_Position.w,.05);stw=vec3(uv*k,k);}
`,
  fragmentShader: `
uniform sampler2D tex;
uniform mat4 lightSpace;uniform sampler2D shadeTex;uniform vec3 lightDir;uniform float shadows,indoor;uniform vec4 room,beams;
uniform vec3 mist,lamp,target;uniform float sun,reach,wet,torch,clock,flash,storm,affine;
varying vec3 loc,viewPos,col,stw;varying float tid;
varying vec2 st;
// 4x4 ordered dither, as the PS1 GPU applied when it cut colour to 15 bits.
float bayer2(vec2 a){a=floor(a);return fract(a.x*.5+a.y*a.y*.75);}
float bayer4(vec2 a){return bayer2(a*.5)*.25+bayer2(a);}
vec4 sampleTile(float i,vec2 uv){
 vec2 base=vec2(mod(i,16.),15.-floor(i/16.));
 vec2 h=(base+.015+.97*fract(uv))/16.;
 return textureGrad(tex,h,dFdx(uv)*.043,dFdy(uv)*.028);}
float hash(vec2 a){return fract(52.982*fract(dot(a,vec2(.06711,.005837))));}
void main(){
 float i=floor(tid+.5),d=length(viewPos);vec3 dir=normalize(loc-cameraPosition);
 float noise=hash(gl_FragCoord.xy);
 if(i==-2.){
 vec2 q=dir.xz/(max(.0,dir.y)+.14)*.21+vec2(clock*.002,0.);
 float cloud=sampleTile(${clouds}.,q).r*.68+sampleTile(${clouds}.,q*.4).r*.32;
 float sky=smoothstep(-.035,.54,dir.y);
 vec3 skyCol=mix(mist,vec3(.105,.13,.2)+sun*vec3(.205,.23,.24),sky);
 skyCol+=(cloud-.48)*(.25+sun*.64)*sky;
 float disk=distance(dir,normalize(vec3(-.25,.265,-1.)));
 skyCol+=vec3(1.,.71,.43)*(1.-wet*.73)*(.2*exp(-disk*6.)+step(disk,.049)*.66);
 // PS1 look: the fog swallows the sky too, thinning only near the zenith.
 skyCol=mix(skyCol,mist,.62+.33*(1.-sky));
 gl_FragColor=vec4(floor((skyCol+storm*.34)*31.+bayer4(gl_FragCoord.xy))/31.,1.);return;}
 vec4 p;vec2 a=abs(loc.xz),m=min(abs(mod(a+32.,64.)-32.)+step(257.,a)*2000.,abs(mod(a+320.,640.)-320.));
 bool town=max(a.x,a.y)<274.;
 if(!town)m=abs(mod(a+320.,640.)-320.);
 float lane=min(m.x,m.y);
 if(i==-1.){
 vec2 uv=loc.xz*.23;
 if(lane<4.){
 p=sampleTile(${road}.,uv);
 float run=m.x<m.y?loc.z:loc.x;
 if(lane<.065&&max(m.x,m.y)>5.&&mod(run,5.)<2.55)p.rgb+=.39;
 if(town&&abs(lane-3.56)<.155&&abs(lane-3.56)>.055)p.rgb+=vec3(.46,.35,.05);
 if(lane>3.87)p.rgb*=.52;
 p.rgb*=1.-wet*.29;
 }else if(town&&lane<6.65){p=sampleTile(${pave}.,uv*.84);if(lane<4.16)p.rgb+=.13;if(lane>6.)p.rgb*=.80;}
 else{p=sampleTile(${grass}.,uv*.72);p.rgb*=.73+.58*sampleTile(${clouds}.,uv*.045).r;
 if(!town&&lane<5.2)p.rgb*=vec3(1.26,1.1,1.2);}
 }else{p=sampleTile(mod(i,256.),mix(st,stw.xy/stw.z,affine));if(p.a<.39)discard;}
 vec3 c=p.rgb*col;
 vec3 normal=normalize(cross(dFdx(loc),dFdy(loc)));
 if(dot(normal,dir)>0.)normal=-normal;
 float sunlit=1.;
 if(shadows>.5){
 vec4 lp=lightSpace*vec4(loc+normal*.037,1.);
 vec3 uvw=lp.xyz*.5+.5;
 float edge=max(abs(uvw.x-.5),abs(uvw.y-.5));
 if(edge<.496){
 float occ=0.;
 for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){
 float dep=texture2D(shadeTex,uvw.xy+vec2(float(a),float(b))*.00114).r;
 occ+=step(dep+.00052,uvw.z);
 }
 sunlit=1.-occ*(1.-smoothstep(.385,.49,edge))/9.;
 }}
 float sideLight=clamp(dot(normal,lightDir),0.,1.);
 float flatness=clamp(normal.y,0.,1.);
 float cone=smoothstep(.86,.984,-viewPos.z/d)*torch;
 float hot=(cone*.79+.18*smoothstep(.68,.93,-viewPos.z/d)*torch)/(1.+d*d*.031);
 float street=town?max(0.,1.-length(vec2(abs(mod((m.x<m.y?loc.z:loc.x)+16.,32.)-16.),lane-4.6))/6.6)*.67:0.;
 float local=max(0.,1.-distance(lamp,loc)/5.);
 float inRoom=indoor*float(all(lessThan(abs(loc.xz-room.xy),room.zw+vec2(.13))))*step(loc.y,3.);
 vec3 bulb=vec3(room.x,2.24,room.y-.56)-loc;
 float bulbDist=length(bulb);
 float bounce=inRoom*(.18+max(.07,dot(normal,normalize(bulb))))*2.05/(1.+.41*bulbDist*bulbDist);
 vec2 dv=loc.xz-beams.xy;
 float forward=dot(dv,beams.zw);
 float beam=0.;
 if(forward>1.7){
 float side=abs(dot(dv,vec2(beams.w,-beams.z)));
 beam=(1.-smoothstep(.09,.37,abs(side-.72)/forward))*(1.-smoothstep(10.,35.,forward));
 beam*=1.-smoothstep(1.,3.1,loc.y-cameraPosition.y+1.67);
 }
 vec3 ambient=vec3(.148,.185,.255)+sun*vec3(.389,.405,.452);
 vec3 light=ambient*(.83+.22*flatness)*(1.-.57*inRoom)
 +vec3(1.,.785,.51)*sunlit*(.19+.88*sideLight)*(.11+.85*sun)
 +vec3(1.,.865,.69)*(hot+beam*1.38+flash*max(0.,1.-d/12.))
 +vec3(1.,.47,.164)*((1.-sun*.68)*(street+local)+bounce)
 +storm*(1.-inRoom*.81);
 if(i>=256.)light=max(light,vec3(1.41,1.21,1.05));
 if(i==${shadow}.){if(noise>p.a*.74)discard;c=vec3(.096,.081,.083);}
 c*=light;
 if(i==-1.&&lane<4.)c+=vec3(.76,.63,.45)*wet*(.035+street*.26+hot*.11+beam*.12)*sampleTile(${clouds}.,loc.xz*vec2(.15,.04)).r;
 float groundMist=(1.-smoothstep(.1,3.4,loc.y-cameraPosition.y+1.6))*.17*(1.-sun)*smoothstep(3.,17.,d);
 float fog=smoothstep(.0,1.,d/reach)*(1.-hot*.29)+groundMist;
 c=mix(c,mist,min(1.,fog*1.22));
 c=max(vec3(0.),(c-.093)*1.092+.087);
 c+=vec3(.033,.019,.003)*(1.-sun)*hot;
 c+=.021*(hash(gl_FragCoord.xy+floor(clock*12.))-.5);
 // 15-bit colour: 32 levels a channel, ordered dither. Alpha marks light
 // sources (tiles from 256) for the Enhanced glow; the screen ignores it.
 gl_FragColor=vec4(floor(c*31.+bayer4(gl_FragCoord.xy))/31.,i>=256.?.5:1.);}

`,
});
const colors = {};
function rgb(c) {
  return colors[c] || (colors[c] = [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255]);
}
let buf = [],
  ox = 0,
  oz = 0,
  oy = 0,
  ca = 1,
  sa = 0;
function origin(x = 0, y = 0, z = 0, a = 0) {
  ox = x;
  oy = y;
  oz = z;
  ca = cos(a);
  sa = sin(a);
}
let bodyScale = 1,
  fallAngle = 0,
  fallSin = 0,
  fallCos = 1,
  bodyFloor = 0;
function vertex(p, u, v, t, c, k) {
  let x = p[0] * bodyScale,
    y = p[1],
    z = p[2] * bodyScale;
  if (bodyScale != 1 || fallSin) {
    y = max(-0.028, (p[1] * fallCos + p[2] * fallSin) * bodyScale + bodyFloor);
    z = (p[2] * fallCos - p[1] * fallSin) * bodyScale;
  }
  buf.push(ox + ca * x + sa * z, oy + y, oz + ca * z - sa * x, u, v, t, c[0] * k, c[1] * k, c[2] * k);
}
function quad(a, b, c, d, t = 0, h = 0xffffff, u = 1, v = 1, k = 1) {
  let f = rgb(h);
  vertex(a, 0, 0, t, f, k);
  vertex(b, u, 0, t, f, k);
  vertex(c, u, v, t, f, k);
  vertex(a, 0, 0, t, f, k);
  vertex(c, u, v, t, f, k);
  vertex(d, 0, v, t, f, k);
}
function panel(x, y, z, w, h, t, c = 0xffffff, u = 1, v = 1) {
  quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], t, c, u, v);
}
/**
 * A level surface from (x0, z0) to (x1, z1) at height y, cut on a fixed grid
 * with texture coordinates taken from position, so pieces that meet line up
 * and the affine texture warp stays small near the camera, as PS1 games did
 * by subdividing floors.
 * @param {number} cell grid size in metres
 * @param {number} repeat metres per texture repeat
 */
function floorCells(x0, x1, z0, z1, y, t, h = 0xffffff, cell = 1.33, repeat = 2.65) {
  if (x1 < x0) [x0, x1] = [x1, x0];
  if (z1 < z0) [z0, z1] = [z1, z0];
  let c = rgb(h),
    cuts = (lo, hi) => {
      let r = [lo];
      for (let g = (floor(lo / cell) + 1) * cell; g < hi - 1e-3; g += cell) r.push(g);
      r.push(hi);
      return r;
    },
    xs = cuts(x0, x1),
    zs = cuts(z0, z1),
    at = (x, z) => vertex([x, y, z], x / repeat, -z / repeat, t, c, 1);
  for (let i = 0; i + 1 < xs.length; i++)
    for (let j = 0; j + 1 < zs.length; j++) {
      let [a, b] = [xs[i], xs[i + 1]],
        [n, m] = [zs[j], zs[j + 1]];
      at(a, m), at(b, m), at(b, n);
      at(a, m), at(b, n), at(a, n);
    }
}
function flat(x, y, z, w, d, t, c = 0xffffff, u = 1, v = 1) {
  quad(
    [x - w / 2, y, z + d / 2],
    [x + w / 2, y, z + d / 2],
    [x + w / 2, y, z - d / 2],
    [x - w / 2, y, z - d / 2],
    t,
    c,
    u,
    v,
  );
}
function box(x, y, z, w, h, d, c, t = 0, r = 0) {
  let l = x - w / 2,
    b = x + w / 2,
    f = z + d / 2,
    g = z - d / 2,
    j = y + h,
    u = r ? w / r : 1,
    v = r ? h / r : 1,
    s = r ? d / r : 1;
  panel(x, y, f, w, h, t, c, u, v);
  panel(x, y, g, -w, h, t, c, u, v);
  quad([l, y, g], [l, y, f], [l, j, f], [l, j, g], t, c, s, v, 0.74);
  quad([b, y, f], [b, y, g], [b, j, g], [b, j, f], t, c, s, v, 0.84);
  flat(x, j, z, w, d, t, c, u, s);
  flat(x, y, z, w, d, t, c, u, s);
}
function tube(a, b, r, s, c, t = 0, n = 6) {
  let u = new T.Vector3(...a),
    v = new T.Vector3(...b),
    axis = v.clone().sub(u).normalize(),
    p = new T.Vector3(0, 1, 0);
  if (abs(axis.y) > 0.92) p.set(1, 0, 0);
  p.cross(axis).normalize();
  let q = p.clone().cross(axis),
    last,
    lastB;
  for (let i = 0; i <= n; i++) {
    let j = (i * 2 * pi) / n,
      o = p.clone().multiplyScalar(cos(j)).addScaledVector(q, sin(j)),
      l = u.clone().addScaledVector(o, r).toArray(),
      m = v.clone().addScaledVector(o, s).toArray();
    if (i) {
      quad(last, l, m, lastB, t, c, 1, 1, 0.78 + 0.21 * sin(j));
      quad(last, l, a, a, t, c);
      quad(lastB, m, b, b, t, c);
    }
    last = l;
    lastB = m;
  }
}
function crossPanel(x, y, z, w, h, t, c) {
  panel(x, y, z, w, h, t, c);
  quad([x, y, z - w / 2], [x, y, z + w / 2], [x, y + h, z + w / 2], [x, y + h, z - w / 2], t, c);
}
function mesh(dynamic = false) {
  let g = new T.BufferGeometry(),
    data = new T.InterleavedBuffer(new Float32Array(buf), 9);
  for (let [k, n, o] of [
    ['position', 3, 0],
    ['uv', 2, 3],
    ['tileId', 1, 5],
    ['tint', 3, 6],
  ])
    g.setAttribute(k, new T.InterleavedBufferAttribute(data, n, o));
  if (dynamic) data.setUsage(T.DynamicDrawUsage);
  let m = new T.Mesh(g, mat);
  m.frustumCulled = !dynamic;
  buf = [];
  origin();
  return m;
}
function segment(x, y, z) {
  return [x, y, z];
}
box(0, -115, 0, 230, 230, 230, 0xffffff, -2);
let sky = mesh();
scene.add(sky);
// 0.5: the county reaches 640 m further on every side (3.46 km → 4.74 km).
const LIMIT = 2370,
  sites = [],
  buildings = [],
  cars = [],
  loot = [],
  blocks = new Map(),
  places = [],
  woods = [],
  specks = [];
function area(x, z) {
  return floor(x / 32) + floor(z / 32) * 200;
}
function insert(x, z, w, d, o) {
  for (let i = floor((x - w / 2) / 32); i <= floor((x + w / 2) / 32); i++)
    for (let j = floor((z - d / 2) / 32); j <= floor((z + d / 2) / 32); j++) {
      let k = i + j * 200;
      if (!blocks.has(k)) blocks.set(k, []);
      blocks.get(k).push(o);
    }
}
const wall = (x, z, w, d) => insert(x, z, w + 4, d + 4, { x, z, w: w / 2, d: d / 2 });
function addLoot(x, z, type, site) {
  let l = { x, z, type, site, id: loot.length };
  loot.push(l);
  return l;
}
const site = (name, x, z, s = 1, kind = '', gun = false, safe = false) => {
  let o = {
    name,
    x,
    z,
    s,
    kind,
    gun,
    safe,
    t: label(
      name,
      kind == 'police'
        ? '#182941'
        : kind == 'health'
          ? '#14524d'
          : kind == 'pub'
            ? '#661a16'
            : '#363325',
    ),
  };
  sites.push(o);
  return o;
};
site('THE BLACK HART', -14, -13, 1, 'pub', false, true);
site('BOOTH CHEMIST', 15, -13, 1, 'health');
site('POLICE', 79, -13, 1, 'police', true);
site('ST JUDE’S', -80, -77, 1, 'church', false, true);
site('POST OFFICE', -15, 13, -1, 'pub');
site('THE INFIRMARY', -143, -141, 1, 'health');
site('COUNTY RADIO', 145, -141);
site('FIRE BRIGADE', 145, 77, -1, 'pub');
site('COLD STORE', -145, 141, -1, 'mill');
site('THE RITZ', -80, 77, -1, 'pub');
site('BUS DEPOT', 80, 205, -1, 'mill');
site('VALE SCHOOL', 205, -205);
site('GABLES FARM', -655, 13, -1, 'farm', true, true);
site('WITCH ELM LODGE', -655, -627, -1, 'lodge', false, true);
site('BEACON HILL', 15, -1293, 1, 'tower');
site('MORLEY HALL', 655, -653, 1, 'manor', true);
site('RAVEN MILL', 1295, -13, 1, 'mill', false, true);
site('PARK VIEW HOUSE', 655, 653, -1, 'manor', true);
site('GREENACRE DAIRY', -15, 653, -1, 'farm', false, true);
site('ST ANNE’S', -655, 1293, -1, 'church');
site('THE OLD CROWN', -1295, 653, -1, 'pub', false, true);
site('THE KENNELS', -1295, -653, 1, 'lodge');
site('WATERWORKS', 15, 1293, -1, 'mill');
site('RAF BARROW', 1295, 1293, -1, 'tower', false, true);
site('CROW CRAG', -1295, -1293, 1, 'tower');
site('ASH COPSE', 1295, -1293, 1, 'lodge');
const carsPaint = [0x87372a, 0x53716a, 0x34516e, 0x77654c, 0xb7af95, 0x613436, 0x40564b];
function vehicle(x, z, a = 0) {
  cars.push({ x, z, a, c: pick(carsPaint), v: 0 });
}
vehicle(-2.4, -9, 0);
function build(x, z, s, site = null, w = 10, d = 10) {
  let kind = site?.kind,
    shop = !site && abs(z) < 100 && abs(x) < 182 && rnd() < 0.84;
  let b = {
    x,
    z,
    s,
    w,
    d,
    site,
    shop: shop ? pick(pubs) : null,
    h: kind == 'church' ? 7 : kind == 'mill' ? 5 : pick([5.6, 6, 6.3, 6.5]),
    t: kind == 'church' ? stone : kind == 'farm' ? wood : pick([brick, brick, brick, rough, stone]),
    tone: pick([0xf7e2c2, 0xf0e9d6, 0xe0dfdb, 0xcabdb7, 0xfffcf6]),
    s0: seed,
  };
  b.id = buildings.length;
  buildings.push(b);
  {
    wall(x, z - (s * d) / 2, w, 0.34);
    for (let i of [-1, 1]) {
      wall(x + (i * w) / 2, z, 0.31, d);
      wall(x + i * (w / 4 + 0.58), z + (s * d) / 2, w / 2 - 1.16, 0.32);
    }
    let gate = { x, z: z + (s * d) / 2, w: 1.16, d: 0.16, gate: b };
    insert(x, gate.z, 6.5, 4.34, gate);
  }
  if (site) {
    if (site.gun) addLoot(x + s * 3.8, z - s * 3, 'Armoury', site);
    addLoot(x - s * 4, z - s * 2, 'First aid', site);
    if (site.safe) addLoot(x + s * 3.9, z + s * 2.8, 'Rest', site);
    site.entry = { x, z: z + s * 6.4 };
    site.y = 0;
  } else {
    if (rnd() < 0.15) addLoot(x, z + s * (d / 2 + 0.7), pick(['First aid', 'Tonic', 'Tonic']));
  }
}
for (let [i, s] of sites.entries()) {
  build(s.x, s.z, s.s, s, 12);
  if (i >= 12) {
    vehicle(s.x + 4, s.z + 10.6 * s.s, i % 2 ? 0 : pi);
    if (s.kind != 'tower') {
      build(s.x + Math.sign(s.x || 1) * 17, s.z, s.s, null, 14, 11);
      build(s.x + Math.sign(s.x || 1) * 8, s.z - 20 * s.s, -s.s, null, 16, 10);
    }
  }
}
for (let i = -4; i < 4; i++)
  for (let j = -4; j < 4; j++) {
    let park = [
      [0, 0],
      [-2, -2],
      [1, 2],
      [-4, 1],
      [2, -2],
    ].some(([u, v]) => u == i && v == j);
    for (let s of [1, -1]) {
      let z = j * 64 + (s > 0 ? 51 : 13);
      for (let k = 0; k < 4; k++) {
        let x = i * 64 + 14 + 12 * k;
        if (buildings.some((b) => abs(b.z - z) < 10 && abs(b.x - x) < 12) || park || rnd() < 0.08)
          continue;
        build(x, z, s, null, pick([10, 11.7, 11.7, 9]), pick([10, 11]));
      }
      if (rnd() < 0.27 && abs(z) > 20) vehicle(i * 64 + 30, z + s * 10.55, (s * pi) / 2);
    }
    for (let n = 0; n < (park ? 22 : 6); n++) {
      let x = i * 64 + 10 + 44 * rnd(),
        z = j * 64 + 23 + 18 * rnd();
      woods.push({ x, z });
    }
  }
build(1570, 1293, -1, null, 12, 11);
Object.assign(buildings.at(-1), { home: true, name: 'WOODBINE COTTAGE', t: brick, h: 6.5 });

// 0.5: new ground beyond the 0.4 county. It is generated after everything 0.4
// built, from its own seed, so 0.4 saves (cars, buildings and sites stored by
// index) still line up and the rest of the county is unchanged.
const countySeed = seed;
seed = 9093;
/** Hamlets on the new outer crossroads: name, crossroads x and z, kind. */
const hamlets = [
  ['HOLLIN END', 0, -1920, 'pub'],
  ['KESTREL GREEN', 1920, 0, 'farm'],
  ['FENWICK', 0, 1920, 'lodge'],
  ['SALTER’S CROSS', -1920, 0, 'pub'],
];
for (let [name, cx, cz, kind] of hamlets) {
  // The named building, with a rest box, sits on the north-east corner.
  build(cx + 15, cz - 13, 1, site(name, cx + 15, cz - 13, 1, kind, rnd() < 0.5, true), 12);
  for (let [qx, qz] of [
    [1, -1],
    [-1, -1],
    [1, 1],
    [-1, 1],
  ])
    for (let k = 0; k < 3; k++) {
      let x = cx + qx * (15 + 13 * k),
        z = cz + qz * 13;
      if ((qx > 0 && qz < 0 && k == 0) || rnd() < 0.2) continue;
      build(x, z, -qz, null, pick([10, 11.7, 9]), pick([10, 11]));
    }
  vehicle(cx + 30, cz - 2.45, pi / 2);
  vehicle(cx - 6.2, cz + 26, pi);
}
// The wreck you climb out of, nose-first in the verge of the B-road, 966 m
// north of the edge of Blackthorn.
const crash = { x: 1.3, z: -1240, a: 0.18 };
vehicle(5.15, -1233.5, 0.62);
Object.assign(cars.at(-1), { wreck: true, roll: 0.14 });
const wreck = cars.at(-1);
/** The walk in from the crash: how quiet the road is and how it fills toward town. */
const INTRO = {
  /** Health after the crash. */
  startHp: 78,
  /** Fewest dead kept around you on the empty B-road. */
  quietFloor: 3,
  /** Distance from the edge of Blackthorn over which numbers rise to normal, in metres. */
  rampDistance: 1000,
  /** County cars this close to the crash have flat batteries until you reach town, so the walk in is a walk. */
  flatRadius: 400,
};
wreck.stuck = ['Wreck', 'The engine is dead and the bonnet is folded. Walk south to Blackthorn.'];
for (let c of cars)
  if (c !== wreck && dist(c, crash) < INTRO.flatRadius)
    c.stuck = ['Dead car', 'Flat battery. It will not turn over. Walk south to Blackthorn.', true];
seed = countySeed;

function town(x, z) {
  return max(abs(x), abs(z)) < 274;
}
function height(x, z) {
  let f = cl((max(abs(x), abs(z)) - 278) / 240);
  if (!f) return 0;
  let u = abs(x - round(x / 640) * 640),
    v = abs(z - round(z / 640) * 640),
    k = cl((max(u, v) - 52) / 96) * cl((hypot(x - 1570, z - 1293) - 34) / 85);
  return (
    f *
    f *
    (3 - 2 * f) *
    k *
    k *
    (3 - 2 * k) *
    (18 * sin(z * 0.009) +
      13 * cos(x * 0.013 + z * 0.006) +
      7 * sin(x * 0.027 - z * 0.012) +
      4 * cos(z * 0.034))
  );
}
function forest(x, z) {
  return (
    (!town(x, z) && sin(x * 0.006 - z * 0.003) + cos(z * 0.009) + sin((x + z) * 0.011) > 0.06) ||
    hypot(x + 750, z + 650) < 300 ||
    hypot(x - 1210, z + 1240) < 315
  );
}
const chunks = new Map();
function bin(x, z, type, data) {
  let i = floor(x / 64),
    j = floor(z / 64),
    k = i + j * 200;
  if (!chunks.has(k)) chunks.set(k, { x: i * 64, z: j * 64, items: [] });
  chunks.get(k).items.push([type, data, x, z]);
}
for (let b of buildings) bin(b.x, b.z, 'b', b);
for (let w of woods) {
  bin(w.x, w.z, 't', w);
  wall(w.x, w.z, 0.43, 0.43);
}
for (let i = -38; i < 38; i++)
  for (let j = -38; j < 38; j++) {
    let x = i * 64,
      z = j * 64;
    bin(x, z, 'g', null);
    if (i >= -4 && i < 4 && j >= -4 && j < 4) {
      for (let a of [16, 48]) {
        bin(x + a, z + 4.8, 'lamp', {});
        bin(x + 59.2, z + a, 'pole', {});
      }
      if ((i + j) % 3 === 0) {
        bin(x + 5.3, z + 9, 'tel', {});
        wall(x + 5.3, z + 9, 1, 1);
      }
    }
  }
function tree(x, z) {
  if (hypot(x - 1570, z - 1293) < 25) return;
  if (
    town(x, z) ||
    abs(x - 640 * round(x / 640)) < 6 ||
    abs(z - 640 * round(z / 640)) < 6 ||
    max(abs(x - 640 * round(x / 640)), abs(z - 640 * round(z / 640))) < 48
  )
    return;
  bin(x, z, 't', { x, z });
  wall(x, z, 0.46, 0.46);
}
for (let i = 0; i < 166000; i++) {
  let x = rnd() * 3500 - 1750,
    z = rnd() * 3500 - 1750;
  if (forest(x, z) || rnd() < 0.085) tree(x, z);
}
const blackthorn = label('BLACKTHORN', '#dfdbba', '#212226'),
  warning = label('KEEP OUT', '#7e2119'),
  surgery = label('N H S', '#164897'),
  royal = label('E II R', '#8f100d', '#f5bb54');
const aliases = [
  'CHURCH LANE',
  'HIGH STREET',
  'MILL ROAD',
  'QUEEN STREET',
  'STATION ROAD',
  'VICTORIA RD',
].map((s) => label(s, '#d4cbb9', '#302923'));
for (let i = -4; i < 4; i++)
  for (let j = -4; j < 4; j++) {
    let x = i * 64,
      z = j * 64;
    if ((i + j) % 2 == 0) {
      bin(x + 19, z - 5.16, 'post');
      wall(x + 19, z - 5.16, 0.54, 0.54);
    }
    bin(x + 9, z + 5.97, 'street');
    if ((i + j) % 3 == 0) {
      bin(x + 35, z + 5.61, 'bins');
      wall(x + 35, z + 5.61, 1.95, 0.75);
    }
  }
for (let i of [-1, 1]) {
  bin(5.6, i * 285, 'sign', i > 0 ? 0 : pi);
  bin(i * 285, -5.6, 'sign', (i * pi) / 2);
}
for (let i = -27; i < 27; i++)
  for (let j = -27; j < 27; j++) {
    let x = i * 64 + 32,
      z = j * 64 + 32;
    if (
      town(x, z) ||
      forest(x, z) ||
      max(abs(x - round(x / 640) * 640), abs(z - round(z / 640) * 640)) < 72
    )
      continue;
    if (rnd() < 0.23) {
      let a = rnd() < 0.5;
      bin(x, z, 'hedge', a);
      wall(x, z, a ? 1.1 : 36, a ? 36 : 1.1);
    } else if (rnd() < 0.145) {
      bin(x, z, 'bales');
      wall(x, z, 4, 2.26);
    }
  }
// 0.5: hedges and bales on the new outer ring, from their own seed (see hamlets).
{
  let keep = seed;
  seed = 4211;
  for (let i = -37; i < 37; i++)
    for (let j = -37; j < 37; j++) {
      if (i >= -27 && i < 27 && j >= -27 && j < 27) continue;
      let x = i * 64 + 32,
        z = j * 64 + 32;
      if (
        forest(x, z) ||
        max(abs(x - round(x / 640) * 640), abs(z - round(z / 640) * 640)) < 72 ||
        hamlets.some(([, hx, hz]) => max(abs(x - hx), abs(z - hz)) < 90)
      )
        continue;
      if (rnd() < 0.23) {
        let a = rnd() < 0.5;
        bin(x, z, 'hedge', a);
        wall(x, z, a ? 1.1 : 36, a ? 36 : 1.1);
      } else if (rnd() < 0.145) {
        bin(x, z, 'bales');
        wall(x, z, 4, 2.26);
      }
    }
  seed = keep;
}
// Woodbine Cottage, down the lane past RAF Barrow
const home = buildings.find((b) => b.home);
const localPoint = (b, u, v) => ({ x: b.x + b.s * u, z: b.z + b.s * v });
const boundary = (b, j) => localPoint(b, j * b.w * 0.265, b.d / 2);
const roomIndex = new Map();
for (let b of buildings) {
  if (!b.site) {
    let side = b.id % 2 ? 1 : -1;
    for (let j of [-1, 1]) {
      let shop = !!b.shop,
        couch = side == j,
        x = b.x + b.s * j * (b.w / 2 - (shop ? 0.77 : 1.01));
      wall(
        x,
        b.z - b.s * (shop ? 0.4 : couch ? 0.51 : 0.72),
        shop ? 1.01 : couch ? 1.26 : 1,
        shop ? 3.95 : couch ? 2.34 : 1.74,
      );
      wall(b.x + b.s * j * (b.w / 2 - 0.99), b.z - b.s * (b.d / 2 - 0.53), 1.35, 0.59);
    }
    if (b.home || b.id % 3) wall(b.x, b.z - b.s * (b.d / 2 - 0.54), 1.93, 0.6);
  }

  for (let x of [b.x - 9, b.x + 9])
    for (let z of [b.z - 9, b.z + 9]) {
      let i = area(x, z);
      if (!roomIndex.has(i)) roomIndex.set(i, new Set());
      roomIndex.get(i).add(b);
    }
}
// 0.5: upstairs. Every building with a usable upper floor gets a staircase.
for (let b of buildings) b.stair = stairOf(b);
// A few upper floors hold a case of their own, from a separate seed so the
// rest of the county's loot keeps its 0.4 ids.
{
  let keep = seed;
  seed = 5501;
  for (let b of buildings)
    if (b.stair && rnd() < 0.3) {
      // On the landing behind the top step, where you see it as you arrive.
      let p = toWorld(b, b.stair.side * (b.w / 2 - 0.95), -b.d / 2 + 0.85);
      Object.assign(addLoot(p.x, p.z, pick(['First aid', 'Tonic', 'Tonic'])), { lvl: 1, ub: b.id });
    }
  seed = keep;
}
function roomAt(o = P) {
  for (let b of roomIndex.get(area(o.x, o.z)) || [])
    if (abs(o.x - b.x) < b.w * 0.5 - 0.09 && abs(o.z - b.z) < b.d * 0.5 - 0.09) return b;
  return null;
}
const glen = label('WOODBINE', '#203332'),
  supplies = label('SALVAGE', '#143a38'),
  survivorMark = label('ALIVE', '#275747');
const paperTiles = ['#94806d', '#798174', '#8a745f', '#627677'].map((bg, i) =>
  tile(
    bg,
    () => {
      for (let x = 0; x < 132; x += 16) {
        rect(x, 0, 1, 128, '#20130945');
        for (let y = -10; y < 144; y += 24) {
          let a = x + 8,
            h = y + (x % 32) * 0.6;
          oval(a, h, 2, 4, '#41271e52');
          oval(a - 3, h + 4, 1.6, 4, '#473d2870', -0.69);
          oval(a + 3, h + 4, 1.6, 4, '#473d2870', 0.69);
        }
      }
      for (let n = 0; n < 35; n++) wash(rnd() * 128, 120, rnd() * 14, 5 + rnd() * 49, '#28150d', 0.31);
      grime(170);
    },
    18,
  ),
);
const rug = tile(
  '#712a24',
  () => {
    for (let n of [2, 5, 9, 12, 15, 60]) {
      C.strokeStyle = n % 2 ? '#341f1a' : '#ad8857';
      C.lineWidth = 2;
      C.strokeRect(n, n, 128 - 2 * n, 128 - 2 * n);
    }
    for (let j = 0; j < 7; j++)
      for (let k = 0; k < 7; k++) {
        let u = j * 14 + 22,
          v = k * 14 + 22;
        oval(u, v, 5, 5, '#42251e');
        oval(u, v, 3, 3, '#987344');
        dot(u, v, 1.4, '#393322');
      }
    grime(330);
  },
  35,
);
const paintings = Array.from({ length: 4 }, (_, k) =>
  tile(
    ['#b18867', '#b8ab89', '#635f68', '#8f7664'][k],
    () => {
      dot(28 + k * 11, 40, 15, '#ddbd81');
      for (let x = 0; x < 128; x++) {
        let y = 58 + sin(x * 0.066 + k) * 13;
        rect(x, y, 1, 90, '#514c39');
        rect(x, 81 + sin(x * 0.084) * 6, 1, 54, '#2d352a');
      }
      rect(48, 68, 33, 22, '#b59872');
      for (let j = 0; j < 12; j++) rect(45 + j, 66 - j, 39 - 2 * j, 2, '#4e2b21');
      for (let n = 0; n < 21; n++) {
        let x = pick([rnd() * 45, 91 + rnd() * 37]);
        line(x, 97, x, 50, 2, '#35291b');
        dot(x, 43 + rnd() * 28, 5 + rnd() * 11, '#383729');
      }
      grime(250);
    },
    23,
  ),
);
const book = tile(
  '#201e1a',
  () => {
    for (let x = 1; x < 127;) {
      let w = 4 + rnd() * 8,
        h = rnd() * 35;
      rect(x, h, w, 128, pick(['#74302a', '#365047', '#927e5c', '#564335', '#776f57']));
      rect(x, h + 17, w, 3, '#bda563');
      rect(x, 110, w, 2, '#a69460');
      x += w + 1;
    }
  },
  20,
);
const glass = tile(
  null,
  () => {
    for (let i of [1, 61, 122]) rect(i, 0, 5, 128, '#cec6b1');
    for (let i of [0, 48, 123]) rect(0, i, 128, 5, '#d3c6a5');
    for (let j = 0; j < 31; j++) {
      let a = rnd() * 128;
      line(a, 0, a - 2, 18 + rnd() * 81, 1.1, '#aec8bf83');
    }
  },
  13,
);
const crt = tile(
  '#465351',
  () => {
    for (let i = 0; i < 128; i += 3) rect(0, i, 128, 1, '#191b1a');
    rect(0, 76, 128, 6, '#ccd7ce60');
  },
  122,
);
const dialTex = label('09:46', '#121816', '#da3021');
const fireTex = tile(
  '#281011',
  () => {
    for (let i = 0; i < 130; i++) {
      let x = rnd() * 128;
      wash(x, 95 + rnd() * 36, 1 + rnd() * 9, rnd() * 84, pick(['#f48122', '#e44508', '#ffe27d']), 0.95);
    }
  },
  26,
);
function shell(b) {
  let { x, z, s, w, d, h, t, tone } = b,
    a = w / 2,
    f = d / 2,
    u = w * 0.265;
  // Ground floors are hollow. Door and both casements share the same collision layout.
  box(0, -0.1, -f, w, 3.2, 0.3, tone, t, 2.4);
  for (let j of [-1, 1]) {
    box(j * a, -0.1, 0, 0.3, 3.2, d, tone, t, 2.4);
    box(j * (w / 4 + 0.58), -0.1, f, w / 2 - 1.16, 0.88, 0.3, tone, t, 2.4);
    box(j * (w / 4 + 0.58), 2.16, f, w / 2 - 1.16, 0.89, 0.3, tone, t, 2.4);
    let m = 1.16,
      l = u - 0.85,
      r = u + 0.85;
    for (let [left, right] of [
      [m, l],
      [r, a],
    ])
      box((j * (right + left)) / 2, 0.76, f, right - left, 1.42, 0.3, tone, t, 2.4);
    for (let p of [-1, 1]) box(j * u + p * 0.845, 0.72, f, 0.075, 1.5, 0.36, 0xbcac8d, rough);
    box(j * u, 0.71, f, 1.86, 0.08, 0.52, 0x9e937d, rough);
    box(j * 1.14, 0, f, 0.115, 2.27, 0.36, 0x453528, wood);
  }
  box(0, 2.18, f, 2.36, 0.87, 0.35, 0x523d2d, wood);
  if (b.stair) {
    // 0.5: a hollow upper storey: four walls, a ceiling and a floor open over the stairs.
    // The slab stops ~5 cm short of the room's ceiling (2.986) and floorboards (rise):
    // vertex snapping shifts each surface by up to half a pixel, so thinner gaps flicker.
    let st = b.stair,
      y = 3.035,
      k = FLOORS.rise - 0.05 - y,
      cw = st.x1 - st.x0;
    for (let j of [-1, 1]) {
      box(0, y, j * f, w, h - y, 0.3, tone, t, 2.35);
      box(j * a, y, 0, 0.3, h - y, d, tone, t, 2.35);
    }
    box(0, h - 0.22, 0, w, 0.22, d, tone, t, 2.35);
    box((st.x0 - a) / 2, y, 0, st.x0 + a, k, d, tone, t, 2.35);
    box((st.x1 + a) / 2, y, 0, a - st.x1, k, d, tone, t, 2.35);
    box(st.cx, y, (st.zt - f) / 2, cw, k, st.zt + f, tone, t, 2.35);
    box(st.cx, y, (st.zb + f) / 2, cw, k, f - st.zb, tone, t, 2.35);
  } else box(0, 3, 0, w, h - 3, d, tone, t, 2.35);
  flat(0, 0.04, 0, w, d, b.shop || b.id % 5 == 2 ? pave : wood, 0xab947d, 4, 3);
  if (b.home) {
    panel(0, 2.24, f + 0.204, 2.16, 0.44, glen + 256);
    for (let j of [-1, 1]) {
      box(j * 1.43, 1.8, f + 0.23, 0.15, 0.31, 0.17, 0xffb753, 256);
      box(j * 1.43, 2.11, f + 0.23, 0.21, 0.07, 0.26, 0x282321);
    }
    box(0, 2.73, f + 0.55, 3.5, 0.18, 1.5, 0x6a5041, slate);
  }
}
function dressRoom(b) {
  const { w, d, id: i } = b,
    a = w / 2 - 0.18,
    f = d / 2 - 0.18;
  origin(b.x, 0, b.z, b.s > 0 ? 0 : pi);
  let paper = paperTiles[i % 4],
    carpet = pick([0xfff1e6, 0x9da8a7, 0xedc997]);
  panel(0, 0.1, -f, w - 0.34, 2.9, paper, 0xe7dfd8, 5, 1.4);
  panel(0, 0.05, -f + 0.017, w - 0.3, 0.81, wood, 0x856c5c, 6, 1);
  box(0, 2.84, -f + 0.04, w - 0.34, 0.14, 0.13, 0x84725b);
  if (b.stair) upstairs(b, paper, a, f);
  else flat(0, 2.986, 0, w - 0.35, d - 0.35, rough, 0xb1a38e, 4, 4);
  for (let j of [-1, 1]) {
    let xx = j * a;
    quad([xx, 0.09, -f], [xx, 0.09, f], [xx, 2.96, f], [xx, 2.96, -f], paper, 0xe2d9c9, 5, 1.5);
    box(xx, 0.05, 0, 0.06, 0.77, d - 0.38, 0x82634d, wood, 1.8);
    box(xx, 2.82, 0, 0.14, 0.17, d - 0.34, 0x8a7861);
    box(xx, 0.79, 0, 0.13, 0.07, d - 0.38, 0x6d5040);
  }
  flat(0, 0.061, -0.68, 4.15, 3.35, rug, carpet);
  if (!b.site) {
    box(0, 1.25, -f + 0.07, 1.72, 1.24, 0.13, 0x4b301c, rough);
    panel(0, 1.34, -f + 0.147, 1.56, 1.06, paintings[i % 4]);
    let side = i % 2 ? 1 : -1;
    if (b.shop) {
      for (let j of [-1, 1]) {
        let x = j * (a - 0.59);
        box(x, 0.05, -0.4, 1.02, 0.95, 4, 0x674c38, wood);
        box(x, 0.97, -0.4, 1.11, 0.11, 4.13, 0xa29583, rough);
        for (let n = 0; n < 15; n++)
          box(
            x + rnd() * 0.5 - 0.25,
            1.08,
            rnd() * 3.8 - 2.3,
            0.2,
            0.13 + rnd() * 0.43,
            0.16,
            pick([0x713e2e, 0xb5ae81, 0x78825a]),
            rough,
          );
      }
    } else {
      let x = side * (a - 0.83);
      let bed = i % 3 == 0 && !b.home;
      let upholstery = bed ? 0xd7c9ac : pick([0x853c34, 0x475a51, 0x83734e, 0x63534f]);
      box(x, 0.15, -0.51, 1.36, 0.32, 2.45, 0x4b3525, wood);
      for (let n of [-1, 0, 1]) box(x, 0.42, -0.51 + n * 0.79, 1.32, 0.21, 0.785, upholstery, textile);
      if (bed) {
        box(x, 0.64, -1.31, 1.12, 0.15, 0.48, 0xc8baa5, textile);
        flat(x, 0.648, -0.02, 1.29, 1.4, rug);
      } else {
        box(x + 0.53 * side, 0.54, -0.51, 0.27, 0.62, 2.4, upholstery, textile);
        for (let j of [-1, 1]) box(x, 0.39, -0.51 + j * 1.15, 1.32, 0.41, 0.22, upholstery, textile);
      }
      let tx = -x;
      box(tx, 0.06, -0.72, 1.12, 0.54, 1.84, 0x654732, wood);
      box(tx, 0.6, -0.72, 0.87, 0.69, 0.7, 0x3f3834, rough);
      panel(tx, 0.69, -0.355, 0.69, 0.49, crt + 256);
      box(tx + 0.38, 0.85, -0.34, 0.06, 0.058, 0.04, 0xfa3719, 256);
      for (let j of [-1, 1])
        tube([tx, 1.29, -0.71], [tx + j * 0.28, 1.7, -0.72], 0.013, 0.008, 0x343230, 0, 4);
    }
    for (let j of [-1, 1]) {
      let x = j * (a - 0.81);
      box(x, 0.07, -f + 0.35, 1.4, 2.22, 0.59, 0x69482e, wood);
      for (let n = 0; n < 4; n++) {
        let y = 0.24 + n * 0.49;
        panel(x, y, -f + 0.662, 1.25, 0.4, book);
        box(x, y - 0.046, -f + 0.45, 1.33, 0.07, 0.55, 0x4e3525);
      }
    }
    if (b.home || i % 3 != 0) {
      box(0, 0.08, -f + 0.36, 1.95, 1.03, 0.61, 0xd4c3a3, stone, 1.6);
      panel(0, 0.1, -f + 0.675, 1.18, 0.72, fireTex + 256);
      box(0, 1.06, -f + 0.43, 2.17, 0.104, 0.83, 0x654332, wood);
    }
    if (!b.home && i % 5 == 3) flat(0.2, 0.072, 1, 2.5, 3, blood, GORE.dry.old);
  }
  // Ceiling rose, braided cable, pleated shade
  tube([0, 2.49, -0.7], [0, 2.99, -0.7], 0.011, 0.011, 0x372a21, 0, 4);
  tube([0, 2.24, -0.7], [0, 2.55, -0.7], 0.37, 0.14, 0xe7a360, rough + 256, 9);
  tube([0, 2.19, -0.7], [0, 2.25, -0.7], 0.087, 0.09, 0xffdfa1, 256);
}
/**
 * The staircase, the ground-floor ceiling around its stairwell, and the
 * furnished upper room. Drawn in dressRoom's local frame (a and f are the
 * room's inner half-width and half-depth).
 */
function upstairs(b, paper, a, f) {
  let { w, d, h } = b,
    st = b.stair,
    up = FLOORS.rise,
    run = st.zb - st.zt,
    cw = st.x1 - st.x0,
    inner = st.side > 0 ? st.x0 : st.x1,
    // The four pieces of a ceiling or floor round the stairwell, at height y.
    // Cut into small cells with position-based texture coordinates, so boards run on across the seams.
    around = (y, tex, c) => {
      floorCells(-a, st.x0, -f, f, y, tex, c);
      floorCells(st.x1, a, -f, f, y, tex, c);
      floorCells(st.x0, st.x1, -f, st.zt, y, tex, c);
      floorCells(st.x0, st.x1, st.zb, f, y, tex, c);
    };
  around(2.986, rough, 0xb1a38e);
  // Fifteen steps, closed underneath on the room side, with a handrail.
  let n = 15;
  for (let k = 0; k < n; k++) {
    let z1 = st.zb - (run * k) / n,
      z2 = st.zb - (run * (k + 1)) / n,
      y = (up * (k + 1)) / n;
    box(st.cx, y - 0.05, (z1 + z2) / 2, cw, 0.05, z1 - z2 + 0.03, 0x8a6a4c, wood);
    box(st.cx, y - up / n, z1 - 0.015, cw, up / n, 0.03, 0x5e4532, wood);
    box(inner, 0, (z1 + z2) / 2, 0.06, y, z1 - z2, 0xd8cfc0, paper, 1.5);
  }
  tube([inner, 0.95, st.zb], [inner, up + 0.95, st.zt], 0.03, 0.03, 0x4b3221, wood, 5);
  // Upper room: boards, wallpaper, ceiling, windows, a bed and a wardrobe.
  around(up + 0.004, wood, 0x9c8068);
  let top = h - 0.23,
    wall = top - up;
  panel(0, up, -f, w - 0.34, wall, paper, 0xd9d0c4, 5, 1.2);
  panel(0, up, f, -(w - 0.34), wall, paper, 0xd9d0c4, 5, 1.2);
  for (let j of [-1, 1])
    quad([j * a, up, -f], [j * a, up, f], [j * a, top, f], [j * a, top, -f], paper, 0xd2c8b9, 5, 1.2);
  floorCells(-(w - 0.35) / 2, (w - 0.35) / 2, -(d - 0.35) / 2, (d - 0.35) / 2, top, rough, 0xa89a86);
  for (let j of [-1, 1]) panel(j * w * 0.244, up + 0.62, f - 0.012, -1.3, 1.42, win, 0x9e978c);
  panel(0, up + 0.62, -f + 0.012, 1.3, 1.42, win, 0x9e978c);
  // Banister round the stairwell.
  for (let k = 0; k <= 4; k++) {
    let z = st.zt + (run * k) / 4;
    tube([inner, up, z], [inner, up + 0.95, z], 0.035, 0.035, 0x4b3221, wood, 4);
  }
  tube([inner, up + 0.95, st.zt], [inner, up + 0.95, st.zb], 0.035, 0.035, 0x4b3221, wood, 4);
  furnishUpper(b, upperRoom(b), -st.side, a, f, up);
  // A bare bulb on a flex.
  tube([0, top - 0.35, -0.4], [0, top, -0.4], 0.011, 0.011, 0x372a21, 0, 4);
  tube([0, top - 0.43, -0.4], [0, top - 0.33, -0.4], 0.06, 0.06, 0xffdfa1, 256);
}
/**
 * Furniture for a first floor, against the wall away from the stairs (side s,
 * so x = s * (a - k) is k metres off that wall) and clear of the landing,
 * where loot can lie. Drawn in dressRoom's local frame at floor height up.
 * @param {object} b building
 * @param {string} kind a name from UPPER_ROOMS
 * @param {number} s the furnished side, -1 or 1
 * @param {number} a inner half-width
 * @param {number} f inner half-depth
 * @param {number} up floor height
 */
function furnishUpper(b, kind, s, a, f, up) {
  const X = (k) => s * (a - k),
    enamel = 0xe6e1d4;
  if (kind == 'nursery') {
    // Two small beds head to the back wall, blue and red, a toy chest and blocks on a rug.
    for (let [k, quilt] of [
      [0.62, 0x3f5d86],
      [2.02, 0xa3433a],
    ]) {
      let x = X(k),
        z = -f + 1;
      box(x, up, z, 0.92, 0.3, 1.75, 0xd8cfbd, plain);
      box(x, up, -f + 0.12, 0.92, 0.75, 0.06, 0xd8cfbd, plain);
      box(x, up + 0.3, z + 0.05, 0.84, 0.14, 1.6, quilt, textile);
      box(x, up + 0.44, z - 0.6, 0.6, 0.1, 0.3, 0xeee4d0, textile);
    }
    box(X(1.32), up, -f + 0.3, 0.42, 0.5, 0.4, 0x7a5a3e, wood);
    box(X(0.62), up + 0.44, -f + 0.7, 0.22, 0.24, 0.16, 0x8a6240, textile);
    flat(X(1.3), up + 0.03, 0.7, 2.2, 1.6, rug, 0x6f8fb0);
    box(X(0.4), up, 1.7, 0.62, 0.48, 1, 0x41608a, wood);
    box(X(0.4), up + 0.48, 1.7, 0.66, 0.05, 1.04, 0x2f4a6b, wood);
    for (let n = 0; n < 6; n++)
      box(X(0.9 + 0.23 * n), up, 0.3 + 0.17 * ((n * 5) % 3), 0.12, 0.12, 0.12, [0xc23b2b, 0xe0b83a, 0x3d6fb0][n % 3], plain);
  } else if (kind == 'bathroom') {
    // Tiled floor, a bath along the wall, basin and mirror, toilet by the front.
    floorCells(X(2.8), X(0), -f + 0.2, f - 0.2, up + 0.025, stone, 0xd9d6cb, 1.33, 0.93);
    let z = -f + 1;
    box(X(0.42), up, z, 0.8, 0.56, 1.7, enamel, plain);
    flat(X(0.42), up + 0.565, z, 0.62, 1.5, rough, b.id % 3 ? 0x59625b : 0x6a2a22);
    if (!(b.id % 3)) flat(X(0.42), up + 0.57, z + 0.2, 0.55, 0.9, blood, GORE.dry.old);
    tube([X(0.42), up + 0.56, -f + 0.25], [X(0.42), up + 0.76, -f + 0.25], 0.02, 0.02, 0xb9b4a8, 0, 4);
    tube([X(0.3), up, 0.3], [X(0.3), up + 0.72, 0.3], 0.09, 0.12, enamel, plain, 7);
    box(X(0.28), up + 0.72, 0.3, 0.42, 0.16, 0.56, enamel, plain);
    let m = s * (a - 0.01);
    quad([m, up + 1.05, 0.02], [m, up + 1.05, 0.58], [m, up + 1.62, 0.58], [m, up + 1.62, 0.02], rough, 0x7f8f8d);
    tube([X(0.45), up, 1.5], [X(0.45), up + 0.4, 1.5], 0.16, 0.2, enamel, plain, 7);
    box(X(0.45), up + 0.4, 1.5, 0.4, 0.04, 0.45, 0x5a4636, wood);
    box(X(0.12), up + 0.4, 1.5, 0.2, 0.42, 0.48, enamel, plain);
    box(X(0.35), up, 2.5, 0.45, 0.5, 0.45, 0xb3a88a, textile);
  } else if (kind == 'boxroom') {
    // Tea chests, cardboard boxes, a suitcase, a rolled carpet and furniture under dust sheets.
    for (let [k, z, y, w, h, d, c, t] of [
      [0.42, -f + 0.45, 0, 0.72, 0.62, 0.72, 0x7d5e3c, wood],
      [0.42, -f + 0.45, 0.62, 0.56, 0.42, 0.5, 0xa38a62, rough],
      [1.2, -f + 0.45, 0, 0.72, 0.62, 0.72, 0x7d5e3c, wood],
      [1.25, -f + 0.45, 0.62, 0.7, 0.2, 0.45, 0x5b3a2a, textile],
      [0.4, -f + 1.3, 0, 0.6, 0.45, 0.8, 0x9c8058, rough],
      [2, -f + 0.4, 0, 0.5, 0.36, 0.5, 0xa38a62, rough],
      [0.85, 0.9, 0, 1, 0.55, 1, 0xe2dccd, textile],
      [0.45, 0.9, 0.55, 0.22, 0.5, 1, 0xe2dccd, textile],
      [0.35, 2.4, 0, 0.6, 1.9, 0.6, 0xd9d2c2, textile],
    ])
      box(X(k), up + y, z, w, h, d, c, t);
    tube([X(0.25), up + 0.15, 1.5], [X(0.25), up + 0.15, 1.95], 0.15, 0.15, 0x712a24, rug, 7);
    tube([X(1.5), up, 2.6], [X(1.5), up + 1.45, 2.6], 0.02, 0.02, 0x3a3029, 0, 4);
    tube([X(1.5), up + 1.4, 2.6], [X(1.5), up + 1.7, 2.6], 0.24, 0.13, 0xb09a72, rough, 7);
  } else if (kind == 'study') {
    // Bookcase on the back wall, a desk with a typewriter, a chair and an armchair.
    let x = X(0.8);
    box(x, up, -f + 0.3, 1.4, 2, 0.5, 0x69482e, wood);
    for (let n = 0; n < 4; n++) {
      let y = up + 0.2 + n * 0.45;
      panel(x, y, -f + 0.565, 1.25, 0.36, book);
      box(x, y - 0.05, -f + 0.36, 1.33, 0.06, 0.45, 0x4e3525);
    }
    box(X(0.45), up, 0.9, 0.8, 0.74, 1.5, 0x5c412d, wood);
    box(X(0.45), up + 0.74, 0.8, 0.36, 0.14, 0.4, 0x2a2b2a, rough);
    flat(X(0.45), up + 0.745, 1.3, 0.3, 0.4, plain, b.id % 4 == 3 ? 0x8a2a20 : 0xe9e2cf);
    tube([X(0.25), up + 0.74, 1.5], [X(0.25), up + 1.15, 1.5], 0.015, 0.015, 0x2f2a25, 0, 4);
    tube([X(0.25), up + 1.08, 1.5], [X(0.25), up + 1.25, 1.5], 0.16, 0.07, 0x355a45, rough, 7);
    box(X(1.15), up, 0.9, 0.5, 0.46, 0.5, 0x4b3525, wood);
    box(X(1.38), up + 0.46, 0.9, 0.06, 0.5, 0.48, 0x4b3525, wood);
    for (let n = 0; n < 4; n++) flat(X(1.4 + 0.35 * n), up + 0.03 + n * 0.012, 0.3 + 0.4 * (n % 2), 0.3, 0.4, plain, 0xe6dfcc);
    box(X(0.6), up, 2.7, 0.9, 0.45, 0.9, 0x6b3b32, textile);
    box(X(0.2), up + 0.45, 2.7, 0.2, 0.55, 0.9, 0x6b3b32, textile);
  } else {
    // Bedroom: a double bed, bloodied in some houses, and a wardrobe.
    let bx = X(0.82),
      bz = -f + 1.15;
    box(bx, up, bz, 1.5, 0.34, 2.15, 0x4b3525, wood);
    box(bx, up + 0.34, bz + 0.03, 1.38, 0.2, 2.02, 0xd3c6ad, textile);
    box(bx, up + 0.54, bz - 0.8, 1.1, 0.13, 0.42, 0xe8ddc8, textile);
    if (b.id % 4 == 1) flat(bx, up + 0.555, bz + 0.3, 1.2, 1.3, blood, GORE.dry.old);
    box(X(0.33), up, 1.6, 0.62, 2.05, 1.3, 0x5d4330, wood);
  }
}
const interiors = new Set();
function nearbyRooms() {
  for (let b of interiors)
    if (dist(b, P) > 36) {
      scene.remove(b.room);
      b.room.geometry.dispose();
      delete b.room;
      interiors.delete(b);
    }
  for (let b of buildings)
    if (!b.room && dist(b, P) < 26) {
      seed = 6112 + b.id;
      dressRoom(b);
      b.room = mesh();
      scene.add(b.room);
      interiors.add(b);
    }
}

function dress(t, x, z, b) {
  origin(x, height(x, z), z);
  if (t == 'post') {
    tube([0, 0, 0], [0, 1.37, 0], 0.31, 0.29, 0xbe2416, rough, 9);
    tube([0, 1.36, 0], [0, 1.48, 0], 0.35, 0.33, 0xc41b0e, 0, 9);
    tube([0, 0, 0], [0, 0.29, 0], 0.32, 0.32, 0x1b1618, 0, 9);
    for (let j of [-1, 1]) {
      panel(0, 1.02, j * 0.301, 0.34, 0.076, 0, 0x160d0b);
      panel(0, 0.57, j * 0.302, j * 0.31, 0.24, royal);
    }
  } else if (t == 'street' || t == 'sign') {
    let u = t == 'street' ? 1 : 1.61,
      v = t == 'street' ? 0.29 : 0.78;
    origin(x, height(x, z), z, b || 0);
    for (let i of [-1, 1]) box(i * u * 0.83, -0.13, 0, 0.067, 1.22, 0.068, 0x292625);
    box(0, 0.74, 0, u * 2, v, 0.08, 0x27221e);
    for (let j of [-1, 1])
      panel(
        0,
        0.77,
        j * 0.052,
        j * (u * 2 - 0.06),
        v - 0.06,
        t == 'street' ? aliases[abs(floor(z / 64)) % aliases.length] : blackthorn,
      );
  } else if (t == 'bins') {
    for (let j of [-0.45, 0.45]) {
      box(j, 0.08, 0, 0.73, 1, 0.78, 0x2f4439, rough);
      box(j, 1.08, 0, 0.79, 0.1, 0.84, 0x293c31);
      box(j, 0.04, 0, 0.77, 0.13, 0.18, 0x242321);
    }
    for (let j = 0; j < 4; j++)
      tube([0.88 + j * 0.17, 0.04, 0], [1 + j * 0.18, 0.42, 0.18], 0.319, 0.093, 0x272629, rough, 6);
  } else if (t == 'hedge') {
    for (let j = -18; j < 18; j += 2) {
      let a = x + (b ? 0 : j),
        d = z + (b ? j : 0);
      origin(a, height(a, d), d, b ? pi / 2 : 0);
      box(0, -0.52, 0, 2.01, 1.28, 1.06, 0x897e5a, stone, 1.65);
      crossPanel(0, 0.14, 0, 3.4, 1.79, bush, 0x9d995b);
    }
  } else if (t == 'bales') {
    for (let i of [-1, 1]) tube([i, 0.86, -1], [i, 0.86, 1], 0.91, 0.91, 0xd2a954, rough, 9);
    tube([0, 2.34, -1], [0, 2.34, 1], 0.89, 0.89, 0xe9bc65, rough, 9);
  }
}
function facade(b) {
  let { x, z, s, w, d, h, site: o, shop } = b,
    f = d / 2;
  origin(x, 0, z, s == 1 ? 0 : pi);
  for (let j of [-1, 1]) {
    box(j * (w * 0.5 - 0.26), 0.1, f + 0.19, 0.096, h - 0.17, 0.11, 0x302728);
    box(j * (w * 0.5 - 0.26), h - 0.33, f + 0.21, 0.22, 0.19, 0.19, 0x282425);
    box(j * w * 0.313, 0.012, f + 0.21, w * 0.376, 0.27, 0.15, 0x5b453c, stone);
    if (!o && !shop) panel(j * w * 0.244, 3.38, f + 0.06, 2.26, 0.19, stone);
    for (let a of [-1, 1])
      for (let y of [0.87, 3.62]) {
        let p = w * 0.5 * j + 0.18 * j;
        if (h > 5.48 && abs(x - 64 * round(x / 64)) < 24) {
          quad(
            [p, y, a * 2 - 0.68],
            [p, y, a * 2 + 0.68],
            [p, y + 1.42, a * 2 + 0.68],
            [p, y + 1.42, a * 2 - 0.68],
            win,
            0xbfb3a3,
          );
          box(p, y - 0.11, a * 2, 0.23, 0.11, 1.6, 0xbaaa97);
        }
      }
  }
  if (o) {
    let k = o.kind;
    if (k == 'pub' || k == 'police' || k == 'health') {
      let a = k == 'pub' ? 0x841e19 : k == 'health' ? 0x356753 : 0x293a4f;
      box(-4.4, 3.93, f + 1, 0.09, 0.09, 2.34, 0x252024);
      box(-4.4, 2.67, f + 1.6, 0.09, 1.26, 1.07, a);
      for (let j of [-1, 1]) {
        let p = -4.4 + j * 0.06;
        quad(
          [p, 2.74, f + 1.12],
          [p, 2.74, f + 2.08],
          [p, 3.82, f + 2.08],
          [p, 3.82, f + 1.12],
          k == 'health' ? surgery : k == 'police' ? o.t : warning,
        );
      }
    }
    if (k == 'health')
      for (let n of [-1, 1]) {
        box(n * 2.64, 0.16, 1.41, 1.36, 0.58, 2.25, 0xd1d2cb, rough);
        box(n * 2.64, 0.77, 1.41, 1.39, 0.13, 2.25, 0x769997);
        flat(n * 2.64, 0.91, 1.55, 1.33, 1.7, blood, GORE.dry.old);
      }
    if (k == 'pub')
      for (let j of [-1, 1])
        for (let r = 0; r < 3; r++) {
          let u = 3.17 * j,
            v = -1.55 + r * 1.27;
          tube([u, 0.05, v], [u, 0.64, v], 0.079, 0.079, 0x5e4734, wood);
          tube([u, 0.64, v], [u, 0.72, v], 0.28, 0.28, 0x861c11, rough);
        }
    if (k == 'mill' || k == 'farm' || k == 'tower')
      for (let a of [-1, 1])
        for (let r of [0, 1, 2]) box(2.9 * a, 0.08 + r * 0.71, -2.4, 1, 0.69, 0.92, 0xa07e5e, wood);
    if (k == 'manor')
      for (let j of [-1, 1])
        tube([j * 1.68, 0.03, 5.64], [j * 1.68, 5.91, 5.64], 0.36, 0.27, 0xd8cdb6, stone, 7);
  }
}
let companion = null;
function escort(dt) {
  if (track < 0 || !P.stage[track] || jobs[track][3] != 'rescue') {
    companion = null;
    return;
  }
  if (ride) {
    companion = null;
    return;
  }
  if (!companion || companion.id != track || dist(companion, P) > 11)
    companion = { x: P.x, z: P.z, a: P.a, id: track, f: 0 };
  let b = companion,
    d = dist(b, P);
  if (d > 1.71) {
    b.a = angle(b, P);
    let s = dt * min(7.4, 2 + d);
    travel(b, sin(b.a) * s, cos(b.a) * s, 0.24);
    b.f += s * 3.4;
  }
}
function drawCompanion() {
  let b = companion;
  if (!b || ride || dist(P, b) < 0.55 || b.id != track) return;
  origin(b.x, height(b.x, b.z) + 0.066, b.z, b.a);
  flat(0, 0.02, 0, 1.07, 1.05, shadow);
  let c = [0xcd9b43, 0x657797, 0x4c795d][track % 3];
  for (let j of [-1, 1]) {
    tube([j * 0.105, 0.8, 0], [j * 0.12, 0.08, sin(b.f) * 0.21 * j], 0.119, 0.075, 0x3d3542, rough);
    tube([j * 0.18, 1.31, 0], [j * 0.29, 0.85, -sin(b.f) * 0.15 * j], 0.104, 0.061, c, rough);
    box(j * 0.12, 0.002, sin(b.f) * 0.21 * j, 0.15, 0.12, 0.22, 0x201815);
  }
  tube([0, 0.72, 0], [0, 1.36, 0], 0.186, 0.23, c, rough, 7);
  tube([0, 1.35, 0], [0, 1.63, 0.03], 0.085, 0.144, 0xe8ac82, rough);
  tube([0, 1.58, 0.026], [0, 1.703, 0.013], 0.154, 0.115, 0x493124, rough);
  box(0, 1.38, -0.086, 0.25, 0.258, 0.12, 0x493124, rough);
  for (let j of [-1, 1]) box(j * 0.057, 1.53, 0.151, 0.034, 0.016, 0.019, 0x382c23);
  box(0, 1.452, 0.149, 0.062, 0.017, 0.012, 0x672721);
}

function house(b) {
  let { x, z, s, w, d, h, t, site: o, shop, tone } = b,
    f = d / 2,
    k = o?.kind;
  seed = b.s0;
  origin(x, 0, z, s == 1 ? 0 : pi);
  flat(0, 0.026, 0, w + 3, d + 3, shadow);
  shell(b);
  if (o) {
    for (let a of [-1, 1]) {
      box(a * 4.7, 0.03, -0.4, 1.3, 0.85, 2.1, 0x937962, wood);
      box(a * 4.7, 0.9, -0.4, 1.39, 0.06, 2.2, 0x9d9885, rough);
      for (let n = 0; n < 5; n++)
        box(
          a * (4.3 + rnd() * 0.75),
          0.96,
          rnd() * 1.7 - 1.2,
          0.17,
          0.12 + 0.27 * rnd(),
          0.16,
          pick([0xcdaf7a, 0x44392b, 0x475138]),
          rough,
        );
      box(a * 3.5, 0.12, -4.7, 3.2, 2, 0.4, 0x766456, wood);
      for (let y of [0.55, 1.15, 1.72]) box(a * 3.5, y, -4.36, 3.2, 0.08, 0.55, 0x49382c);
      panel(a * 3.5, 1.15, -4.06, 2.2, 0.45, a == 1 && o.gun ? armTex : radioTex);
    }

    box(0, 2.85, 0, 2, 0.14, 0.22, 0xffdf9a, 256);
    panel(0, 1, -f + 0.19, 2.6, 1.15, o.t + 256);
    flat(-1, 0.051, -1.4, 2.8, 3, blood, GORE.dry.old);
    if (o.safe) panel(0, 2.04, f + 0.21, 1.92, 0.41, safeTex + 256);
  }
  for (let side of [-1, 1]) {
    for (let j of [-1, 1]) {
      for (let n = 0; n < 2; n++) {
        if (!n && side === 1) continue;
        let xx = j * w * 0.265,
          yy = n ? 3.68 : 0.77,
          ww = !n && (shop || o) ? 3.45 : 1.62,
          zz = (f + (!n ? 0.17 : 0.043)) * side;
        let a = rnd() < 0.13 ? glow + 256 : win;
        panel(xx, yy, zz, ww, 1.39, a);
        box(xx, yy - 0.12, zz, ww + 0.24, 0.12, 0.28, 0xc2af94);
        if (!n && a == win && rnd() < 0.33)
          for (let r of [0.19, 0.67])
            panel(xx, yy + r, zz + side * 0.035, ww + 0.2, 0.22, wood, 0xb9a88c, 2, 1);
      }
    }
    let l = w / 2 + 0.28,
      e = side * (f + 0.36),
      y = h + 2.42;
    quad(
      [-l, h, e],
      [l, h, e],
      [l, y, 0],
      [-l, y, 0],
      slate,
      side == 1 ? 0xfff5e0 : 0xa09792,
      w / 2.7,
      2.5,
    );
    quad([l * side, h, -f], [l * side, h, f], [l * side, y, 0], [l * side, y, 0], t, tone, 4, 1);
    box(0, h - 0.16, e, w + 0.6, 0.2, 0.17, 0x292629);
  }
  if (shop || o) {
    box(0, 2.47, f + 0.23, w - 0.18, 0.93, 0.37, 0x31251e);
    panel(0, 2.52, f + 0.43, w - 0.34, 0.83, o ? o.t : shop, 0xffffff);
    if (k == 'pub' || shop)
      quad(
        [-w / 2, 2.18, f + 1.01],
        [w / 2, 2.18, f + 1.01],
        [w / 2, 2.51, f + 0.27],
        [-w / 2, 2.51, f + 0.27],
        rough,
        k == 'pub' ? 0x92221a : 0x36524c,
      );
  }
  box(-w * 0.33, h + 1, -0.82, 0.86, 2.3, 0.9, tone, brick, 2);
  box(-w * 0.33, h + 3.3, -0.82, 0.99, 0.14, 1, 0x736354);
  for (let a of [-0.24, 0.24]) box(-w * 0.33 + a, h + 3.4, -0.82, 0.28, 0.48, 0.3, 0x693722);
  if (k == 'church') {
    box(-4, 3, 0, 4, 10, 4, 0xffffff, stone, 2);
    tube([-4, 13, 0], [-4, 21, 0], 3, 0, 0x302e31, slate, 4);
    box(-4, 20, 0, 0.14, 2, 0.15, 0x302626);
    box(-4, 21.32, 0, 1.34, 0.13, 0.13, 0x302626);
    for (let i = 0; i < 14; i++) {
      let x = rnd() * 15 - 8,
        z = -7 - rnd() * 9;
      box(x, 0, z, 0.62, 0.93, 0.17, 0x87837a, stone);
      box(x, 0.93, z, 0.5, 0.11, 0.14, 0x88837a);
    }
  }
  if (k == 'tower') {
    for (let i = 0; i < 21; i++) {
      let w = 2 - i * 0.08;
      box(0, 6 + i, 0, w, 0.08, w, 0x85827c);
      for (let j of [-1, 1]) box(j * w * 0.5, 6 + i, 0, 0.12, 1, 0.12, i % 2 ? 0x992323 : 0xe6ddd1);
    }
    box(0, 27, 0, 0.4, 0.45, 0.4, 0xff1807, 256);
  }
  if (k == 'farm' || k == 'mill')
    for (let j of [-1, 1]) tube([j * 3, 0, -10], [j * 3, 11, -10], 2.22, 2.22, 0x959697, rough, 10);
  if (rnd() < 0.44) flat(1.4, 0.06, f + 1.4, 3, 2, blood, GORE.dry.old);
}
function vegetation(x, z) {
  let y = height(x, z),
    h = 6 + 8 * rnd(),
    w = h * (0.41 + rnd() * 0.31),
    col = pick([0xffc778, 0xc3c58c, 0xe68f49, 0xbbb899, 0xeee0ae, 0x957d55]);
  origin(x, y - 0.27, z, rnd() * pi);
  if (!town(x, z) && rnd() < 0.42) {
    crossPanel(0, 0, 0, w, h * 1.3, pine, 0xc8c9ae);
    box(0, 0, 0, 0.41, 3, 0.4, 0x493c32, bark);
    return;
  }
  box(0, 0, 0, 0.46, h * 0.72, 0.45, 0xffffff, bark);
  for (let i of [-1, 1]) {
    let a = w * 0.26 * i;
    quad(
      [-0.16, h * 0.23, 0],
      [0.18, h * 0.23, 0],
      [a + 0.06, h * 0.64, 0],
      [a - 0.1, h * 0.64, 0],
      bark,
      0xffffff,
    );
    crossPanel(a, h * 0.37, 0, w * 0.94, w * 0.95, bush, col);
  }
  crossPanel(0, h * 0.52, 0, w, w, bush, col);
  flat(0, 0.317, 0, w * 0.8, w * 0.81, shadow);
}
function prop(type, x, z) {
  origin(x, 0, z);
  if (type == 'lamp') {
    box(0, 0, 0, 0.105, 5.7, 0.105, 0x524e42);
    box(0, 5.7, -0.59, 0.12, 0.11, 1.3, 0x554c40);
    box(0, 5.53, -1.23, 0.37, 0.19, 0.68, 0xffb157, 256);
    box(0, 0, 0, 0.23, 0.8, 0.23, 0x33312b);
  } else if (type == 'pole') {
    box(0, 0, 0, 0.21, 8, 0.21, 0xbeb3a3, bark);
    box(0, 7.5, 0, 1.5, 0.1, 0.14, 0x373534);
    for (let a of [-0.6, 0.6])
      for (let j = 0; j < 4; j++) {
        let y = 7.6 - sin((j * pi) / 4),
          v = 7.6 - sin(((j + 1) * pi) / 4);
        quad(
          [a, y, j * 8],
          [a, v, j * 8 + 8],
          [a, v + 0.043, j * 8 + 8],
          [a, y + 0.043, j * 8],
          0,
          0x1c1917,
        );
      }
  } else {
    box(0, 0, 0, 1.1, 2.58, 1.1, 0xad170f);
    box(0, 2.57, 0, 1.2, 0.13, 1.2, 0x821710);
    box(0, 2.69, 0, 0.99, 0.09, 0.99, 0x721609);
    box(0, 0.24, 0, 1.12, 1.86, 1.12, 0x343737);
    for (let i = -1; i <= 1; i++) box(i * 0.48, 0.2, 0, 0.07, 1.94, 1.15, 0xc11c12);
    for (let i = -1; i <= 1; i++) box(0, 0.2, i * 0.48, 1.15, 1.94, 0.07, 0xc11c12);
    for (let j = 0; j < 8; j++) box(0, 0.2 + j * 0.26, 0, 1.14, 0.034, 1.14, 0xc11c12);
    for (let j of [-1, 1]) panel(0, 2.17, j * 0.561, j * 0.95, 0.29, phone + 256);
  }
}
// Painted signs along the B road. Their faces point back up the main approach.
const fingerposts = [
  [5.35, 342, pi, 'B417', 'Greenacre ↑', 'Waterworks ↑'],
  [5.45, 578, pi, 'DAIRY', 'Greenacre →', 'Airfield ↑'],
  [5.35, 1212, pi, 'B417', 'RAF Barrow ←', 'Woodbine ←'],
  [112, 1274.62, -pi / 2, 'B417', 'Barrow ↑', 'Woodbine ↑'],
  [1216, 1274.62, -pi / 2, 'BARROW', 'Airfield →', 'Woodbine ↑'],
  [1498, 1274.62, -pi / 2, 'SLOW', 'Woodbine ↑', 'No through road'],
];
for (let [x, z, a, h, l, r] of fingerposts) {
  let t = tile(
    '#174036',
    () => {
      C.strokeStyle = '#f4e6c6';
      C.lineWidth = 3;
      C.strokeRect(3, 3, 122, 122);
      for (let [text, y, c] of [
        [h, 38, '#ffc75a'],
        [l, 76, '#fffae4'],
        [r, 112, '#fffae4'],
      ]) {
        C.font = 'bold 33px Arial';
        C.textAlign = 'center';
        C.fillStyle = c;
        C.fillText(text, 64, y, 114);
      }
      grime(90);
    },
    9,
  );
  bin(x, z, 'sign', { a, t });
}
// Verge reflectors, field rails and scrub along the county lanes.
for (let lane = -1280; lane <= 1280; lane += 640)
  for (let m = -1680; m < 1700; m += 16)
    for (let horiz of [false, true]) {
      if (abs(m - 640 * round(m / 640)) < 53) continue;
      for (let side of [-1, 1]) {
        let place = (n) => (horiz ? [m, lane + n * side] : [lane + n * side, m]);
        let [x, z] = place(5.26);
        if (town(x, z) || hypot(x - 1570, z - 1293) < 38) continue;
        if (m % 32 == 0) bin(x, z, 'stud', { a: horiz ? pi * 0.5 : 0 });
        if (sin(m * 0.009 + side + lane * 0.005) < -0.15 && !forest(x, z)) {
          let [u, v] = place(7.7);
          bin(u, v, 'rail', { horiz });
        }
      }
    }
function verge(type, x, z, b) {
  let y = height(x, z);
  if (type == 'rail') {
    origin(x, y, z, b.horiz ? pi * 0.5 : 0);
    let sy = (n) => height(x + (b.horiz ? n : 0), z + (b.horiz ? 0 : n)) - y;
    for (let k = -8; k < 8; k += 4) {
      let h = sy(k);
      box(0, h - 0.21, k, 0.135, 1.24, 0.136, 0x8e7461, wood);
      for (let top of [0.43, 0.85]) {
        let a = top + h,
          c = top + sy(k + 4);
        quad([0, a, k], [0, c, k + 4], [0, c + 0.106, k + 4], [0, a + 0.106, k], wood, 0x917a66);
      }
      crossPanel(0.25, h - 0.13, k, 1.31, 0.81, tuft, 0xd0a95f);
    }
  } else if (type == 'stud') {
    origin(x, y, z, b.a);
    box(0, -0.08, 0, 0.115, 0.91, 0.13, 0xe8e1cf);
    box(0, 0.57, 0, 0.136, 0.23, 0.14, 0x171614);
    for (let s of [-1, 1]) panel(0, 0.634, s * 0.075, 0.098, 0.109, 256, s > 0 ? 0xf04c20 : 0xf6e8c8);
  } else {
    origin(x, y, z, b.a);
    for (let s of [-1, 1]) box(s * 0.98, -0.38, 0, 0.1, 3.17, 0.11, 0x988d79);
    box(0, 1.22, 0, 3.48, 1.78, 0.13, 0x68675d);
    panel(0, 1.235, 0.073, 3.46, 1.75, b.t + 256);
  }
}
// Dead air between short, subtitled emergency transmissions.
function broadcasts() {
  if (P.chapter || track != -2 || toastTime > 0 || roomAt()) return;
  let d = dist(home, P);
  let msg = d < 280 ? 3 : d < 935 ? 2 : d < 1760 ? 1 : d < 1940 ? 0 : -1;
  if (msg < 0 || msg <= (P.heard ?? -1)) return;
  P.heard = msg;
  let line = [
    '93.6 FM   /   “Blackthorn High Street is closed. Stay indoors.”',
    '93.6 FM   /   “If they know your voice, stop calling out.”',
    '93.6 FM   /   “Barrow has fallen. There’s nobody at the gates.”',
    '93.6 FM   /   “Dad? It’s Tom. I can see your lights.”',
  ][msg];
  if (!ride && msg == 3) line = '93.6 FM   /   “Dad? It’s Tom. Mum says to hurry.”';
  noise(0.52, 0.14, 2690);
  tone(872, 0.12, 0.062);
  tone(682, 0.17, 0.05, 0.13);
  notify(line, 5.3);
}

function makeChunk(o) {
  let { x, z } = o;
  origin();
  let step = town(x + 32, z + 32) ? 32 : 4;
  for (let i = x; i < x + 64; i += step)
    for (let j = z; j < z + 64; j += step) {
      let a = (u, v) => [u, height(u, v), v];
      quad(a(i, j), a(i + step, j), a(i + step, j + step), a(i, j + step), -1);
    }
  for (let [type, b, u, v] of o.items) {
    if (type == 'g') continue;
    if (type == 'b') {
      house(b);
      facade(b);
    } else if (type == 't') vegetation(u, v);
    else if (['lamp', 'pole', 'tel'].includes(type)) prop(type, u, v);
    else if (type == 'sign' || type == 'rail' || type == 'stud') verge(type, u, v, b);
    else dress(type, u, v, b);
  }
  seed = (x * 3721 + z * 1327) >>> 0;
  for (let i = 0; i < 94; i++) {
    let u = x + rnd() * 64,
      v = z + rnd() * 64;
    if (town(u, v)) {
      if (i > 11) break;
      origin(u, 0.045, v, rnd() * 6);
      flat(0, 0, 0, 0.26, 0.37, rough, 0xada896);
    } else if (
      hypot(u - 1570, v - 1293) > 14 &&
      min(abs(u - round(u / 640) * 640), abs(v - round(v / 640) * 640)) > 4.6
    ) {
      origin(u, height(u, v) - 0.1, v, rnd() * pi);
      crossPanel(0, 0, 0, 1.4, 0.35 + rnd() * 0.76, tuft, 0xf3e1bf);
    }
  }
  o.m = mesh();
  scene.add(o.m);
}
const active = new Set();
function stream(x, z, r) {
  for (let o of active) {
    let d = hypot(o.x + 32 - x, o.z + 32 - z);
    if (d > r + 114) {
      scene.remove(o.m);
      o.m.geometry.dispose();
      o.m = null;
      active.delete(o);
    } else o.m.visible = d < r + 46;
  }
  for (let i = floor(x / 64) - 4; i <= floor(x / 64) + 4; i++)
    for (let j = floor(z / 64) - 4; j <= floor(z / 64) + 4; j++) {
      let o = chunks.get(i + j * 200);
      if (o && !o.m && hypot(o.x + 32 - x, o.z + 32 - z) < r + 46) {
        makeChunk(o);
        active.add(o);
      }
    }
}
bin(5.3, -4, 'tel', {});
wall(5.3, -4, 1.12, 1.12);
function carModel(c) {
  origin();
  flat(0, 0.045, 0, 2.95, 5.7, shadow);
  box(0, 0.31, 0, 1.87, 0.55, 4.12, c, rough);
  box(0, 0.84, 0.08, 1.86, 0.14, 3.94, c);
  box(0, 0.22, 0, 1.55, 0.17, 3.8, 0x262324);
  box(0, 1.52, -0.24, 1.63, 0.1, 1.97, c);
  for (let j of [-1, 1]) {
    let f = j * 2.085;
    box(0, 0.32, f, 1.96, 0.185, 0.15, 0x28272a);
    panel(0, 0.55, f, j * 1.3, 0.26, rough, 0x29292d);
    panel(0, 0.56, f + j * 0.017, j * 0.71, 0.18, number);
    for (let a of [-1, 1]) {
      box(a * 0.677, 0.57, f, 0.42, 0.24, 0.07, j > 0 ? 0xe9dabb : 0xe22c17, 256);
      box(a * 0.85, 0.57, f, 0.086, 0.22, 0.08, 0xe88218, 256);
      tube([a * 0.79, 0.363, j * 1.32], [a * 1.0, 0.363, j * 1.32], 0.36, 0.36, 0x19181c, rough, 10);
      tube([a, 0.363, j * 1.32], [a * 1.025, 0.363, j * 1.32], 0.21, 0.21, 0x99948c, rough, 8);
      tube(
        [a * 0.915, 0.97, j * 1.44 - 0.22],
        [a * 0.797, 1.55, j * 0.965 - 0.24],
        0.056,
        0.05,
        c,
        0,
        4,
      );
    }
    quad(
      [-0.92, 0.965, j * 1.45 - 0.22],
      [0.92, 0.965, j * 1.45 - 0.22],
      [0.8, 1.54, j * 0.98 - 0.24],
      [-0.8, 1.54, j * 0.98 - 0.24],
      rough,
      0x30343a,
    );
    quad(
      [j * 0.91, 0.97, -1.67],
      [j * 0.91, 0.97, 1.23],
      [j * 0.8, 1.54, 0.74],
      [j * 0.8, 1.54, -1.22],
      rough,
      0x292e34,
    );
    box(j * 0.936, 0.55, 0, 0.04, 0.07, 3.9, 0x251e21);
    box(j * 0.934, 0.83, -0.27, 0.05, 0.058, 0.21, 0xd0c5b5);
    tube([j * 0.91, 0.97, -0.38], [j * 0.81, 1.57, -0.4], 0.049, 0.049, 0x15161a, 0, 4);
    box(j * 1.017, 1, 1, 0.19, 0.14, 0.2, 0x262429);
  }
  // Tailgate, heated glass, wiper, sills and exhaust
  box(0, 0.86, -2.017, 1.87, 0.055, 0.13, 0x322927);
  box(0, 0.755, -2.082, 0.31, 0.06, 0.06, 0xb0a08d);
  box(0, 0.49, -2.125, 1.85, 0.04, 0.041, 0x7e7969);
  box(0, 1.537, -1.252, 1.69, 0.048, 0.13, 0x282831);
  tube([-0.56, 0.23, -1.85], [-0.56, 0.23, -2.19], 0.055, 0.058, 0x514740, rough, 7);
  for (let i = 0; i < 7; i++) {
    let y = 1.045 + i * 0.066,
      z = -1.695 + (y - 0.965) * 0.775;
    quad(
      [-0.72, y, z],
      [0.72, y, z],
      [0.72, y + 0.008, z + 0.006],
      [-0.72, y + 0.008, z + 0.006],
      0,
      0x755d48,
    );
  }
  tube([0.1, 1.02, -1.68], [-0.62, 1.21, -1.52], 0.023, 0.017, 0x111113, 0, 4);
  for (let s of [-1, 1]) {
    box(0.915 * s, 0.31, 0, 0.06, 0.093, 3.8, 0x282628);
    tube([0.82 * s, 1.56, -1.15], [0.82 * s, 1.56, 0.68], 0.027, 0.025, 0x312b2b, 0, 5);
    box(0.72 * s, 0.629, -2.128, 0.34, 0.039, 0.011, 0x4c1511);
  }

  flat(0.37, 0.987, 1.54, 0.72, 0.64, blood, GORE.dry.old);
  return mesh();
}
let carMeshes = new Map();
function drawCar(o) {
  if (!carMeshes.has(o.c)) carMeshes.set(o.c, carModel(o.c));
  if (!o.m) {
    o.m = carMeshes.get(o.c).clone();
    scene.add(o.m);
  }
  if (ride === o && !o.brakes) {
    origin();
    for (let side of [-1, 1]) {
      box(side * 0.67, 0.673, -2.139, 0.3, 0.112, 0.02, 0xff5031, 256);
      box(side * 0.67, 0.567, -2.139, 0.3, 0.064, 0.02, 0xff2111, 256);
    }
    o.brakes = mesh();
    o.m.add(o.brakes);
  }
  if (o.brakes) o.brakes.visible = ride === o && !!o.brake;

  o.m.position.set(o.x, height(o.x, o.z) + 0.02, o.z);
  o.m.rotation.set(
    (height(o.x - sin(o.a) * 2, o.z - cos(o.a) * 2) - height(o.x + sin(o.a) * 2, o.z + cos(o.a) * 2)) *
      0.25,
    o.a,
    o.roll || 0,
    'YXZ',
  );
}
let limbs = [],
  zombies = [],
  bits = [],
  stains = [],
  screenBlood = [],
  kills = 0;
const jackets = [
    0x62636d, 0x53637c, 0x8b6750, 0xc8bc9d, 0x705342, 0x557065, 0x994f48, 0x524758, 0xb59e7e,
  ],
  skin = 0xb99f86;
function newDead(x, z, hero = false) {
  let q = {
    x,
    z,
    a: rand() * 6,
    hp: 3,
    phase: rand() * 6,
    pace: 0.49 + rand() * 0.55,
    stun: 0,
    angry: 0,
    body: hero ? 0x927b62 : jackets[floor(rand() * jackets.length)],
    trouser: rand() < 0.5 ? 0x393743 : 0x524a44,
    hair: floor(rand() * 5),
    kind: floor(rand() * 8),
    lag: rand() < 0.5 ? -1 : 1,
    stride: 0.176 + rand() * 0.075,
    scale: 0.935 + 0.122 * rand(),
    tilt: (rand() - 0.5) * 0.2,
    decay: 0,
    hero,
  };
  zombies.push(q);
  return q;
}
// Each loft section is [centre x,y,z, half-width, half-depth, optional roll, yaw].
// Map the garment continuously across its front, keeping the seam at the sides.
function strip(a, b, c, d, t, tint, u, v, s, h, light) {
  let color = rgb(tint);
  vertex(a, u, v, t, color, light);
  vertex(b, s, v, t, color, light);
  vertex(c, s, h, t, color, light);
  vertex(a, u, v, t, color, light);
  vertex(c, s, h, t, color, light);
  vertex(d, u, h, t, color, light);
}
function loft(rows, color, material, n = 8, front = material, topColor = color) {
  let old;
  for (let j = 0; j < rows.length; j++) {
    let [x, y, z, w, d, tilt = 0, yaw = 0] = rows[j],
      ring = [],
      cy = cos(yaw),
      sy = sin(yaw);
    for (let i = 0; i <= n; i++) {
      let a = pi * ((2 * i) / n - 0.5),
        u = w * sin(a),
        f = d * cos(a);
      ring.push([x + u * cy + f * sy, y + u * tilt, z + f * cy - u * sy]);
      if (!old || !i) continue;
      let faceSide = i <= n / 2,
        tx = faceSide ? front : material;
      let light = 0.76 + 0.23 * cos(a - 0.68) + 0.08 * sin(a);
      strip(
        old[i - 1],
        old[i],
        ring[i],
        ring[i - 1],
        tx,
        faceSide && front != material ? 0xffffff : color,
        0.012 + (0.976 * ((i - 1) % (n / 2))) / (n / 2),
        0.012 + (0.976 * (j - 1)) / (rows.length - 1),
        0.012 + (0.976 * (((i - 1) % (n / 2)) + 1)) / (n / 2),
        0.012 + (0.976 * j) / (rows.length - 1),
        light,
      );
    }
    if (j == 0 || j == rows.length - 1) {
      for (let i = 1; i < n - 1; i++) {
        let c = rgb(j ? topColor : color);
        vertex(ring[0], 0.07, 0.15, material, c, 0.75);
        vertex(ring[i], 0.5, 0.92, material, c, 0.8);
        vertex(ring[i + 1], 0.92, 0.18, material, c, 0.86);
      }
    }
    old = ring;
  }
}
// The nasal bridge, sockets, cheek bones and jaw share the same painted skin.
function skull(x, y, z, roll, nod, turn, style, kind, detail) {
  let cs = cos(turn),
    sn = sin(turn),
    cn = cos(nod),
    si = sin(nod),
    cr = cos(roll),
    sr = sin(roll);
  const pt = (u, v, w) => {
    let X = u * cr - v * sr,
      Y = v * cr + u * sr,
      Z = w * cn + Y * si;
    return [x + cs * X + sn * Z, y + Y * cn - w * si, z + cs * Z - sn * X];
  };
  let tone = [0xc0b5a3, 0xd8c9b2, 0xbaa994, 0xa99780, 0xa3927e, 0xcbb59e, 0x8d7865, 0xc5b8a0][kind];
  let hair = [0x594032, 0x45372f, 0x372c25, 0x94877c, 0x503a28][style];
  let widths = [1.02, 0.94, 0.97, 1.04, 0.99, 0.95, 1.01, 0.93],
    fw = widths[kind];
  let rows = detail
    ? [
        // pixel y, width, middle depth, edge depth, nose relief
        [128, 0.032, 0.084, 0.048, 0],
        [117, 0.052, 0.098, 0.037, 0],
        [100, 0.065, 0.096, 0.018, 0.002],
        [88, 0.067, 0.093, 0.011, 0.004],
        [78, 0.073, 0.089, 0.003, 0.017],
        [73, 0.076, 0.094, 0.001, 0.025],
        [66, 0.078, 0.093, 0.001, 0.013],
        [58, 0.077, 0.082, 0.003, 0.016],
        [49, 0.079, 0.098, 0.002, 0.005],
        [35, 0.081, 0.094, -0.004, 0],
        [20, 0.076, 0.085, -0.005, 0],
        [9, 0.057, 0.061, -0.003, 0],
        [1, 0.029, 0.028, 0, 0],
      ]
    : [
        [127, 0.036, 0.087, 0.046, 0],
        [80, 0.074, 0.093, 0.003, 0.012],
        [46, 0.079, 0.098, 0, 0],
        [19, 0.075, 0.08, 0, 0],
        [1, 0.029, 0.028, 0, 0],
      ];
  let last,
    prev,
    sides = detail
      ? [-1, -0.83, -0.59, -0.34, -0.15, 0, 0.15, 0.34, 0.59, 0.83, 1]
      : [-1, -0.6, 0, 0.6, 1];
  for (let [py, width, depth, edge, nose] of rows) {
    let v = (64 - py) * 0.00192,
      row = [];
    for (let i = 0; i < sides.length; i++) {
      let u = sides[i],
        k = abs(u),
        w = mix(depth, edge, k ** 3.38) + nose * max(0, 1 - 5 * k);
      let p = pt(u * width * fw, v, w);
      row.push(p);
      if (last && i) {
        let a = sides[i - 1];
        strip(
          last[i - 1],
          last[i],
          p,
          row[i - 1],
          humanFaces[kind],
          0xffffff,
          0.5 + a * 0.49,
          1 - prev / 130,
          0.5 + u * 0.49,
          1 - py / 130,
          1.07 - 0.34 * k * k + 0.08 * u,
        );
      }
    }
    if (last)
      for (let j of [-1, 1]) {
        let ix = j < 0 ? 0 : row.length - 1;
        quad(
          last[ix],
          row[ix],
          pt(j * width * 0.85, v, -0.043),
          pt(j * width * 0.85, (64 - prev) * 0.00192, -0.043),
          flesh,
          tone,
        );
      }
    last = row;
    prev = py;
  }
  let a = pt(0, -0.074, -0.021),
    b = pt(0, 0.045, -0.016),
    c = pt(0, 0.106, -0.012);
  tube(a, b, 0.061, 0.084, tone, flesh, 8);
  tube(b, c, 0.084, 0.057, tone, flesh, 8);
  if (detail)
    for (let j of [-1, 1]) {
      tube(pt(0.077 * j, -0.017, 0), pt(j * 0.081, 0.022, 0.006), 0.012, 0.015, tone, flesh, 5);
    }
  if (!style) return;
  let edge = style == 3 ? 0.53 : style == 2 ? 0.1 : 0.31,
    fringe = style == 3 ? 0.02 : 0.057;
  let old;
  for (let i = 0; i <= 10; i++) {
    let a = (pi * 2 * i) / 10,
      u = sin(a),
      w = cos(a);
    let bottom = -0.041 + max(0, w) * (0.089 + edge * 0.048) - max(0, -w) * 0.03;
    let p = [
      pt(0.095 * u, bottom + sin(i * 51) * 0.007, 0.113 * w - 0.002),
      pt(0.092 * u, 0.082 + 0.005 * sin(i * 2.7), 0.115 * w - 0.009),
      pt(0.058 * u, 0.122, 0.073 * w - 0.011),
      pt(0.004 * u, 0.134, 0.006 * w - 0.014),
    ];
    if (old) {
      for (let k = 0; k < 3; k++)
        quad(old[k], p[k], p[k + 1], old[k + 1], hairMat, hair, 1, 1, 0.63 + k * 0.21);
      if ((style == 2 || style == 4) && w < 0.69) {
        let L = style == 2 ? 0.193 : 0.092;
        quad(
          old[0],
          p[0],
          pt(0.095 * u, -L + 0.017 * sin(i * 4), 0.096 * w - 0.04),
          pt(0.094 * sin(a - 0.628), -L + 0.025 * cos(i), 0.097 * cos(a - 0.628) - 0.04),
          hairMat,
          hair,
        );
      }
    }
    old = p;
  }
  if (detail && style != 3)
    for (let i = 0; i < 3; i++) {
      let u = i * 0.022 - 0.051;
      quad(
        pt(u, 0.079, 0.099),
        pt(u + 0.024, 0.081, 0.103),
        pt(u + 0.029, fringe - 0.022 - 0.018 * abs(sin(i * 5)), 0.102),
        pt(u + 0.014, fringe - 0.021, 0.102),
        hairMat,
        hair,
      );
    }
}

function undead(q, far = false) {
  let { x, z, a, phase: f, scale: r, decay } = q,
    type = q.kind ?? 0,
    dead = q.hp <= 0,
    d = dist(P, q);
  let close = !far && (q === hero || d < 8),
    n = far ? 4 : 8,
    t = q === hero ? menuTime : clock;
  // 0.7: the dead crumple (src/collapse.js); fall is how far over the body is, 0 to 1.
  let down = dead ? collapse(decay) : null,
    fall = dead ? down.tip / COLLAPSE.flat : 0,
    limp = dead ? down.limp : 0,
    side = q.fallSide ?? 1,
    lag = q.lag ?? 1;
  let c = [0x858373, 0x898579, 0x575e65, 0x876951, 0x566466, 0x917568, 0x5f5144, 0x909388][type],
    tr = q.trouser;
  let h = height(x, z) + elev(q);
  origin(
    x,
    h + 0.041 + (q.crossing && q.lane ? 0.58 * sin(min(1, q.crossing / 1.38) * pi) : 0),
    z,
    a + (q.fallTwist || 0) * fall,
  );
  flat(0, -0.004, -fall * 0.45 * side, 0.91 + fall * 0.31, 0.96 + fall * 1.52, shadow);
  // The pool spreads from under the chest once the body is down.
  let pool = dead ? spread(decay - COLLAPSE.land * 0.7, GORE.pool.grow) : 0;
  if (pool > 0) flat(0, 0.025, -0.62 * side, GORE.pool.w * pool, GORE.pool.d * pool, blood, bloodTint(decay));
  bodyScale = r;
  fallAngle = down ? down.tip * side : 0;
  fallSin = sin(fallAngle);
  fallCos = cos(fallAngle);
  // Lift the body by its depth on the side it lands on: back (0.10 m) or chest and lean (0.24 m).
  bodyFloor = abs(fallSin) * (fallSin > 0 ? 0.103 : 0.24);
  let swing = sin(f),
    stride = q.stride ?? 0.21,
    stepWeight = cos(f);
  let shock = q.stun > 0 && !dead ? sin(cl(q.stun / 0.49) * pi) : 0;
  let bite = (q.bite || 0) > 0 && !dead ? sin((pi * q.bite) / 0.66) : 0;
  let pulse = sin(t * 1.28 + type),
    slump = 0.035 * (1 + sin(f + 0.9)) * lag;
  let hip = 0.884 - 0.024 * abs(stepWeight) - slump * 0.38 - 0.09 * shock - (down ? down.sink : 0);
  let shift = -0.031 * stepWeight + q.tilt * 0.23,
    lean = 0.086 + 0.128 * bite + slump * 1.31 + 0.012 * pulse - 0.185 * shock;
  let lurch = (q.react || 0) * shock + q.tilt * 0.47 + 0.048 * swing + 0.02 * pulse;
  let upper = hip + 0.524 - slump * 0.53,
    mid = shift + lurch,
    roll = -0.094 * swing + q.tilt * 1.23 + 0.07 * lag;
  let twist = 0.135 * swing,
    bulk = [1, 0.87, 1.09, 0.98, 1.12, 0.86, 1.04, 0.92][type];
  let skinTone = [0xe2ccb7, 0xddceb9, 0xd2bca2, 0xb7a18d, 0xb5a68b, 0xe3ccb2, 0x9d816a, 0xe2d7c7][type];
  for (let j of [-1, 1]) {
    let phase = (((f / (pi * 2) + (j < 0 ? 0.5 : 0)) % 1) + 1) % 1;
    let u = cl((phase - 0.59) / 0.41),
      lift = sin(u * pi) * (lag == j ? 0.039 : 0.092);
    let motion = phase < 0.59 ? 1 - (2 * phase) / 0.59 : -cos(pi * u);
    let ax = (0.096 + 0.013 * motion) * j + fall * (j * 0.13 - 0.038),
      az = stride * motion * (j == lag ? 0.8 : 1) - 0.055;
    let ankle = 0.073 + lift,
      dx = shift - ax + j * 0.092,
      reach = hip - ankle;
    let bend = sqrt(max(0.002, 0.417 ** 2 - 0.25 * (dx * dx + reach * reach + az * az)));
    let kx = ax + 0.52 * dx,
      kz = az * 0.5 + min(0.166, bend),
      ky = ankle + reach * 0.5 + az * bend;
    let hx = shift + j * 0.082;
    let leg = [
      [ax, ankle, az, 0.063, 0.07],
      [kx, ky, kz, 0.073, 0.079],
      [hx, hip + 0.025, 0, 0.086, 0.098],
    ];
    if (!far) {
      leg.splice(1, 0, [
        mix(ax, kx, 0.58),
        mix(ankle, ky, 0.58),
        mix(az, kz, 0.58) - 0.018,
        0.079,
        0.088,
      ]);
      leg.splice(3, 0, [mix(kx, hx, 0.61), mix(ky, hip, 0.61), kz * 0.39, 0.087, 0.104]);
    }
    loft(leg, tr, textile, n);
    loft(
      [
        [ax, 0.008 + lift, az + 0.065, 0.072, 0.152, 0, 0.12 * j],
        [ax, 0.054 + lift, az + 0.072, 0.071, 0.15, 0, 0.12 * j],
        [ax, ankle + 0.054, az, 0.058, 0.082],
      ],
      0x2a2522,
      rough,
      far ? 4 : 6,
    );
  }
  let rows = [
    [shift, hip - 0.054, 0.014, 0.211 * max(0.97, bulk), 0.156, 0, -twist],
    [shift, hip + 0.061, 0.011, 0.197 * max(0.94, bulk), 0.146, 0, -twist],
    [shift + lurch * 0.46, hip + 0.199, lean * 0.35, 0.169 * bulk, 0.125, roll * 0.5, 0],
    [mid, upper - 0.118, lean * 0.86, 0.205 * bulk, 0.139, roll, twist],
    [mid, upper - 0.018, lean, 0.199 * bulk, 0.106, roll, twist],
    [mid, upper + 0.039, lean, 0.077, 0.088, roll, twist],
  ];
  if (far) rows.splice(1, 2);
  loft(rows, c, textile, n, fronts[type]);
  let nx = mid + 0.014 * swing,
    ny = upper + 0.141 - 0.012 * pulse,
    nz = lean + 0.093 + slump + 0.079 * bite;
  tube(
    [mid, upper - 0.023, lean],
    [nx, ny - 0.044, nz - 0.017],
    0.079,
    0.057,
    skinTone,
    flesh,
    far ? 4 : 6,
  );
  if (!far) {
    for (let j of [-1, 1]) {
      let u = mid + j * 0.102;
      quad(
        [mid, upper - 0.078, lean + 0.131],
        [u, upper - 0.112 + roll * j * 0.1, lean + 0.111 - j * twist * 0.1],
        [u, upper + 0.016 + roll * j * 0.1, lean + 0.069],
        [mid + j * 0.048, upper + 0.036, lean + 0.087],
        textile,
        type == 2 ? 0x858580 : c,
      );
    }
    if (type == 2 || type == 7)
      quad(
        [mid - 0.032, upper - 0.29, lean + 0.136],
        [mid + 0.033, upper - 0.291, lean + 0.136],
        [mid + 0.027, upper - 0.037, lean + 0.144],
        [mid - 0.029, upper - 0.037, lean + 0.144],
        rough,
        type == 2 ? 0x451b19 : 0x333743,
      );
  }
  let reachHands = q === hero ? 0.82 : dead ? 0 : cl((3.8 - d) / 2.45) * (q.angry > 0 ? 1 : 0);
  for (let j of [-1, 1]) {
    let sx = mid + j * 0.186 * bulk,
      sy = upper - 0.055 + roll * j * 0.18,
      sz = lean - twist * j * 0.18;
    if (q.arm == j) {
      tube([sx, sy, sz], [sx + j * 0.027, sy - 0.125, sz + 0.043], 0.08, 0.046, 0x96160f, wound, 5);
      continue;
    }
    let lift = cl(
      0.25 +
        0.15 * lag * j +
        0.17 * j * swing +
        reachHands * (j == lag ? 1.08 : 0.74) +
        0.1 * pulse +
        0.32 * shock +
        0.22 * bite,
      -0.16,
      1.54,
    );
    // Dead arms go slack: thrown up by the fall, then lying loose at the sides.
    if (dead) lift = mix(lift, 0.06 + 1.1 * sin(fall * pi) + j * 0.05, limp);
    let flex = mix(lift + 0.38 + 0.16 * cos(f + 0.7) + j * 0.09, lift + 0.22, limp);
    let ex = sx + j * (0.063 + fall * 0.13),
      ey = sy - 0.296 * cos(lift),
      ez = sz + 0.296 * sin(lift);
    let wx = ex + j * (0.008 + 0.043 * swing + fall * 0.12),
      wy = ey - 0.261 * cos(flex),
      wz = ez + 0.261 * sin(flex);
    let bare = type % 3 == 0 || type == 5,
      pc = bare ? skinTone : c;
    tube([sx, sy + 0.014, sz], [ex, ey, ez], 0.087 * bulk, 0.061, c, textile, far ? 4 : 7);
    if (!far) tube([sx, sy - 0.044, sz], [sx - j * 0.034, sy + 0.043, sz], 0.081, 0.048, c, textile, 7);
    tube(
      [ex, ey, ez],
      [wx, wy, wz],
      0.063,
      bare ? 0.034 : 0.046,
      pc,
      bare ? flesh : textile,
      far ? 4 : 6,
    );
    let down = cos(flex - 0.44),
      out = sin(flex - 0.44);
    let hand = [wx - j * 0.014, wy - down * 0.093, wz + out * 0.093];
    tube([wx, wy, wz], hand, 0.036, 0.044, skinTone, flesh, far ? 4 : 6);
    if (close) {
      for (let k = -1.5; k <= 1.5; k++) {
        let u = hand[0] + k * 0.022,
          v = hand[1],
          w = hand[2],
          len = 0.084 - 0.013 * abs(k);
        tube(
          [u, v, w],
          [u + k * 0.006, v - cos(flex - 0.72) * len, w + sin(flex - 0.72) * len],
          0.013,
          0.008,
          skinTone,
          flesh,
          3,
        );
      }
      tube(
        [wx, wy, wz],
        [wx - j * 0.061, wy - down * 0.077, wz + out * 0.076],
        0.019,
        0.011,
        skinTone,
        flesh,
        4,
      );
    }
  }
  if (!q.head) {
    if (far)
      loft(
        [
          [nx, ny - 0.116, nz + 0.025, 0.051, 0.065],
          [nx, ny + 0.022, nz, 0.092, 0.099],
          [nx, ny + 0.121, nz - 0.018, 0.061, 0.059],
        ],
        skinTone,
        flesh,
        6,
        humanFaces[type],
        0x463328,
      );
    else
      skull(
        nx,
        ny,
        nz,
        q.tilt * 1.72 + 0.083 * cos(f * 0.88) + 0.11 * lag + fall * 0.72,
        0.16 + slump * 1.8 + 0.046 * pulse - 0.49 * shock,
        0.13 * sin(f * 0.67) + 0.064 * pulse,
        q.hair,
        type,
        close,
      );
  } else tube([nx, ny - 0.13, nz - 0.024], [nx, ny - 0.042, nz], 0.061, 0.046, 0x8b1c15, wound, 5);
  bodyScale = 1;
  fallSin = 0;
  fallCos = 1;
  bodyFloor = 0;
  if (dead && fall > 0.63) {
    for (let i = 0; i < 5; i++)
      tube(
        [0.13 + i * 0.041, 0.15, (-0.75 + sin(i) * 0.1) * side],
        [0.19 + i * 0.044, 0.13, (-0.79 + sin(i + 1) * 0.16) * side],
        0.033,
        0.028,
        i % 2 ? 0xa23730 : 0x851517,
        wound,
        5,
      );
  }
}

function chunkOff(q, head) {
  let a = q.a + pi + rand() - 0.5;
  limbs.push({
    x: q.x,
    z: q.z,
    y: height(q.x, q.z) + elev(q) + (head ? 1.64 : 1.22),
    r: a,
    head,
    style: q.hair,
    kind: q.kind,
    vx: sin(a) * 2.9,
    vz: cos(a) * 2.9,
    vy: 2.9 + rand() * 1.8,
    life: 25,
    bounce: 1,
  });
  limbs = limbs.slice(-48);
}
/**
 * Blood from a blow (GORE in src/gore.js): a spray of drops thrown along `away`
 * (the heading from the attacker through the victim) and a splatter on the
 * ground that spreads. `settled` lands the spray at once, for a body that was
 * already lying there.
 */
function splat(q, heavy = false, away = angle(P, q), settled = false) {
  let y = height(q.x, q.z) + elev(q),
    drops = spray(rand, { x: q.x, y, z: q.z }, away, heavy ? 'kill' : 'wound'),
    born = settled ? -1e9 : clock;
  for (let d of drops) d.lvl = q.lvl || 0;
  if (settled) {
    for (let i = 0; i < 80 && drops.length; i++) {
      let r = fly(drops, 0.05, dropFloor);
      drops = r.drops;
      for (let [x, z, d, fy] of r.spots) stains.push([x, z, d, rand() * 6, born, fy]);
    }
  } else bits = bits.concat(drops).slice(-GORE.maxDrops);
  if (!settled && dist(P, q) < 2.9)
    for (let j = 0; j < 16; j++)
      screenBlood.push([rand(), rand(), rand() ** 3 * 15 + 1, 1 + rand() * 2]);
  // The first splash lands a little beyond the body, along the blow.
  let reach = heavy ? 0.55 : 0.3;
  stains.push([q.x + sin(away) * reach, q.z + cos(away) * reach, heavy ? 0.62 : 0.34, rand() * 6, born, y]);
  stains = stains.slice(-GORE.maxStains);
}
/** Wet blood darkens as it dries (GORE.dry); a few fixed steps keep the colour cache small. */
function bloodTint(age) {
  let k = round(spread(age, GORE.dry.time) * 7) / 7;
  return mixColor(GORE.dry.fresh, GORE.dry.old, k);
}
function mixColor(a, b, k) {
  let c = 0;
  for (let s = 0; s < 24; s += 8) c |= round(mix((a >> s) & 255, (b >> s) & 255, k)) << s;
  return c;
}
/** Height of the floor a drop of blood is falling toward (the upper floor if it was spilt there). */
function dropFloor(x, z, d) {
  return height(x, z) + elev({ x, z, lvl: d.lvl });
}
function bubbles(dt) {
  for (let b of limbs) {
    b.life -= dt;
    if (b.bounce < 0) continue;
    b.x += dt * b.vx;
    b.z += dt * b.vz;
    b.y += dt * b.vy;
    b.vy -= 10 * dt;
    b.r += dt * 9;
    let y = height(b.x, b.z) + 0.173;
    if (b.y < y) {
      b.y = y;
      b.vy = 1.5;
      b.bounce--;
      stains.push([b.x, b.z, 0.6, rand() * 6, clock, y - 0.173]);
    }
  }
  limbs = limbs.filter((b) => b.life > 0);

  let r = fly(bits, dt, dropFloor);
  bits = r.drops;
  for (let [x, z, d, y] of r.spots) stains.push([x, z, d, rand() * 6, clock, y]);
  if (r.spots.length) stains = stains.slice(-GORE.maxStains);
  for (let q of screenBlood) q[3] -= dt;
  screenBlood = screenBlood.filter((q) => q[3] > 0);
}
const jobs = [
  [
    'Last orders',
    0,
    1,
    'carry',
    'Nell at the Hart has a prescription. The chemist still has the key to the dispensary.',
    'Take prescription',
    'Unlock dispensary',
  ],
  [
    'Night sister',
    1,
    5,
    'carry',
    'Dr Shah is stitching people up by torchlight. Bring the last dressings to the infirmary.',
    'Collect dressings',
    'Supply casualty',
  ],
  [
    'Silent ward',
    5,
    4,
    'rescue',
    'Porter Len is hiding in casualty. Get him to the post office before the windows give.',
    'Find Len',
    'Drop off Len',
  ],
  [
    'Bad reception',
    4,
    6,
    'hold',
    'The postmistress found a line to county radio. Patch it through and keep the transmitter on.',
    'Patch telephone',
    'Tune transmitter',
  ],
  [
    'Smoke signals',
    7,
    9,
    'rescue',
    'An usherette is trapped at the fire station. Her dad is waiting at the old pictures.',
    'Find Jean',
    'Reunite family',
  ],
  [
    'Closing time',
    9,
    0,
    'clear',
    'Follow the bloody footprints from the Ritz. The crowd outside the Black Hart is growing.',
    'Inspect film reel',
    'Clear pub approach',
  ],
  [
    'Sanctuary',
    3,
    8,
    'carry',
    'The church freezer has failed. Take the vaccine case across town to the cold store.',
    'Pack vaccine',
    'Store vaccine',
  ],
  [
    'Black ice',
    8,
    10,
    'drive',
    'The bus depot needs a load of ice to preserve the medicines. Park a motor at the kerb.',
    'Load ice',
    'Unload ice',
  ],
  [
    'On the buses',
    10,
    11,
    'clear',
    'A bus has turned up empty. The school register says someone is still there.',
    'Check waybill',
    'Clear school grounds',
  ],
  [
    'The caretaker',
    11,
    3,
    'rescue',
    'Mr Pratt survived in the boiler room. Take him to the vicar at St Jude’s.',
    'Call Mr Pratt',
    'Escort to church',
  ],
  [
    'Blue lights',
    2,
    7,
    'hold',
    'The duty sergeant left emergency codes. Use the fire brigade switchboard to send them.',
    'Read logbook',
    'Send codes',
  ],
  [
    'The missing',
    7,
    2,
    'carry',
    'Match the brigade list of missing locals against the police ledger.',
    'Take list',
    'Check names',
  ],
  [
    'Sour milk',
    18,
    12,
    'drive',
    'Greenacre has food to spare. The family at Gables have been without for three days. Bring a car.',
    'Load food',
    'Unload food',
  ],
  [
    'The poacher',
    12,
    13,
    'clear',
    'A lad from the farm went into Witch Elm with a lamp. The lodge is surrounded.',
    'Take lantern',
    'Clear the lodge',
  ],
  [
    'Woodsmoke',
    13,
    20,
    'rescue',
    'The lad made it. His aunt runs the Old Crown. Take him over the western ridge.',
    'Find Martin',
    'Leave Martin',
  ],
  [
    'Gone to ground',
    20,
    21,
    'hold',
    'All the hounds started howling at once. The keeper wants his observation tape played back.',
    'Take cassette',
    'Play tape',
  ],
  [
    'The bell rope',
    19,
    18,
    'carry',
    'The last priest left his parish register at St Anne’s. The dairy is taking a census.',
    'Take register',
    'Hand in register',
  ],
  [
    'Bone orchard',
    21,
    24,
    'clear',
    'A trail of muddy prints runs north out of the kennels. Stop the dead reaching the mast.',
    'Look for tracks',
    'Secure Crow Crag',
  ],
  [
    'Off the air',
    6,
    14,
    'hold',
    'The signal from Beacon Hill keeps cutting out. Take a spare valve to the relay station.',
    'Take valve',
    'Restart relay',
  ],
  [
    'The lord’s share',
    15,
    16,
    'drive',
    'Morley Hall has been hoarding grain. Bring a car and get a load to Raven Mill.',
    'Load grain',
    'Deliver grain',
  ],
  [
    'Ashes to ashes',
    25,
    15,
    'rescue',
    'A woman on the forest radio says she knows what happened at the hall. Bring her home.',
    'Find Rita',
    'Escort Rita',
  ],
  [
    'Tap water',
    22,
    17,
    'carry',
    'The water board suspects a leak. Deliver a sample to the retired chemist at Park View.',
    'Bottle sample',
    'Test sample',
  ],
  [
    'A dirty business',
    17,
    22,
    'clear',
    'The sample is foul. Take the report back and clear the pumping station.',
    'Read results',
    'Clear waterworks',
  ],
  [
    'Last flight',
    16,
    23,
    'hold',
    'A pilot heard a distress call on the county band. Send the runway code from RAF Barrow.',
    'Get runway code',
    'Signal pilot',
  ],
  [
    'This is Blackthorn',
    23,
    6,
    'hold',
    'No rescue is coming. Send the warning to every village still listening.',
    'Take recording',
    'Broadcast warning',
  ],
];
const channels = ['HIGH STREET', 'CIVIL DEFENCE', 'THE WEST ROAD', 'THE LONG WAVE', 'FINAL BROADCAST'];
let P,
  clock = 0,
  mode = 'title',
  resumeData = null,
  ride = null,
  viewYaw = pi,
  pitch = 0,
  swing = 0,
  hurt = 0,
  shake = 0,
  recoil = 0,
  step = 0,
  walking = false,
  moving = false,
  attackHeld = false,
  toast = '',
  toastTime = 0,
  interaction = null,
  track = 0,
  weather = 0,
  wet = 0,
  lightning = 0,
  weatherTime = 110,
  autoTime = 0,
  groan = 3,
  drift = 0,
  keys = {},
  touch = {},
  mouse = [0, 0],
  buttons = [],
  page = 0,
  mapZoom = 0,
  menuTime = 0,
  hasTouch = matchMedia('(pointer:coarse)').matches,
  drag = false,
  mute = false,
  // Index into PICTURE (src/post.js); remembered between sessions.
  quality = savedPicture(),
  ambient = 0;
/** The picture mode chosen last session, or Enhanced. */
function savedPicture() {
  try {
    return cl(parseInt(localStorage.getItem('deadshire.picture') ?? '0', 10) || 0, 0, PICTURE.length - 1);
  } catch (e) {
    return 0;
  }
}
const slot = 'deadshire.1993.v1',
  weathers = ['Overcast', 'Rain', 'Low cloud', 'Thunder', 'Clear'];
try {
  resumeData = JSON.parse(localStorage.getItem(slot));
} catch {}
const cast = [
  [
    0,
    'Nell',
    'publican',
    'My brother was at the turn by the waterworks. Go south out of town, then east past the airfield.',
    4,
    1,
    0,
  ],
  [1, 'Dev', 'chemist', 'Take these dressings. The ambulance never came.', 1, 0, 2],
  [3, 'Iris', 'verger', 'I saw your wife this morning. She was buying batteries. Clever girl.', 3, 2, 0],
  [
    7,
    'Mal',
    'fireman',
    'We pulled the staging down. You’ll get a good few boards out of that.',
    7,
    0,
    0,
  ],
  [9, 'Ruth', 'projectionist', 'I’ve got one last reel to run. Nobody here to see it, mind.', 2, 1, 1],
  [
    10,
    'Pete',
    'driver',
    'Use the road south past the dairy. Take the long left at the waterworks.',
    3,
    2,
    0,
  ],
  [12, 'Stan', 'farmer', 'I recognise you. You helped my lad at the fair. We’re square now.', 5, 4, 0],
  [
    13,
    'Gwen',
    'warden',
    'They followed me right up the track. Then they stood at the windows.',
    3,
    1,
    1,
  ],
  [15, 'Edith', 'housekeeper', 'It’s all right, love. He can’t get up the stairs any more.', 2, 2, 1],
  [16, 'Walt', 'miller', 'We heard your call on the wireless. Don’t go home empty-handed.', 5, 2, 0],
  [
    18,
    'Bev',
    'dairy hand',
    'The milk’s gone off, but those tins’ll keep. Send my love to Kate.',
    2,
    5,
    0,
  ],
  [
    19,
    'Vera',
    'district nurse',
    'Keep your family close tonight. We’ll ring the bells at first light.',
    2,
    0,
    3,
  ],
  [20, 'Pat', 'landlady', 'I’m staying here. This pub’s been in our family since 1926.', 3, 3, 0],
  [22, 'Clive', 'fitter', 'The airfield’s a mile east. Woodbine’s the last cottage beyond it.', 6, 1, 0],
  [
    23,
    'Mo',
    'radio operator',
    'I saw lights at your place! Take the last of the packing cases.',
    6,
    1,
    1,
  ],
  [
    25,
    'Billy',
    'groundsman',
    'It’s dark in those woods by three. They just stand there in the trees.',
    4,
    1,
    1,
  ],
].map(([i, name, job, text, boards, food, aid], k) => ({
  ...localPoint(sites[i], -2.05, -2.77),
  house: buildings.find((b) => b.site === sites[i]),
  i,
  k,
  name,
  job,
  text,
  boards,
  food,
  aid,
}));
const family = [
  ['Kate', 0, 1],
  ['Tom', -1.31, 0.79],
  ['Ellie', 1.18, 0.68],
].map(([name, x, r], i) => ({ ...localPoint(home, x, -3.15), name, r, k: i + 4 }));
const supplyPos = (b) => localPoint(b, 1.74, -1.75);
const plankKey = (b, j) => b.id * 3 + j + 1;
const strength = (b, j) => P.planks[plankKey(b, j)] || 0;
const covered = (b) => [-1, 0, 1].every((j) => strength(b, j) > 0);
const intact = (b) => [-1, 1].every((j) => !P.broken[plankKey(b, j)]);
const openings = ['Window', 'Door', 'Window'];
let assault = null,
  storyBox = null,
  tapFlash = 0,
  impactFreeze = 0,
  actionCD = 0,
  combat = null,
  gameHint = 0,
  hitStamp = 0;
function tale(title, body, by, cta = 'Continue', after = null) {
  storyBox = { title, body, by, cta, after };
  panelMode('tale');
}
function acceptStory() {
  let action = storyBox?.after;
  storyBox = null;
  play();
  action?.();
}
function opening() {
  tale(
    'The B-road',
    'Something walked out of the fog and you didn’t brake in time. The car is nose-down in the verge and the engine won’t catch. Whatever you hit is lying in the road.\n\nThe car phone has one message. “Love, it’s Kate. I’ve got Tom and Ellie in the back room. Someone’s been standing by the gate since four. I think it’s Mr Ellis. We buried him on Tuesday.” A long pause. “Please come home.”',
    'CAR PHONE    /    ONE KILOMETRE NORTH OF BLACKTHORN    /    17:12',
    'Walk home',
    () => {
      notify('Walk south into Blackthorn. Then past the dairy to the waterworks.', 7);
      save();
    },
  );
}
function journey() {
  if (P.chapter == 3) return 'The morning after';
  if (assault) return 'Keep them out';
  if (P.chapter == 1 && dist(P, home) > 28) return 'Return to Woodbine Cottage';
  if (P.chapter == 1) return !covered(home) ? 'Board the three openings' : 'Return to Kate';
  if (roomAt() === home) return 'Find Kate in the back room';
  return 'Get back to your family';
}
function nextTurn() {
  if (track != -2 || P.chapter >= 2 || dist(P, home) < 26) return null;
  if (P.z < 1273) {
    let roadX = cl(round(P.x / 640) * 640, 0, 1280);
    if (P.x >= 1240) roadX = 1280;
    return {
      x: roadX,
      z: 1280,
      name:
        P.z > 1190
          ? 'Turn east at the junction'
          : roadX
            ? 'South to the RAF road'
            : 'South to Waterworks',
    };
  }
  return { x: home.x, z: 1280, name: P.x > home.x ? 'West to Woodbine' : 'East to Woodbine' };
}
function familyPrompt() {
  if (P.chapter === 0) {
    P.chapter = 1;
    P.timber += 6;
    P.shelter = home.id;
    track = -2;
    taskTimer = 0;
    taskHorde = false;
    P.pin = null;
    save();
    tale(
      'You made it',
      'Kate won’t let go of your coat. Tom has your old torch. Ellie is asleep in her school jumper.\n\n“Six boards in the shed. Cover the front door and both windows from inside. Come back to me when you’re ready.”',
      'WOODBINE COTTAGE    /    KATE',
      'Start boarding',
    );
  } else if (P.chapter == 1 && !covered(home)) {
    notify('Board both windows and the front door from inside.   B', 4);
  } else if (P.chapter == 1) {
    tale(
      'The lane is full',
      '“I’ll take the kids to the back room.” Kate slips the wedding ring back onto her finger. “You promised me we’d see tomorrow.”\n\nSurvive three waves. Repair damaged boards or fight through the gaps. Stop the dead reaching the back room.',
      'KATE    /    LAST LIGHT',
      'Defend the house',
      startSiege,
    );
  } else if (P.chapter === 3) notify('Kate  /  “We’re all here. Put the kettle on.”');
}
function siteAction() {
  let b = roomAt();
  if (ride || !b) return null;
  if (b === home && dist(P, family[0]) < 2.21 && !assault)
    return {
      label: P.chapter == 1 && covered(home) ? 'Begin defence' : 'Talk to Kate',
      f: familyPrompt,
    };
  let npc = cast.find((o) => o.house == b && dist(P, o) < 1.78);
  if (npc)
    return {
      label: 'Talk to ' + npc.name,
      f: () => {
        let first = !P.met.includes(npc.i);
        if (first) {
          P.met.push(npc.i);
          P.timber += npc.boards;
          P.food += npc.food;
          P.med += npc.aid;
          save();
        }
        let gifts = [
          [npc.boards, 'boards'],
          [npc.food, 'tins'],
          [npc.aid, 'first aid'],
        ]
          .filter(([n]) => n)
          .map(([n, t]) => '+' + n + ' ' + t)
          .join('     ');
        tale(
          npc.name + '  /  ' + npc.job,
          '“' + npc.text + '”' + (first ? '\n\n' + gifts : ''),
          sites[npc.i].name + '   /   SURVIVORS   ' + P.met.length + ' OF ' + cast.length,
        );
      },
    };
  if (!P.searched.includes(b.id) && dist(P, supplyPos(b)) < 1.7)
    return {
      label: 'Search green case',
      f: () => {
        let wood = 2 + ((b.id * 17) % 4),
          food = 1 + (b.id % 2),
          med = +(b.id % 6 == 2);
        P.timber += wood;
        P.food += food;
        P.med += med;
        P.searched.push(b.id);
        notify('Found ' + wood + ' boards, ' + food + ' tins' + (med ? ' and first aid' : ''));
        tone(529, 0.16, 0.12);
        save();
      },
    };
  if (!assault && covered(b) && abs(P.z - b.z) < 1.35 && abs(P.x - b.x) < 1.28 && b !== home && !b.site)
    return {
      label: 'Rest  /  1 tin',
      f: () => {
        if (zombies.some((q) => q.hp > 0 && roomAt(q) === b)) {
          notify('Clear the room first');
          return;
        }
        if (P.food < 1) {
          notify('You need a tin of food');
          return;
        }
        P.shelter = b.id;
        P.food--;
        P.minutes += 240;
        P.hp = 100;
        P.energy = 100;
        notify('Shelter saved   /   Four hours later');
        save();
      },
    };
  return null;
}
function nearestPort() {
  let b = roomAt();
  if (!b || ride) return;
  let j = cl(round(((P.x - b.x) * b.s) / (b.w * 0.265)), -1, 1),
    p = boundary(b, j);
  if (dist(P, p) < 2.16 && b.s * (p.z - P.z) > 0.06) return { b, j, p, id: plankKey(b, j) };
}
function board(take = false) {
  if (actionCD > 0) return;
  if (P.lvl || elev(P) > 0.4) {
    notify('Board the openings from the ground floor');
    return;
  }
  let port = nearestPort();
  if (!port) {
    notify('Stand inside beside a front window or the door');
    return;
  }
  let { b, j, p, id } = port,
    hp = strength(b, j);
  if (take) {
    if (!hp) {
      notify('No boards here');
      return;
    }
    if (hp % 4 == 0) P.timber++;
    P.planks[id] = max(0, Math.ceil(hp / 4 - 1) * 4);
  } else {
    if (!P.timber) {
      notify('No boards. Search green cases or talk to survivors.');
      return;
    }
    if (hp == 12) {
      notify('Fully reinforced');
      return;
    }
    if ((p.z - P.z) * b.s < 0.53) {
      P.z = p.z - b.s * 0.58;
    }
    P.timber--;
    P.planks[id] = min(12, hp + 4);
  }
  actionCD = 0.26;
  tapFlash = 0.22;
  tone(154, 0.14, 0.22, 0, 49);
  noise(0.25, 0.33, 1100);
  tone(114, 0.13, 0.18, 0.14, 38);
  if (!take && covered(b) && !assault)
    notify(
      b === home && P.chapter === 1
        ? 'All openings covered. Go back to Kate.'
        : b.site || b === home
          ? 'All openings covered.'
          : 'Secured. Rest in the centre of this house.',
      2.5,
    );
  save();
}
function eat() {
  if (!P.food) return notify('Find tinned food in the green cases');
  if (P.energy > 96 && P.hp == 100) return notify('Save it for later');
  P.food--;
  P.energy = min(100, P.energy + 42);
  P.hp = min(100, P.hp + 9);
  P.stam = 100;
  notify('Ate one tin   /   Energy restored');
  if (!sfx('slurp', { rate: 0.95 + rand() * 0.1 })) tone(296, 0.24, 0.08);
  save();
}
function startSiege() {
  // Move parked cars off the lawn before the time jump to night.
  for (let c of cars)
    if (abs(c.x - home.x) < 7 && c.z > 1274 && c.z < 1289) {
      for (let n = 0; n < 18; n++) {
        let x = 1580 + n * 5;
        if (!carBlocked(c, x, 1278, pi / 2)) {
          c.x = x;
          c.z = 1278;
          c.a = pi / 2;
          c.v = 0;
          break;
        }
      }
    }
  P.chapter = 2;
  track = -2;
  P.minutes = floor(P.minutes / 1440) * 1440 + 21 * 60 + 46;
  weather = 3;
  weatherTime = 118;
  wet = 0.63;
  P.hp = 100;
  P.energy = 100;
  P.med = max(2, P.med);
  P.timber += 3 + min(5, P.met.length);
  P.lastStand = {
    useGun: P.useGun,
    tool: P.tool,
    time: P.minutes,
    kills: P.kills,
    boards: [-1, 0, 1].map((j) => strength(home, j)),
    timber: P.timber,
    med: P.med,
    food: P.food,
    ammo: P.ammo,
  };
  restartSiege();
}
function restartSiege() {
  let s = P.lastStand;
  P.minutes = P.lastStand.time ?? 1306;
  P.kills = s.kills ?? P.kills;
  P.hp = 100;
  P.stam = 100;
  P.energy = 100;
  P.med = s.med;
  P.useGun = s.useGun;
  P.tool = s.tool;
  P.timber = s.timber;
  P.food = s.food;
  P.ammo = s.ammo;
  P.x = home.x;
  P.z = home.z;
  P.lvl = 0;
  P.ub = undefined;
  viewYaw = P.a = pi;
  pitch = -0.05;
  for (let j of [-1, 0, 1]) {
    P.planks[plankKey(home, j)] = s.boards[j + 1];
    delete P.broken[plankKey(home, j)];
  }
  assault = { wave: 1, spawned: 0, wait: 3, guard: 100, kill: 0 };
  zombies = [];
  ride = null;
  track = -2;
  combat = null;
  swing = 0;
  hurt = 0;
  shake = 0;
  weather = 3;
  weatherTime = 130;
  notify('Wave 1   /   Hold the front room', 3);
  save();
}
function siege(dt) {
  let s = assault;
  if (!s) return;
  let n = [0, 5, 8, 11][s.wave];
  if (dist(P, home) > 14) s.guard -= dt * 6;
  if (s.guard <= 0) {
    panelMode('breach');
    return;
  }
  s.wait -= dt;
  if (s.spawned < n && s.wait <= 0) {
    let j = ([0, -1, 1, 1, 0, -1, 0, 1, -1, -1, 0][s.spawned] + s.wave) % 3;
    j = j == 2 ? -1 : j;
    let p = boundary(home, j);
    let q = newDead(p.x + rand() * 0.55 - 0.27, p.z + home.s * (7.6 + rand() * 1.9));
    q.siege = true;
    q.lane = j;
    q.angry = 500;
    q.a = 0;
    q.pace = 0.78 + rand() * 0.22;
    s.spawned++;
    s.wait = 3.55 - 0.56 * s.wave;
    if (s.spawned == 1) {
      lightning = 0.6;
      noise(2.3, 0.62, 137);
      // The siren at RAF Barrow, across the fields, as each wave comes.
      sfx('alarm', { lowpass: 2400, pan: 0.6, vol: 0.9 });
    }
  }
  if (s.spawned == n && !zombies.some((q) => q.siege && q.hp > 0)) {
    if (s.wave < 3) {
      s.wave++;
      s.spawned = 0;
      s.wait = 9;
      P.timber += 3;
      P.stam = 100;
      P.hp = min(100, P.hp + 12);
      notify('Wave ' + s.wave + ' in 9 seconds  /  +3 boards. Repair the front!', 6);
      tone(244, 0.93, 0.13);
    } else {
      P.chapter = 3;
      P.minutes = (floor(P.minutes / 1440) + 1) * 1440 + 391;
      weather = 4;
      wet = 0;
      lightning = 0;
      assault = null;
      track = -1;
      save();
      tale(
        'The kettle boils',
        'At 6:31 the first bus of the morning rolls past, empty, and stops in the hedge. Tom laughs. All four of you start laughing.\n\nKate puts four mugs on the table. For the first time since yesterday you can hear the birds.',
        'WOODBINE    /    ALL FOUR HOME    /    ' + P.met.length + ' SURVIVORS MET',
        'Keep exploring',
      );
    }
  }
}
function entryAI(q, dt) {
  // Path through the front approach, then an opening. Normal wanderers can also break boards.
  let b = q.siege ? home : roomAt();
  if (!b || (!q.siege && dist(q, b) > 19) || q.stun > 0) return null;
  if (roomAt(q) === b && !q.crossing) {
    if (!q.siege) return null;
    if (dist(q, family[0]) < 1.59) {
      if (!q.bite) {
        q.bite = 0.65;
        assault.guard -= 11;
        noise(0.4, 0.42, 318);
        if (AC && AC.currentTime > screamAt && sfx('scream', { pan: panTo(family[0]), vol: 0.85, rate: 0.95 + rand() * 0.1 }))
          screamAt = AC.currentTime + BEDS.screamGap;
        shake = 0.14;
      }
      return { wait: true };
    }
    return { aim: dist(P, q) < 2.05 ? P : family[0] };
  }
  let side = (q.z - b.z) * b.s,
    u = q.x - b.x;
  if (side < b.d / 2 + 0.72 && !q.approach) {
    if (abs(u) < b.w / 2 + 0.42 && side < 0)
      return { aim: { x: b.x + (u > 0 ? 1 : -1) * (b.w / 2 + 0.92), z: b.z - b.s * (b.d / 2 + 1) } };
    if (side < b.d / 2 - 0.43) return { aim: { x: q.x, z: b.z + b.s * (b.d / 2 + 1.6) } };
  }
  if (q.lane === undefined) q.lane = strength(b, 0) ? cl(round((u * b.s) / (b.w * 0.265)), -1, 1) : 0;
  let j = q.lane,
    p = boundary(b, j),
    r = dist(p, q),
    key = plankKey(b, j);
  if (r > 1.0 && !q.crossing) return { aim: { x: p.x, z: p.z + b.s * 0.48 } };
  q.approach = true;
  if (!q.crossing && (strength(b, j) > 0 || (j && !P.broken[key]))) {
    q.pound = (q.pound || 0) - dt;
    q.a = angle(q, p);
    if (q.pound <= 0) {
      q.pound = 1.52 + rand() * 0.45;
      q.bite = 0.65;
      if (strength(b, j) > 0) {
        P.planks[key]--;
        if (!sfx('crack', { pan: panTo(p), vol: cl(2.5 / (1 + dist(P, p) / 3), 0.15, 1), rate: 0.85 + rand() * 0.3 })) {
          noise(0.25, 0.36, 620);
          tone(112, 0.31, 0.26, 0, 35);
        }
        if (!P.planks[key]) notify('Boards down  /  ' + openings[j + 1], 1.75);
      } else {
        P.broken[key] = 1;
        if (!sfx('smash', { pan: panTo(p), vol: cl(2.5 / (1 + dist(P, p) / 3), 0.2, 1) })) noise(0.68, 0.42, 4400);
        notify('Window smashed', 1.35);
      }
    }
    return { wait: true };
  }
  // A broken window remains a low sill for the player.
  q.crossing = (q.crossing || 0) + dt;
  q.x = mix(q.x, p.x, min(1, dt * 6));
  q.z -= b.s * dt * 0.94;
  if (side < b.d / 2 - 0.42) {
    q.crossing = 0;
    q.approach = false;
  }
  return { wait: true };
}

function person(o) {
  let { x, z, k } = o;
  let d = dist(o, P);
  if (d > 23 || d < 0.32) return;
  let a = angle(o, P),
    r = o.r || 0.96 + 0.04 * (k % 3);
  origin(x, 0.056, z, a);
  flat(0, 0.014, 0, 0.95, 0.96, shadow);
  bodyScale = r;
  let c = [0x88614e, 0x546573, 0x887b6a, 0x935d33, 0x733b39, 0x335653, 0x786348, 0x767586][k % 8];
  let skin = [0xe4b28b, 0xbe9472, 0xd7b49a][k % 3],
    hair = [0x342723, 0x8e7652, 0x322823, 0x74604c][k % 4];
  let breath = sin(clock * 1.72 + k) * 0.007;
  for (let j of [-1, 1]) {
    let u = j * 0.103;
    tube([u, 0.843, 0], [u, 0.085, j * 0.05], 0.093, 0.066, 0x363541, textile);
    box(u, 0.012, 0.068 + j * 0.05, 0.127, 0.085, 0.25, 0x302118, rough);
    tube([j * 0.177, 1.345, 0], [j * 0.232, 1.064, 0.074], 0.079, 0.063, c, textile);
    tube([j * 0.232, 1.064, 0.074], [j * 0.051, 1.19 + breath, 0.202], 0.063, 0.042, c, textile);
    tube([j * 0.051, 1.19 + breath, 0.202], [j * 0.008, 1.18, 0.208], 0.042, 0.031, skin, rough);
  }
  loft(
    [
      [0, 0.76, 0, 0.181, 0.131],
      [0, 1, 0, 0.16, 0.126],
      [0, 1.25 + breath, 0, 0.197, 0.143],
      [0, 1.39 + breath, 0, 0.196, 0.11],
      [0, 1.44 + breath, 0, 0.085, 0.07],
    ],
    c,
    textile,
    8,
  );
  let y = 1.554 + breath;
  tube([0, 1.39, 0], [0, y - 0.06, 0.017], 0.057, 0.054, skin, rough);
  loft(
    [
      [0, y - 0.114, 0.064, 0.045, 0.055],
      [0, y - 0.037, 0.026, 0.081, 0.093],
      [0, y + 0.06, 0.015, 0.09, 0.098],
      [0, y + 0.113, 0.012, 0.056, 0.071],
    ],
    skin,
    rough,
    10,
  );
  tube([0, y + 0.053, 0.011], [0, y + 0.13, -0.006], 0.101, 0.069, hair, hairMat, 9);
  if (k % 2 == 0) tube([0, y - 0.138, -0.031], [0, y + 0.081, -0.027], 0.11, 0.098, hair, hairMat, 9);
  for (let j of [-1, 1]) {
    box(0.034 * j, y + 0.001, 0.114, 0.025, 0.008, 0.009, 0x211919);
    box(0.034 * j, y + 0.021, 0.108, 0.034, 0.008, 0.012, hair);
  }
  tube([0, y, 0.11], [0, y - 0.032, 0.13], 0.011, 0.012, skin, rough, 5);
  box(0, y - 0.06, 0.114, 0.039, 0.007, 0.004, 0x874437);
  bodyScale = 1;
}
function fittings() {
  if (!ride) for (let o of [...cast, ...family]) person(o);
  for (let b of buildings) {
    if (abs(b.x - P.x) > 102 || abs(b.z - P.z) > 102) continue;
    let d = dist(b, P);
    if (d > 100) continue;
    let s = b.s,
      f = b.d / 2;
    origin(b.x, 0, b.z, s == 1 ? 0 : pi);
    for (let j of [-1, 0, 1]) {
      let hp = strength(b, j),
        x = b.w * 0.265 * j;
      if (j && !P.broken[plankKey(b, j)]) panel(x, 0.76, f, 1.7, 1.41, glass);
      if (hp && d < 53) {
        for (let n = 0; n < Math.ceil(hp / 4); n++) {
          let y = (j ? 1 : 0.61) + n * (j ? 0.4 : 0.55),
            r = n % 2 ? -0.074 : 0.079,
            w = j ? 1 : 1.29;
          for (let delta of [-0.21, 0.171]) {
            let z = f + delta;
            quad(
              [x - w, y - r, z],
              [x + w, y + r, z],
              [x + w, y + r + 0.182, z],
              [x - w, y - r + 0.182, z],
              wood,
              0xf1c995,
              1,
              0.36,
            );
            if (d < 13)
              for (let k of [-1, 1])
                box(x + (w - 0.07) * k, y + k * r + 0.082, z, 0.027, 0.026, 0.021, 0x171613);
          }
        }
      }
    }
    if (d > 24) continue;
    if (!P.searched.includes(b.id)) {
      box(1.74, 0.08, -1.75, 0.82, 0.47, 0.51, 0x4c6852, rough);
      box(1.74, 0.54, -1.75, 0.85, 0.09, 0.55, 0x65784f, rough);
      panel(1.74, 0.197, -1.478, 0.74, 0.24, supplies + 256);
      flat(1.74, 0.644, -1.75, 0.73, 0.29, supplies + 256);
    }
    if (b.site && cast.some((o) => o.house === b && !P.met.includes(o.i)))
      panel(-1.66, 1.45, f + 0.211, 0.83, 0.33, survivorMark + 256);
  }
}

// Arcade bicycle steering, progressive grip loss and a sprung chase camera.
let glance = false,
  camDistance = 5.5;
function carBlocked(c, x, z, a) {
  let dx = sin(a),
    dz = cos(a);
  for (let n of [-1.16, 0, 1.16]) if (collision(x + dx * n, z + dz * n, 0.91, c)) return true;
  // A narrow front door is walkable only.
  for (let b of roomIndex.get(area(x, z)) || [])
    if (abs(x - b.x) < b.w * 0.5 + 0.94 && abs(z - b.z) < b.d * 0.5 + 0.97) return true;
  return false;
}
function drive(c, f, l, dt) {
  let road = surface(c) == 'road',
    grip = (road ? 1 : 0.65) * (1 - wet * 0.22),
    speed = abs(c.v);
  let steer = cl(l + (keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0), -1, 1);
  c.turn = mix(c.turn || 0, steer, 1 - exp(-(steer ? 6 : 9) * dt));
  let stop = keys.Space || f * c.v < -0.08;
  let accel = keys.Space ? 0 : stop ? 0 : f * (f < 0 ? 5.4 : 8.1) * (road ? 1 : 0.74);
  let drag =
    (stop ? (keys.Space ? 16.8 : 13.8) * grip : abs(f) > 0.02 ? 0.29 : 1.75) +
    speed * speed * (road ? 0.009 : 0.036);
  let sign = Math.sign(c.v);
  c.v = cl(sign * max(0, speed - drag * dt) + accel * dt, -8.5, road ? 30 : 17);
  c.brake = stop;
  let rotation = (c.v / 2.59) * Math.tan(c.turn * (0.58 / (1 + speed * 0.084))) * grip;
  rotation = cl(rotation, -1.83, 1.83);
  let a = c.a + rotation * dt;
  let sideways = speed * c.turn * (1 - grip + 0.07) * (keys.Space ? 0.49 : 0.21);
  c.slip = mix(c.slip || 0, sideways, 1 - exp(-4.6 * dt));
  let dx = sin(a) * c.v - cos(a) * c.slip,
    dz = cos(a) * c.v + sin(a) * c.slip;
  let steps = max(1, Math.ceil((dt * speed) / 0.14));
  for (let k = 0; k < steps; k++) {
    let x = c.x + (dx * dt) / steps,
      z = c.z + (dz * dt) / steps;
    if (!carBlocked(c, x, z, a)) {
      c.x = x;
      c.z = z;
      c.a = a;
      continue;
    }
    if (!carBlocked(c, x, z, c.a)) {
      c.x = x;
      c.z = z;
      continue;
    }
    if (speed > 5) {
      shake = 0.22;
      noise(0.54, 0.49, 317);
      tone(77, 0.37, 0.27, 0, 33);
      if (speed > 16) harm(9);
    }
    c.slip = 0;
    c.v *= -0.13;
    break;
  }
  c.roll = mix(c.roll || 0, -rotation * speed * 0.0025, 1 - exp(-7 * dt));
  P.x = c.x;
  P.z = c.z;
  P.a = c.a;
  let targetYaw = c.a + (glance ? pi : 0);
  viewYaw += wrap(targetYaw - viewYaw) * min(1, dt * (7.2 + speed * 0.12));
  P.stam = min(100, P.stam + dt * 12);
}
function recoverCar() {
  if (!ride || abs(ride.v) > 1) return notify('Stop the car before using recovery');
  let c = ride;
  for (let n = 0; n < 16; n++)
    for (let j = 0; j < 12; j++) {
      let a = (j * pi) / 6,
        x = c.x + n * sin(a),
        z = c.z + n * cos(a);
      let pitch = town(x, z) ? 64 : 640;
      let xv = abs(x - round(x / pitch) * pitch),
        zv = abs(z - round(z / pitch) * pitch);
      let heading = round((c.a - (xv < zv ? 0 : pi / 2)) / pi) * pi + (xv < zv ? 0 : pi / 2);
      if ((n < 9 && min(xv, zv) > 3) || carBlocked(c, x, z, heading)) continue;
      c.x = P.x = x;
      c.z = P.z = z;
      c.a = P.a = viewYaw = heading;
      c.v = c.turn = c.slip = 0;
      glance = false;
      notify('Car realigned');
      return;
    }
  notify('No clear space nearby');
}
function carCam(a) {
  let want = 5.4 + min(abs(ride.v) * 0.081, 2),
    sx = sin(a),
    sz = cos(a);
  for (let n = 1.75; n < want; n += 0.25)
    if (collision(P.x - sx * n, P.z - sz * n, 0.2, ride)) {
      want = max(1.1, n - 0.34);
      break;
    }
  camDistance = min(want, camDistance + 0.16);
  let d = camDistance,
    h = height(P.x, P.z),
    slope = (height(P.x + sx * 4, P.z + sz * 4) - height(P.x - sx * 4, P.z - sz * 4)) / 8;
  let x = P.x - sx * d,
    z = P.z - sz * d;
  cam.position.set(x, max(height(x, z) + 1.58, h + 1.98 + d * 0.202 - slope * d * 0.67), z);
  cam.rotation.set(
    -0.23 + cl(slope * 0.8, -0.38, 0.38) + shake * (rand() - 0.5) * 0.22,
    pi + a,
    ride.roll || 0,
    'YXZ',
  );
}

// Speed, sweep, stamina and recovery differ for each improvised melee tool.
const kit = [
  { name: 'Cricket bat', time: 0.53, cost: 8, arc: 0.92, range: 2.47, power: 1, max: 2, sound: 146 },
  { name: 'Crowbar', time: 0.42, cost: 7, arc: 0.77, range: 2.18, power: 1, max: 1, sound: 688 },
  { name: 'Machete', time: 0.48, cost: 11, arc: 1.14, range: 2.23, power: 1.55, max: 3, sound: 1142 },
  { name: 'Fire axe', time: 0.77, cost: 18, arc: 0.58, range: 2.59, power: 3, max: 1, sound: 98 },
  { name: 'Sledgehammer', time: 1.01, cost: 27, arc: 0.89, range: 2.69, power: 3, max: 2, sound: 72 },
];
let chain = 0,
  lastBlow = -10;
function equip(n) {
  if (ride || swing > 0.01) return;
  if (n == 5 && (!P.gun || !P.ammo)) {
    notify('No loaded shotgun');
    return;
  }
  if (n < 0) n = P.useGun ? 0 : (P.tool + 1) % (P.gun && P.ammo ? 6 : 5);
  P.useGun = n == 5;
  if (!P.useGun) P.tool = n;
  notify(P.useGun ? 'Shotgun' : kit[n].name, 1.25);
  tone(183, 0.11, 0.055, 0, 79);
}
function strike() {
  if (ride || swing > 0 || impactFreeze > 0 || combat) return;
  if (!P.useGun || !P.ammo) {
    let w = kit[P.tool];
    if (P.stam < w.cost) return;
    chain = clock - lastBlow < 1.12 ? chain + 1 : 0;
    lastBlow = clock;
    swing = w.time;
    P.stam -= w.cost;
    combat = { w, id: P.tool, sign: chain % 2 && P.tool < 3 ? -1 : 1, landed: false };
    noise(0.19, 0.18, 430 + P.tool * 83);
    return;
  }
  shoot();
}
function reachTarget(q, r) {
  if (clearLine(P, q)) return true;
  if (P.lvl || q.lvl) return false;
  let b = roomAt();
  if (!b) return false;
  let j = cl(round(((q.x - b.x) * b.s) / (b.w * 0.265)), -1, 1),
    p = boundary(b, j);
  return (q.z - b.z) * b.s > b.d / 2 - 0.4 && dist(q, p) < 1.35 && dist(P, p) < r - 0.28;
}
function resolveBlow(dt) {
  if (!combat) return;
  let { id, w, sign } = combat;
  if (!combat.landed && swing <= w.time * 0.6) {
    combat.landed = true;
    let hits = [];
    for (let q of zombies)
      if (q.hp > 0) {
        let d = dist(P, q),
          offset = abs(wrap(angle(P, q) - P.a));
        if (d < 12) q.angry = 9;
        if (d < w.range && offset < w.arc + 0.14 / max(0.3, d) && reachTarget(q, w.range))
          hits.push({ q, d, offset });
      }
    hits.sort((a, b) => a.offset + a.d * 0.21 - b.offset - b.d * 0.21);
    for (let { q, d, offset } of hits.slice(0, w.max)) {
      let strong = offset < 0.25 && d < 1.94 && chain >= 1;
      let power = w.power + (strong && id < 2 ? 1 : 0);
      hit(q, power);
      q.bite = 0;
      q.react = sign * (0.19 + 0.035 * id);
      q.stun = 0.35 + w.time * 0.36;
      let dir = angle(P, q) + sign * 0.22;
      q.kx = sin(dir) * (1.85 + id * 0.5);
      q.kz = cos(dir) * (1.85 + id * 0.5);
      if (q.hp > 0) q.tilt = cl(q.tilt + sign * 0.042, -0.17, 0.17);
    }
    if (hits.length) {
      impactFreeze = 0.041 + 0.012 * id;
      hitStamp = 0.185;
      shake = 0.117 + 0.035 * id;
      if (!meleeSound(id)) {
        tone(w.sound, 0.21 + id * 0.046, 0.23, 0, w.sound * 0.32);
        noise(0.095, 0.35, 2350);
        noise(0.42, 0.3, 290);
        if (id == 1 || id == 2) tone(w.sound * 1.75, 0.275, 0.048, 0.012, w.sound * 1.58, 'triangle');
      }
    } else if (collision(P.x + sin(P.a) * 1.16, P.z + cos(P.a) * 1.16, 0.13)) {
      noise(0.133, 0.2, 1700);
      shake = 0.048;
      tone(297, 0.17, 0.082, 0, 107);
    }
  }
  if (swing <= 0) combat = null;
}
function arcPose() {
  if (!combat) return { pitch: 0, yaw: 0, roll: 0, drop: 0, push: 0 };
  let { w, id, sign } = combat,
    t = cl(1 - swing / w.time),
    heavy = id >= 3;
  let smooth = (t) => {
    let u = cl(t);
    return u * u * (3 - 2 * u);
  };
  let rear = smooth(t / 0.205),
    drive = smooth((t - 0.205) / 0.338),
    returning = smooth((t - 0.583) / 0.417);
  let cut = drive - returning,
    prep = rear - drive;
  if (sign < 0 && !heavy) {
    // Sweep back from the other shoulder on a quick follow-up.
    let u = smooth(t / 0.23),
      v = smooth((t - 0.23) / 0.35);
    cut = u - 0.94 * v - 0.06 * returning;
    prep = (v - returning) * 0.65;
  }
  let ring = hitStamp > 0 ? sin(hitStamp * 90) * 0.033 : 0;
  return {
    pitch: heavy ? 0.34 * prep - 0.84 * cut : ring - 0.18 * cut + 0.11 * prep,
    yaw: (heavy ? 0.84 : 1.39) * cut - 0.34 * prep * sign,
    roll: (heavy ? 0.69 : 1.28) * cut - 0.42 * prep * sign + ring,
    drop: -(heavy ? 0.09 : 0.19) * cut + 0.061 * prep,
    push: 0.09 * prep - 0.155 * sin(drive * pi) - 0.04 * cut,
  };
}
function gripModel() {
  let id = P.tool;
  const dark = 0x312521,
    steel = 0x958e81;
  // Build in hand space around a tilted local axis.
  let start = buf.length;
  if (id == 0) {
    tube([0, -0.083, 0], [0, 0.231, 0], 0.021, 0.019, 0x291d1b, rough, 8);
    loft(
      [
        [0, 0.127, 0, 0.022, 0.024],
        [0, 0.2, 0, 0.065, 0.035],
        [0, 0.59, 0, 0.072, 0.032],
        [0, 0.625, 0, 0.058, 0.03],
      ],
      0xe1b684,
      wood,
      8,
    );
    for (let j = 0; j < 3; j++)
      panel(0, 0.204 + j * 0.024, 0.037, 0.104, 0.016, 0, j == 1 ? 0xd5bd91 : 0x872516);
    panel(0.009, 0.413, 0.036, 0.109, 0.198, blood);
  } else if (id == 1) {
    tube([0, -0.11, 0], [0, 0.47, 0], 0.021, 0.021, 0xab4535, rough, 7);
    tube([0, 0.47, 0], [-0.045, 0.535, 0], 0.022, 0.024, 0x8c3722, rough, 7);
    tube([-0.045, 0.535, 0], [-0.102, 0.54, 0], 0.024, 0.021, 0x847b72, rough);
    for (let j of [-1, 1])
      tube([-0.097, 0.54, j * 0.01], [-0.165, 0.495, j * 0.012], 0.013, 0.009, steel, rough, 4);
  } else if (id == 2) {
    box(0, -0.1, 0, 0.05, 0.23, 0.059, 0x372921, wood);
    box(-0.012, 0.122, 0, 0.118, 0.016, 0.045, dark);
    let pts = [
      [-0.021, 0.13],
      [0.024, 0.13],
      [0.063, 0.534],
      [0.026, 0.606],
      [-0.067, 0.551],
      [-0.049, 0.31],
    ];
    for (let j of [-1, 1]) {
      let v = pts.map(([x, y]) => [x, y, j * 0.007]);
      quad(v[0], v[1], v[2], v[5], rough, steel);
      quad(v[2], v[3], v[4], v[5], rough, 0xd2c9b6);
      quad(v[4], v[5], [-0.064, 0.31, j * 0.008], [-0.079, 0.554, j * 0.008], 0, 0xe1ded4);
    }
    panel(-0.008, 0.393, 0.011, 0.088, 0.142, blood);
  } else {
    tube([0, -0.166, 0], [0, 0.61, 0], 0.023, 0.029, 0xc59765, wood, 8);
    for (let j = 0; j < 9; j++)
      tube([0, -0.074 + j * 0.02, 0], [0, -0.058 + j * 0.02, 0], 0.025, 0.025, dark, rough);
    if (id == 3) {
      let p = [
        [-0.204, 0.431],
        [-0.049, 0.508],
        [0.063, 0.51],
        [0.065, 0.627],
        [-0.042, 0.6],
        [-0.183, 0.63],
      ];
      for (let j of [-1, 1]) {
        let r = p.map(([x, y], i) => [x, y, j * (i == 0 || i == 5 ? 0.011 : 0.039)]);
        quad(r[0], r[1], r[4], r[5], rough, 0xec4631);
        quad(r[1], r[2], r[3], r[4], rough, 0xd83922);
        quad(r[0], r[5], [-0.146, 0.62, j * 0.023], [-0.17, 0.45, j * 0.023], rough, 0xd5c2a5);
      }
      box(0.007, 0.51, 0, 0.113, 0.108, 0.081, 0xb33925, rough);
      tube([0.035, 0.559, 0], [0.158, 0.617, 0], 0.042, 0.005, steel, rough, 5);
      panel(-0.135, 0.48, 0.044, 0.111, 0.092, blood);
    } else {
      box(0, 0.491, 0, 0.282, 0.122, 0.119, 0x5c595a, rough);
      for (let j of [-1, 1]) {
        box(0.136 * j, 0.481, 0, 0.043, 0.145, 0.133, steel, rough);
        box(0.102 * j, 0.49, 0, 0.016, 0.125, 0.124, dark);
      }
      panel(-0.095, 0.5, 0.068, 0.088, 0.111, blood);
    }
  }
  for (let k = start; k < buf.length; k += 9) {
    let x = buf[k],
      y = buf[k + 1],
      z = buf[k + 2];
    buf[k] = 0.246 + x * 0.96 + y * 0.24 - z * 0.12;
    buf[k + 1] = -0.233 + y * 0.78 - x * 0.23 + z * 0.56;
    buf[k + 2] = -0.383 - y * 0.562 + z * 0.82 - x * 0.076;
  }
  // Sleeve, cuff, palm and curled fingers follow the same arc as the held item.
  tube([0.362, -0.396, -0.146], [0.26, -0.268, -0.328], 0.088, 0.058, 0x374238, textile, 8);
  tube([0.278, -0.292, -0.3], [0.254, -0.264, -0.344], 0.061, 0.057, 0x232a25, textile, 8);
  tube([0.26, -0.268, -0.341], [0.249, -0.204, -0.392], 0.052, 0.048, 0xc18b6b, rough);
  for (let j = 0; j < 4; j++)
    tube(
      [0.212 + j * 0.005, -0.269 + j * 0.017, -0.365 - j * 0.011],
      [0.262 + j * 0.005, -0.266 + j * 0.017, -0.339 - j * 0.011],
      0.014,
      0.013,
      0xd09876,
      rough,
      6,
    );
  tube([0.278, -0.188, -0.388], [0.233, -0.224, -0.325], 0.022, 0.017, 0xce9676, rough);
}

function fresh() {
  P = {
    // 0.5: you start beside the wreck on the B-road, facing south toward Blackthorn.
    x: crash.x,
    z: crash.z,
    a: crash.a,
    hp: INTRO.startHp,
    stam: 100,
    med: 2,
    ammo: 0,
    gun: false,
    useGun: false,
    torch: true,
    minutes: 17 * 60 + 18,
    done: [],
    stage: {},
    taken: [],
    base: 0,
    kills: 0,
    pin: null,
    version: 4,
    arrived: false,
    chapter: 0,
    planks: {},
    broken: {},
    timber: 3,
    food: 2,
    energy: 100,
    met: [],
    searched: [],
    tool: 0,
    shelter: null,
    lastStand: null,
  };
}
fresh();
function save() {
  let d = {
    P,
    track,
    cars: cars.map(({ x, z, a }) => ({ x, z, a })),
    ride: cars.indexOf(ride),
    weather,
    weatherTime,
  };
  try {
    localStorage.setItem(slot, JSON.stringify(d));
    resumeData = JSON.parse(JSON.stringify(d));
  } catch {
    notify('Browser storage blocked  /  session only');
  }
}
function notify(s, t = 3.4) {
  toast = s;
  toastTime = t;
}
function goal() {
  if (track === -2) return home;
  if (track < 0) return null;
  let j = jobs[track];
  return sites[j[P.stage[track] ? 2 : 1]];
}
function objective() {
  if (track === -2) return journey();
  return track < 0 ? 'Free roam' : jobs[track][P.stage[track] ? 6 : 5];
}
function inside(o, e = P) {
  return abs(o.x - e.x) < 5.94 && abs(o.z - e.z) < 4.96;
}
function collision(x, z, r, ignore = null) {
  if (max(abs(x), abs(z)) > LIMIT) return true;
  for (let b of blocks.get(area(x, z)) || [])
    if (abs(x - b.x) < b.w + r && abs(z - b.z) < b.d + r && (!b.gate || strength(b.gate, 0) > 0))
      return true;
  for (let c of cars)
    if (c != ignore && abs(x - c.x) < 3 + r && abs(z - c.z) < 3 + r) {
      let u = x - c.x,
        v = z - c.z;
      if (abs(u * cos(c.a) - v * sin(c.a)) < 0.94 + r && abs(v * cos(c.a) + u * sin(c.a)) < 2.08 + r)
        return true;
    }
  return false;
}
/** The building whose staircase or upper floor a body (or point) is in, if any. */
function stairHost(o) {
  if (o.lvl) return buildings[o.ub];
  let b = roomAt(o);
  return b?.stair ? b : null;
}
/** Height of a body above the ground floor under it (0 downstairs, FLOORS.rise upstairs). */
function elev(o) {
  let b = stairHost(o);
  if (!b) return 0;
  let [lx, lz] = toLocal(b, o.x, o.z);
  return elevation(b.stair, o.lvl || 0, lx, lz);
}
/** Collision for a body that may be on the stairs or the upper floor. */
function blocked(o, x, z, r, ignore) {
  let b = o.lvl ? buildings[o.ub] : roomAt({ x, z }) || roomAt(o);
  if (b?.stair) {
    let [ax, az] = toLocal(b, o.x, o.z),
      [bx, bz] = toLocal(b, x, z);
    if (stairBlocked(b.stair, b, o.lvl || 0, ax, az, bx, bz, r)) return true;
    // Upstairs, the ground floor's furniture and door are beneath you.
    if (o.lvl) return false;
  }
  return collision(x, z, r, ignore);
}
function travel(o, x, z, r = 0.29, ignore = null) {
  let hit = false;
  if (!blocked(o, o.x + x, o.z, r, ignore)) o.x += x;
  else hit = true;
  if (!blocked(o, o.x, o.z + z, r, ignore)) o.z += z;
  else hit = true;
  let b = stairHost(o);
  if (b) {
    let [lx, lz] = toLocal(b, o.x, o.z),
      l = settleLevel(b.stair, o.lvl || 0, lx, lz);
    if (l !== (o.lvl || 0)) {
      o.lvl = l;
      o.ub = l ? b.id : undefined;
    }
  }
  return hit;
}
function clearLine(a, b, ignore = null) {
  // Floors: nothing passes between levels, and an upper room is one open space.
  if (abs(elev(a) - elev(b)) > 1.2) return false;
  if (a.lvl && b.lvl) return a.ub === b.ub;
  let n = dist(a, b) / 0.15;
  for (let i = 1; i < n; i++)
    if (collision(mix(a.x, b.x, i / n), mix(a.z, b.z, i / n), 0.018, ignore)) return false;
  return true;
}
function spawnAt(o, lo, hi) {
  for (let i = 0; i < 18; i++) {
    let a = rand() * pi * 2,
      r = lo + rand() * (hi - lo),
      x = o.x + sin(a) * r,
      z = o.z + cos(a) * r;
    if (!collision(x, z, 0.38) && !roomAt({ x, z }) && hypot(x - P.x, z - P.z) > 5) return newDead(x, z);
  }
}
/**
 * How many dead to keep around the player. Until the player first reaches
 * Blackthorn, the count falls away with distance from the town edge.
 */
function wantedDead(x, z) {
  let wanted = town(x, z) ? 42 : forest(x, z) ? 24 : 17;
  if (P.arrived) return wanted;
  let f = cl(1 - (max(abs(x), abs(z)) - 274) / INTRO.rampDistance);
  return max(INTRO.quietFloor, round(wanted * f * f));
}
function populate() {
  zombies = zombies.filter((q) => dist(q, P) < 106 && (q.hp > 0 || q.decay < 40));
  if (assault) return;
  if (!P.arrived && town(P.x, P.z)) {
    P.arrived = true;
    notify('Blackthorn   /   The dead are thick in town. Keep moving south.', 5);
  }
  let wanted = wantedDead(P.x, P.z);
  for (let j = 0; j < 4 && zombies.length < wanted; j++) spawnAt(P, ride ? 30 : 23, 78);
}
function begin(restore = false) {
  fresh();
  track = -2;
  ride = null;
  if (restore && resumeData) {
    let d = JSON.parse(JSON.stringify(resumeData));
    P = { ...P, ...d.P };
    track = d.P.version >= 3 ? d.track : -2;
    // Saves from before 0.5 began in town: the quiet road is behind them.
    if (!(d.P.version >= 4)) P.arrived = true;
    weather = d.weather;
    weatherTime = d.weatherTime;
    d.cars.forEach((v, i) => Object.assign(cars[i], v, { v: 0 }));
    ride = cars[d.ride] || null;
  } else {
    // The one you hit, dead in the road in front of the wreck, and one more in the fog.
    let q = newDead(wreck.x - 2.6, wreck.z + 6.1);
    q.hp = 0;
    q.head = true;
    q.a = 2.2;
    // Down for a while already: fully fallen, its pool spread (corpses go at 40 s).
    q.decay = 9;
    splat(q, true, q.a, true);
    newDead(-7, crash.z + 38);
  }
  viewYaw = P.a;
  pitch = -0.04;
  for (let i = 0; i < 10; i++) populate();
  // Build the first pathing field now, behind the opening card, not mid-play.
  field.build(P.x, P.z, null);
  navAge = 0;
  initSound();
  if (restore && P.chapter == 2) {
    restartSiege();
    play();
    return;
  }
  if (!restore || !resumeData?.P.version) {
    opening();
    return;
  }
  notify('Tape resumed   /   ' + locationName(), 3);
  play();
}
let taskTimer = 0,
  taskHorde = false;
function select(i) {
  if (assault) {
    notify('Protect your family first');
    play();
    return;
  }
  track = i;
  taskTimer = 0;
  taskHorde = false;
  P.pin = null;
  notify(
    i === -2 ? journey() : i < 0 ? 'Free roam   /   Radio off' : jobs[i][0] + '   /   ' + objective(),
  );
  save();
  play();
}
function jobAction() {
  let j = jobs[track],
    o = goal(),
    stage = P.stage[track];
  if (j[3] == 'drive') {
    let c = stage
      ? cars[stage - 1]
      : cars.filter((c) => dist(c, o.entry) < 11).sort((a, b) => dist(a, o.entry) - dist(b, o.entry))[0];
    if (!c || dist(c, o.entry) >= 11) {
      notify(stage ? 'Bring the loaded car to this entrance' : 'Park a car within 11 m of the entrance');
      return;
    }
    if (!stage) P.stage[track] = cars.indexOf(c) + 1;
  }
  if (!stage) {
    P.stage[track] ||= 1;
    taskHorde = false;
    taskTimer = 0;
    notify(
      (j[3] == 'rescue' ? 'Passenger with you   /   ' : '') + objective() + '   •   ' + goal().name,
      5,
    );
    tone(440, 0.24, 0.075);
    save();
    return;
  }
  if (j[3] == 'hold' && taskTimer <= 0) {
    taskTimer = 18;
    notify('Stay inside for 18 seconds');
    return;
  }
  if (j[3] == 'clear' && remaining()) {
    notify('Deal with the marked dead outside first');
    return;
  }
  finish();
}
function finish() {
  let i = track;
  P.done.push(i);
  delete P.stage[i];
  P.med++;
  P.hp = min(100, P.hp + 15);
  P.pin = null;
  taskTimer = 0;
  taskHorde = false;
  track = P.done.length == 24 ? 24 : jobs.findIndex((j, k) => k < 24 && !P.done.includes(k));
  notify(
    i == 24
      ? 'Broadcast complete   /   The county is yours'
      : jobs[i][0] + ' complete   /   +1 first aid   +15 health',
    5,
  );
  tone(392, 0.4, 0.08);
  tone(587, 0.68, 0.07, 0.2);
  save();
  if (i == 24) panelMode('ending');
}
function remaining() {
  return zombies.filter((q) => q.mark == track && q.hp > 0).length;
}
function updateJob(dt) {
  if (track < 0 || !P.stage[track]) return;
  let o = goal(),
    type = jobs[track][3];
  if (dist(P, o) > 83) taskHorde = false;
  if ((type == 'clear' || type == 'hold') && !taskHorde && dist(P, o) < 43) {
    taskHorde = true;
    for (let i = 0; i < 7; i++) {
      let q = spawnAt(o.entry, 5, 15);
      if (q) {
        q.mark = track;
        q.angry = 80;
      }
    }
  }
  if (type == 'hold' && taskTimer) {
    if (!inside(o)) {
      taskTimer = 0;
      notify('Transmission lost  /  restart inside');
    } else {
      taskTimer -= dt;
      if (taskTimer <= 0) finish();
    }
  }
}
function lookForAction() {
  let up = P.lvl || elev(P) > 0.4;
  let special = !up && siteAction();
  if (special) return special;
  if (ride) return { label: 'Leave car', f: leave };
  let o = goal();
  if (track >= 0 && o && dist(P, o) < 1.75 && !taskTimer && clearLine(P, o))
    return { label: objective(), f: jobAction };
  let opts = [];
  for (let c of up ? [] : cars)
    if (c.stuck && !(c.stuck[2] && P.arrived) && dist(c, P) < 3.35)
      opts.push({ d: dist(c, P), label: c.stuck[0], f: () => notify(c.stuck[1], 4) });
    else if (dist(c, P) < 3.35 && clearLine(P, c, c))
      opts.push({
        d: dist(c, P),
        label: 'Drive',
        f: () => {
          c.turn = c.slip = 0;
          glance = false;
          combat = null;
          swing = 0;
          ride = c;
          P.x = c.x;
          P.z = c.z;
          P.a = viewYaw = c.a;
          pitch = 0;
          notify('W S   throttle / reverse     A D   steer     SPACE   brake');
          tone(69, 0.7, 0.135, sfx('keys') ? 0.45 : 0);
        },
      });
  for (let l of loot)
    if (!P.taken.includes(l.id) && (l.lvl || 0) == (P.lvl || 0) && dist(l, P) < 1.95 && clearLine(P, l)) {
      let label =
        l.type == 'Rest'
          ? 'Rest 6 hours & save'
          : l.type == 'Armoury'
            ? P.gun
              ? 'Collect shells'
              : 'Take shotgun'
            : l.type;
      opts.push({
        label,
        d: dist(l, P),
        f: () => {
          if (l.type == 'Rest') {
            P.energy = 100;
            P.shelter = null;
            P.base = sites.indexOf(l.site);
            P.minutes += 360;
            P.hp = 100;
            weather = floor(rand() * 5);
            notify('Safe house saved   /   ' + timeString());
          } else {
            if (l.type == 'Armoury') {
              P.gun = P.useGun = true;
              P.ammo += l.site.kind == 'police' ? 10 : 5;
              notify('Shotgun equipped    /    Q   switch');
            }
            if (l.type == 'First aid') {
              P.med++;
              notify('First aid +1    /    H   heal');
            }
            if (l.type == 'Tonic') {
              P.hp = min(100, P.hp + 25);
              P.stam = 100;
              notify('Tonic   /   +25 health');
            }
            P.taken.push(l.id);
          }
          tone(630, 0.15, 0.08);
          save();
        },
      });
    }
  return opts.sort((a, b) => a.d - b.d)[0];
}
function leave() {
  if (abs(ride.v) > 4.5) return notify('Brake before getting out');
  glance = false;
  for (let i of [-1, 1, -1.6, 1.6, 0, pi]) {
    let a = ride.a + i,
      r = abs(i) > 1.4 && abs(i) < 2 ? 1.65 : 2.95,
      x = P.x + r * sin(a),
      z = P.z + r * cos(a);
    if (!collision(x, z, 0.32) && clearLine(P, { x, z }, ride)) {
      ride.v = 0;
      ride = null;
      P.x = x;
      P.z = z;
      viewYaw = P.a;
      return;
    }
  }
  notify('Both sides blocked. Move the car.');
}
/** The recorded melee blow for weapon `id` (see BLOWS in src/sounds.js); false if the clips are not loaded. */
function meleeSound(id) {
  let b = blowClips(id, rand());
  if (!sfx(b.clip, { rate: b.rate, vol: 0.95 })) return false;
  for (let [name, vol] of b.under) sfx(name, { rate: b.rate * (0.95 + rand() * 0.1), vol });
  return true;
}
/** Gore as a head comes off, and the body hitting the ground a moment later, panned to where it falls. */
function deathSound(q) {
  if (!AC || !clips.fall) return false;
  let t = AC.currentTime,
    pan = panTo(q),
    vol = cl(1.4 - dist(P, q) / 14, 0.25, 1);
  if (q.head && t > goreAt) {
    sfx('gore', { pan, vol, rate: 0.92 + rand() * 0.16 });
    goreAt = t + BLOWS.goreGap;
  }
  if (t > fallAt) {
    sfx('fall', { pan, vol: vol * 0.9, rate: 0.9 + rand() * 0.2, delay: BLOWS.fallDelay * (0.8 + rand() * 0.4) });
    fallAt = t + BLOWS.fallGap;
  }
  return true;
}
function hit(q, power) {
  q.hp -= power;
  q.angry = 15;
  q.stun = 0.48;
  if (q.hp <= 0) {
    P.kills++;
    q.fallSide = fallSide(q.a, angle(P, q));
    q.fallTwist = (rand() - 0.5) * 2 * COLLAPSE.twist;
    q.head = power > 1 || rand() < 0.64;
    if (q.head) chunkOff(q, true);
    splat(q, true);
    if (deathSound(q)) return;
  } else {
    if (!q.arm && (rand() < 0.56 || q.hp == 1)) {
      q.arm = rand() < 0.5 ? -1 : 1;
      chunkOff(q, false);
    }
    splat(q);
    if (clips.flesh) return;
  }
  noise(0.195, 0.32, 650);
  tone(85, 0.22, 0.125, 0, 28);
}
function shoot() {
  if (ride || swing > 0) return;
  let gun = P.useGun && P.ammo > 0;
  if (!gun && P.stam < 7) return;
  swing = gun ? 0.82 : 0.48;
  if (gun) {
    P.ammo--;
    recoil = 0.23;
    shake = 0.145;
    if (!sfx('gun', { rate: 0.95 + rand() * 0.1 })) {
      noise(0.53, 0.67, 1800);
      tone(127, 0.34, 0.35, 0, 31);
    }
  } else {
    P.stam -= 7;
    noise(0.17, 0.15, 430);
  }
  let victims = [];
  for (let q of zombies)
    if (q.hp > 0) {
      let d = dist(P, q),
        a = abs(wrap(angle(P, q) - P.a));
      if (d < (gun ? 90 : 9)) q.angry = 12;
      if (
        d < (gun ? 28 : 2.57) &&
        a < (gun ? 0.091 + 0.36 / d : 0.98) &&
        (!gun ||
          abs(pitch - atan2(height(q.x, q.z) + elev(q) - height(P.x, P.z) - elev(P) - 0.35, d)) <
            0.075 + 0.65 / d) &&
        clearLine(P, q)
      )
        victims.push(q);
    }
  victims
    .sort((a, b) => dist(a, P) - dist(b, P))
    .slice(0, gun ? 4 : 2)
    .forEach((q) => hit(q, gun ? 4 : 1));
  if (gun && !P.ammo) {
    P.useGun = false;
    notify('Out of shells   /   ' + kit[P.tool].name);
  }
}
function harm(n) {
  if (hurt > 0) return;
  P.hp = max(0, P.hp - n);
  hurt = 1.13;
  shake = 0.18;
  noise(0.27, 0.22, 610);
  tone(125, 0.32, 0.15, 0, 55);
  if (P.hp <= 0) {
    sfx('death');
    panelMode('dead');
  }
}
// Pathing for the dead: a flow field toward the player that leads round
// buildings, walls and parked cars. Boarded doors count as open ground here;
// collision and entryAI still stop the dead at the boards.
const navGrid = rectGrid(
  function* (x0, z0, x1, z1) {
    for (let i = floor(x0 / 32); i <= floor(x1 / 32); i++)
      for (let j = floor(z0 / 32); j <= floor(z1 / 32); j++)
        for (let b of blocks.get(i + j * 200) || []) if (!b.gate) yield b;
  },
  (x, z) => max(abs(x), abs(z)) > LIMIT,
);
const field = new FlowField({ blocked: navGrid });
let navCars = new Set(),
  navAge = 99;
/** Mark the cells under the parked cars near the player (oriented footprint plus clearance). */
function rasteriseCars(reach) {
  navCars.clear();
  let r = NAV.clearance,
    k = NAV.cell;
  for (let c of cars) {
    if (c == ride || abs(c.x - P.x) > reach || abs(c.z - P.z) > reach) continue;
    let ca = cos(c.a),
      sa = sin(c.a),
      e = 2.08 + r + k;
    for (let iz = floor((c.z - e) / k); iz <= floor((c.z + e) / k); iz++)
      for (let ix = floor((c.x - e) / k); ix <= floor((c.x + e) / k); ix++) {
        let u = (ix + 0.5) * k - c.x,
          v = (iz + 0.5) * k - c.z;
        if (abs(u * ca - v * sa) < 0.94 + r && abs(v * ca + u * sa) < 2.08 + r) navCars.add(ix * 65536 + iz);
      }
  }
}
/** Dynamic blocker for the field: the parked cars near the player. */
const carCell = (ix, iz) => navCars.has(ix * 65536 + iz);
/** Rebuild the field when the player has moved or it has gone stale, and only while something chases. */
function navUpdate(dt) {
  navAge += dt;
  if (navAge < NAV.minInterval) return;
  if (navAge < NAV.maxInterval && hypot(field.tx - P.x, field.tz - P.z) < NAV.moveThreshold) return;
  if (!zombies.some((q) => q.hp > 0 && (q.angry > 0 || q.siege) && dist(q, P) < NAV.radius * NAV.cell)) return;
  navAge = 0;
  rasteriseCars(NAV.radius * NAV.cell + 4);
  field.build(P.x, P.z, navCars.size ? carCell : null);
}
/** Waypoint toward the player for a chasing body, or null to head straight at them. */
function route(q, dt) {
  q.navT = (q.navT || 0) - dt;
  if (q.navT <= 0) {
    q.navT = 0.15 + rand() * 0.1;
    q.way = field.steer(q.x, q.z);
  }
  return q.way;
}
/**
 * Where a chasing body should walk to change floors toward the player, or null
 * when it is already on the player's floor or not in the player's building.
 */
function stairAim(q) {
  let ql = q.lvl || 0,
    pl = P.lvl || 0;
  if (ql && pl && q.ub !== P.ub) return null;
  let b = ql ? buildings[q.ub] : buildings[P.ub];
  if (!b?.stair) return null;
  let st = b.stair,
    [lx, lz] = toLocal(b, q.x, q.z),
    on = lx >= st.x0 - 0.1 && lx <= st.x1 + 0.1 && lz >= st.zt && lz <= st.zb;
  // Level flips halfway up; until off the run keep heading for the far end, or it presses into the stairwell side.
  if (ql === pl) return on ? toWorld(b, st.cx, pl ? st.zt - 0.7 : st.zb + 0.3) : null;
  if (!ql && roomAt(q) !== b) return null;
  if (!ql) return toWorld(b, st.cx, on ? st.zt - 0.7 : st.zb - 0.25);
  return toWorld(b, st.cx, on ? st.zb + 0.3 : st.zt + 0.2);
}
function think(dt) {
  navUpdate(dt);
  for (let q of zombies) {
    if (q.hp <= 0) {
      if (q.decay < 0.3 && q.kx) {
        travel(q, q.kx * dt, q.kz * dt, 0.21);
        q.kx *= exp(-5 * dt);
        q.kz *= exp(-5 * dt);
      }
      q.decay += dt;
      continue;
    }
    let d = dist(q, P);
    if (d > 83) continue;
    q.stun -= dt;
    q.bite = max(0, (q.bite || 0) - dt);
    q.angry -= dt;
    if (d < (ride ? 42 : moving ? 24 : 15)) q.angry = 9;
    if (q.kx || q.kz) {
      travel(q, q.kx * dt, q.kz * dt, 0.24);
      q.kx *= exp(-6 * dt);
      q.kz *= exp(-6 * dt);
      if (abs(q.kx) + abs(q.kz) < 0.05) q.kx = q.kz = 0;
    }
    let chase = q.angry > 0 || q.siege;
    let aim = chase && entryAI(q, dt);
    if (aim?.wait) continue;
    let target = (chase && stairAim(q)) || aim?.aim || (chase && !q.lvl && route(q, dt)) || P;
    if (!chase) q.way = null;
    q.a = chase
      ? q.a + cl(wrap(angle(q, target) - q.a), -dt * 2.4, dt * 2.4)
      : q.a + sin(clock * 0.59 + q.phase * 0.24) * dt * 0.3;
    let lastX = q.x,
      lastZ = q.z;
    if (q.stun > 0) continue;
    if (
      ride &&
      d < 2.55 &&
      abs(ride.v) > 3.4 &&
      abs((q.x - P.x) * cos(P.a) - (q.z - P.z) * sin(P.a)) < 1.21
    ) {
      hit(q, 5);
      ride.v *= 0.91;
      shake = 0.09;
      continue;
    }
    if (d < (ride ? 2.37 : 1.18) && abs(elev(q) - elev(P)) < 1.1 && clearLine(q, P, ride)) {
      if (!ride || abs(ride.v) < 2) {
        if (!q.bite && hurt <= 0) q.bite = 0.66;
        if (q.bite > 0.26 && q.bite < 0.42) {
          if (hurt <= 0) sfx('bite', { pan: panTo(q), rate: 0.9 + rand() * 0.2 });
          harm(ride ? 6 : 13);
        }
      }
      continue;
    }
    let a = q.a,
      speed = q.pace * (chase ? 1 : 0.42) * dt * (0.91 + 0.21 * sin(q.phase));
    if (q.detour > 0) {
      q.detour -= dt;
      a += q.side * 1.39;
    }
    let dx = sin(a),
      dz = cos(a);
    for (let b of zombies)
      if (b != q && b.hp > 0 && abs(q.x - b.x) < 0.64 && abs(q.z - b.z) < 0.64) {
        let r = dist(q, b);
        if (r < 0.62) {
          dx += (q.x - b.x) * 3;
          dz += (q.z - b.z) * 3;
        }
      }
    if (travel(q, dx * speed, dz * speed, 0.245)) {
      if (!(q.detour > 0)) {
        q.detour = q.way && !aim ? NAV.guidedDetour : 1.6;
        q.side = rand() < 0.5 ? -1 : 1;
      }
    }
    let old = q.phase;
    q.phase += (hypot(q.x - lastX, q.z - lastZ) * pi * 0.59) / q.stride;
    if (floor(old / pi) != floor(q.phase / pi) && d < 11) deadStep(q, d);
  }
}
// Stereo horror score and location sound. All sources are generated locally.
let AC,
  mixBus,
  noiseBuffer,
  engine,
  engineGain,
  rooms = [],
  fx = {},
  musicDelay,
  nextBeat = 0,
  beat = 0,
  heart = 0,
  ambience = 5,
  nextScuff = 0,
  stepSide = 1;
const defaults = { Music: 42, Weather: 63, Footsteps: 86, Dead: 78, Effects: 80 };
let levels = { ...defaults };
try {
  let saved = JSON.parse(localStorage.getItem('deadshire.mix.v2'));
  for (let k in defaults) if (Number.isFinite(saved?.[k])) levels[k] = cl(saved[k], 0, 100);
} catch {}
function applyLevels() {
  if (AC) {
    let t = AC.currentTime;
    for (let key in defaults) fx[key].gain.setTargetAtTime(levels[key] / 100, t, 0.04);
    mixBus.gain.setTargetAtTime(mute ? 0 : 0.75, t, 0.022);
  }
  try {
    localStorage.setItem('deadshire.mix.v2', JSON.stringify(levels));
  } catch {}
}
function stereo(dest, pan) {
  if (!pan || !AC.createStereoPanner) return dest;
  let p = AC.createStereoPanner();
  p.pan.value = cl(pan, -1, 1);
  p.connect(dest);
  return p;
}
function filter(type, freq, q = 0.7) {
  let f = AC.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  return f;
}
function gain(v, dest) {
  let g = AC.createGain();
  g.gain.value = v;
  g.connect(dest);
  return g;
}
// Recorded clips (0.6). Each one-shot returns false until decoded, so callers keep their synth sound.
let clips = {},
  beds = {},
  doorAt = 0,
  lastRoom = 'none',
  lastSpot = { x: 0, z: 0 },
  driveAt = BEDS.drivebyFirst,
  screamAt = 0,
  goreAt = 0,
  fallAt = 0,
  lastStep = {};
/** Decode every clip; each bed starts, silent, as soon as it is ready. */
function loadClips() {
  for (let [name, bytes] of Object.entries(CLIP_BYTES))
    AC.decodeAudioData(bytes.slice().buffer).then(
      (buf) => {
        clips[name] = buf;
        if (BED_NAMES.includes(name)) startBed(name);
      },
      () => {},
    );
}
function startBed(name) {
  let s = AC.createBufferSource(),
    info = CLIP_INFO[name],
    f = filter('lowpass', 16000),
    g = gain(0, f);
  f.connect(fx[SFX[name].bus]);
  s.buffer = clips[name];
  s.loop = true;
  s.loopStart = 0;
  s.loopEnd = info.samples / info.rate;
  s.connect(g);
  s.start(0, rand() * s.loopEnd);
  beds[name] = { g, f };
}
/**
 * Play a recorded clip once on its bus.
 * @param {string} name a key of SFX
 * @param {{vol?: number, pan?: number, sweep?: number, rate?: number, lowpass?: number, delay?: number}} [o]
 *   pan, and optionally sweep to another pan over the clip; lowpass in Hz muffles it
 * @returns {boolean} false if the clip is not ready
 */
/**
 * Play a recorded clip. `slot` plays one footfall of a packed footstep clip
 * (tools/prep-sfx.py 'steps'). Returns false if the clip is not loaded.
 */
function sfx(name, { vol = 1, pan = 0, sweep, rate = 1, lowpass = 0, delay = 0, slot = -1 } = {}) {
  if (!AC || !clips[name]) return false;
  let at = AC.currentTime + delay,
    s = AC.createBufferSource(),
    dest = fx[SFX[name].bus];
  if (lowpass) {
    let f = filter('lowpass', lowpass);
    f.connect(dest);
    dest = f;
  }
  if (AC.createStereoPanner) {
    let p = AC.createStereoPanner();
    p.pan.setValueAtTime(cl(pan, -1, 1), at);
    if (sweep !== undefined) p.pan.linearRampToValueAtTime(cl(sweep, -1, 1), at + clips[name].duration / rate);
    p.connect(dest);
    dest = p;
  }
  s.buffer = clips[name];
  s.playbackRate.value = rate;
  s.connect(gain(SFX[name].gain * vol, dest));
  let len = CLIP_INFO[name]?.slot;
  if (slot >= 0 && len) s.start(at, slot * len, len);
  else s.start(at);
  return true;
}
/** Distance to the nearest lit hearth among the furnished rooms, counting walls and floors as extra distance. */
function hearthDistance() {
  let here = roomAt(),
    best = Infinity;
  for (let b of interiors) {
    if (b.site || !(b.home || b.id % 3 != 0)) continue;
    let p = toWorld(b, 0, -(b.d / 2 - 0.18) + 0.5);
    best = min(best, dist(P, p) * (here === b && !P.lvl ? 1 : BEDS.fireWall));
  }
  return best;
}
function initSound() {
  if (AC) {
    AC.resume();
    return;
  }
  try {
    AC = new AudioContext();
    let limiter = AC.createDynamicsCompressor();
    limiter.threshold.value = -9;
    limiter.knee.value = 5;
    limiter.ratio.value = 10;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.16;
    limiter.connect(AC.destination);
    mixBus = gain(mute ? 0 : 0.75, limiter);
    for (let k in defaults) fx[k] = gain(levels[k] / 100, mixBus);
    let delay = AC.createDelay(2);
    delay.delayTime.value = 0.716;
    let echo = filter('lowpass', 840);
    delay.connect(echo);
    echo.connect(gain(0.36, delay));
    echo.connect(gain(0.42, fx.Music));
    musicDelay = delay;
    noiseBuffer = AC.createBuffer(1, AC.sampleRate * 7, AC.sampleRate);
    let d = noiseBuffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = rand() * 2 - 1;
    // Different phases of the same noise buffer let gusts move across the scene.
    for (let side of [-1, 1]) {
      for (let [key, hz, q] of [
        ['air', 390, 0.79],
        ['hiss', 1670, 0.79],
        ['rain', 4350, 0.48],
        ['gust', 257, 7],
      ]) {
        let s = AC.createBufferSource(),
          f = filter('bandpass', hz, q),
          g = gain(0.0001, stereo(fx.Weather, side * 0.78));
        s.buffer = noiseBuffer;
        s.loop = true;
        s.connect(f);
        f.connect(g);
        s.start(0, rand() * 6);
        rooms.push({ side, key, f, g });
      }
    }
    engine = AC.createOscillator();
    engine.type = 'triangle';
    engineGain = gain(0, fx.Effects);
    engine.connect(engineGain);
    engine.start();
    loadClips();
  } catch (err) {
    console.warn('Unable to start audio', err);
    if (AC) AC.close();
    AC = null;
    rooms = [];
  }
}
// One-shot filtered noise with an independent offset, attack and tail.
function burst(at, duration, amp, freq, pan, bus, q = 0.95, rise = 0.006, type = 'bandpass') {
  if (!AC) return;
  let s = AC.createBufferSource(),
    f = filter(type, freq, q),
    g = gain(0, stereo(fx[bus], pan));
  s.buffer = noiseBuffer;
  s.connect(f);
  f.connect(g);
  g.gain.setValueAtTime(0.00001, at);
  g.gain.linearRampToValueAtTime(amp, at + rise);
  g.gain.exponentialRampToValueAtTime(0.00001, at + duration);
  s.start(at, rand() * (7 - duration));
  s.stop(at + duration + 0.002);
}
function pitchVoice(at, freq, end, len, vol, pan, bus, type = 'sine', attack = 0.008) {
  let s = AC.createOscillator(),
    g = gain(0, stereo(fx[bus], pan));
  s.type = type;
  s.frequency.setValueAtTime(freq, at);
  s.frequency.exponentialRampToValueAtTime(end, at + len);
  s.connect(g);
  g.gain.setValueAtTime(0.00001, at);
  g.gain.linearRampToValueAtTime(vol, at + attack);
  g.gain.exponentialRampToValueAtTime(0.00001, at + len);
  s.start(at);
  s.stop(at + len + 0.02);
}
function tone(freq, len, vol, delay = 0, to = freq, type = 'sine') {
  if (AC)
    pitchVoice(AC.currentTime + delay, freq, to, len, vol, 0, 'Effects', type, min(0.1, len * 0.2));
}
function noise(len, vol, freq) {
  if (AC) burst(AC.currentTime, len, vol, freq, 0, 'Effects', 0.71, 0.002, 'lowpass');
}
function surface(o) {
  let house = roomAt(o);
  if (house) return house.site?.kind == 'pub' || (!house.site && !house.shop) ? 'boards' : 'tile';
  let townRoad = town(o.x, o.z),
    spacing = townRoad ? 64 : 640;
  let lane = min(abs(o.x - round(o.x / spacing) * spacing), abs(o.z - round(o.z / spacing) * spacing));
  return lane < (townRoad ? 6.6 : 4.2) ? 'road' : forest(o.x, o.z) ? 'leaves' : 'grass';
}
function foot(at, ground, running, pan, scale = 1, drag = false) {
  if (!AC) return;
  let wood = ground == 'boards',
    stone = ground == 'tile',
    road = ground == 'road',
    leaves = ground == 'leaves';
  let v = scale * (0.82 + 0.29 * rand()) * (running ? 1.24 : 1),
    p = 0.92 + 0.16 * rand(),
    bus = drag ? 'Dead' : 'Footsteps';
  if (!drag && stepClip(at, ground, running, pan, v)) {
    if (road && wet > 0.08) burst(at + 0.036, 0.31, 0.23 * v * wet, 3500, pan, bus, 0.95, 0.025);
    return;
  }
  let hz = wood ? 111 : stone ? 154 : road ? 127 : 80;
  pitchVoice(at, hz * p, hz * 0.52, 0.152, v * (wood ? 0.17 : 0.113), pan, bus, 'sine', 0.004);
  burst(at, 0.16, 0.79 * v, (stone ? 605 : wood ? 340 : road ? 480 : 245) * p, pan, bus, 0.72, 0.003);
  burst(at + 0.015, 0.1, 0.19 * v, (stone ? 3700 : road ? 2380 : 1200) * p, pan, bus, 0.82, 0.002);
  if (wood) {
    pitchVoice(at, 203 * p, 191 * p, 0.255, 0.06 * v, pan, bus);
    pitchVoice(at, 317 * p, 310 * p, 0.16, 0.024 * v, pan, bus);
    if (rand() < 0.17)
      pitchVoice(at + 0.11, 358 * p, 503 * p, 0.39, 0.023 * v, pan, bus, 'triangle', 0.061);
  }
  if (stone) {
    burst(at + 0.065, 0.37, 0.15 * v, 1120, -pan, bus, 1.2);
    pitchVoice(at + 0.052, 322, 286, 0.19, 0.026 * v, pan, bus);
  }
  let scuff = at + (drag ? 0.14 : 0.055) + rand() * 0.025;
  burst(scuff, drag ? 0.51 : 0.198, (drag ? 0.23 : 0.125) * v, road ? 1620 : 740, pan, bus, 1.1, 0.022);
  if (leaves || ground == 'grass') {
    burst(scuff, 0.28, 0.12 * v, 2400, pan, bus, 1, 0.034);
    for (let j = 0; j < (leaves ? 9 : 4); j++)
      burst(
        at + rand() * 0.166,
        0.047 + rand() * 0.065,
        (leaves ? 0.14 : 0.075) * v,
        1180 + rand() * 3700,
        pan,
        bus,
        1.3,
        0.002,
      );
  } else if (road && wet > 0.08) {
    burst(at + 0.036, 0.31, 0.23 * v * wet, 3500, pan, bus, 0.95, 0.025);
    for (let j = 0; j < 5; j++)
      burst(scuff + rand() * 0.084, 0.045, 0.08 * wet * v, 1700 + rand() * 4200, pan, bus, 1.3, 0.002);
  }
}
/** One recorded footfall of yours (STEPS in src/sounds.js); false if the clips are not loaded. */
function stepClip(at, ground, running, pan, v) {
  let probe = stepPick(ground, running, 1, -1, 0).clip,
    info = CLIP_INFO[probe];
  if (!clips[probe] || !info) return false;
  let p = stepPick(ground, running, info.count, lastStep[probe] ?? -1, rand());
  lastStep[p.clip] = p.slot;
  return sfx(p.clip, { slot: p.slot, rate: p.rate, vol: p.vol * v, pan, delay: max(0, at - AC.currentTime) });
}
const panTo = (q) => -sin(angle(P, q) - viewYaw);
function deadStep(q, d) {
  if (!AC || mode != 'play' || d > 10 || AC.currentTime < nextScuff || ride) return;
  nextScuff = AC.currentTime + 0.073;
  foot(AC.currentTime, surface(q), false, panTo(q), cl(0.69 / (0.68 + d * 0.43), 0.07, 0.63), true);
}
function moan(at, d, pan) {
  let freq = 65 + rand() * 35,
    len = 1.16 + rand() * 1.19;
  let g = gain(0.00001, stereo(fx.Dead, pan)),
    v = cl(0.57 / (1 + d * 0.52), 0.043, 0.32);
  g.gain.setValueAtTime(0.00001, at);
  g.gain.linearRampToValueAtTime(v, at + 0.21);
  g.gain.linearRampToValueAtTime(v * 0.48, at + len * 0.64);
  g.gain.exponentialRampToValueAtTime(0.00001, at + len);
  // Resonances of a slack, open mouth.
  let bands = [
    [412, 4, 0.86],
    [890, 5, 0.62],
    [2120, 3, 0.17],
  ].map(([f, q, a]) => {
    let b = filter('bandpass', f, q);
    b.frequency.setValueAtTime(f, at);
    b.frequency.linearRampToValueAtTime(f * 0.72, at + len);
    b.connect(gain(a, g));
    return b;
  });
  for (let k of [1, 0.517]) {
    let osc = AC.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq * k, at);
    for (let j = 1; j <= 22; j++)
      osc.frequency.linearRampToValueAtTime(
        freq * k * (1 - (0.35 * j) / 22 + rand() * 0.071),
        at + (len * j) / 22,
      );
    for (let b of bands) osc.connect(b);
    osc.start(at);
    osc.stop(at + len);
  }
  burst(at, len, 0.49 * v, 595, pan, 'Dead', 1.2, 0.18);
  burst(at + len * 0.49, 0.81, 0.21 * v, 1500, pan, 'Dead', 1.36, 0.07);
}
// 56 BPM. Suspended chords unfold over a slow, slightly detuned bass line.
const beatLen = 60 / 56,
  notes = [
    [38, 45, 52, 53],
    [38, 45, 48, 52],
    [34, 41, 45, 50],
    [33, 40, 46, 52],
    [38, 45, 50, 53],
    [29, 41, 48, 52],
    [31, 38, 45, 50],
    [33, 40, 46, 49],
  ];
function synth(at, midi, len, amp, pan, dark = 0, attack = 1.6) {
  let hz = 440 * 2 ** ((midi - 69) / 12),
    f = filter('lowpass', dark ? 184 : 485, 1.1);
  f.frequency.setValueAtTime(dark ? 146 : 330, at);
  f.frequency.linearRampToValueAtTime(dark ? 305 : 775, at + attack);
  f.frequency.exponentialRampToValueAtTime(dark ? 89 : 212, at + len);
  let g = gain(0, stereo(fx.Music, pan));
  f.connect(g);
  if (!dark) g.connect(gain(0.53, musicDelay));
  g.gain.setValueAtTime(0.00001, at);
  g.gain.linearRampToValueAtTime(amp, at + attack);
  g.gain.linearRampToValueAtTime(amp * 0.63, at + len * 0.67);
  g.gain.exponentialRampToValueAtTime(0.00001, at + len);
  for (let i of [-1, 1]) {
    let o = AC.createOscillator();
    o.type = i < 0 ? 'triangle' : dark ? 'sine' : 'sawtooth';
    o.frequency.value = hz;
    o.detune.setValueAtTime(i * (dark ? 2 : 5), at);
    o.detune.linearRampToValueAtTime(i * (dark ? 5 : 9), at + len);
    o.connect(f);
    o.start(at);
    o.stop(at + len + 0.04);
  }
}
function score(at, index, night) {
  let n = floor(index / 4) % 8,
    j = index % 4,
    [root, a, b, c] = notes[n];
  if (!j) {
    synth(at, root, beatLen * 5.8, 0.116, 0, 1, 0.71);
    synth(at + 0.08, a, beatLen * 6, 0.034, -0.64);
    synth(at + 0.12, b, beatLen * 5.7, 0.032, 0.54);
    synth(at + 0.21, c, beatLen * 5.5, night ? 0.031 : 0.022, 0.27);
  }
  if (j == 2 && n % 2 == 0) synth(at, c + 12, 3.75, 0.015, -0.37, 0, 0.22);
  if (j == 3 && n % 4 == 1) synth(at, b + 12, 3.68, 0.013, 0.45, 0, 0.17);
  if (night || n > 4) synth(at, root + 12, 0.81, 0.028, 0.17, 1, 0.058);
}
function atmosphere(t, cover, trees, wetness, night) {
  for (let { side, key, f, g } of rooms) {
    let phase = t * 0.49 + side * 0.7;
    let gust = cl(0.48 + 0.24 * sin(phase) + 0.15 * sin(0.33 * phase + side) + 0.11 * sin(phase * 2.84));
    let air = 1 + wetness * 0.39 + night * 0.13;
    let a =
      key == 'air'
        ? (0.063 + 0.14 * gust) * air
        : key == 'hiss'
          ? (trees ? 0.056 : 0.018) * (0.4 + gust)
          : key == 'gust'
            ? 0.047 * gust * air
            : 0.084 * wetness * (beds.rain ? 0.3 : 1);
    let hz =
      key == 'air'
        ? 260 + gust * 300
        : key == 'hiss'
          ? 1080 + gust * 1340
          : key == 'gust'
            ? 220 + gust * 92
            : 3860;
    f.frequency.setTargetAtTime(hz * (cover ? 0.57 : 1), t, 0.28);
    g.gain.setTargetAtTime(a * (cover ? (key == 'rain' ? 0.38 : 0.21) : 1), t, 0.39);
  }
}
function audio(dt) {
  if (!AC) return;
  let t = AC.currentTime,
    active = mode == 'play',
    night = P.minutes % 1440 > 1130 || P.minutes % 1440 < 385;
  let cover = !!ride || roomAt();
  engineGain.gain.setTargetAtTime(ride && active ? 0.21 : 0, t, 0.09);
  engine.frequency.setTargetAtTime(43 + abs(ride?.v || 0) * 3.3, t, 0.08);
  atmosphere(t, cover, forest(P.x, P.z) && !town(P.x, P.z), wet, night);
  if (BED_NAMES.some((n) => beds[n])) {
    let title = mode == 'title',
      lv = bedLevels({
        title,
        night,
        indoor: !!cover,
        town: town(P.x, P.z),
        wet,
        hp: P.hp,
        dead: zombies.filter((q) => q.hp > 0).map((q) => dist(P, q)),
        fire: hearthDistance(),
      });
    for (let n of BED_NAMES)
      if (beds[n]) beds[n].g.gain.setTargetAtTime(lv[n] * SFX[n].gain * (active || title ? 1 : 0.3), t, n == 'horde' ? 0.4 : 0.8);
    beds.horde?.f.frequency.setTargetAtTime(cover ? 700 : 16000, t, 0.3);
    beds.rain?.f.frequency.setTargetAtTime(cover ? 900 : 16000, t, 0.3);
  }
  if (!active) return;
  // A front door creaks as you walk through it (not on a teleport, a car or upstairs).
  let here = ride ? 'car' : roomAt();
  if (here !== lastRoom) {
    if (here != 'car' && lastRoom != 'car' && lastRoom != 'none' && dist(P, lastSpot) < 3 && !P.lvl && t > doorAt) {
      sfx('door', { rate: 0.9 + rand() * 0.2, vol: 0.85 });
      doorAt = t + BEDS.doorGap;
    }
    lastRoom = here;
  }
  lastSpot = { x: P.x, z: P.z };
  // Now and then a car passes somewhere out in the fog.
  if ((driveAt -= dt) < 0) {
    driveAt = BEDS.drivebyEvery * (0.5 + rand());
    if (!cover && !town(P.x, P.z)) {
      let side = rand() < 0.5 ? -1 : 1;
      sfx('driveby', { pan: -0.9 * side, sweep: 0.9 * side, lowpass: 1300, vol: 0.6 + rand() * 0.4, rate: 0.9 + rand() * 0.15 });
    }
  }
  if (nextBeat < t - 0.1) nextBeat = t + 0.05;
  while (nextBeat < t + 0.29) {
    score(nextBeat, beat++, night);
    nextBeat += beatLen;
  }
  if (t > heart && P.hp < 36) {
    tone(56, 0.29, 0.28);
    tone(58, 0.29, 0.19, 0.33);
    heart = t + 1.32;
  }
  if ((groan -= dt) < 0) {
    let target = null,
      closest = 16;
    for (let q of zombies)
      if (q.hp > 0 && dist(P, q) < closest) {
        target = q;
        closest = dist(P, q);
      }
    groan = 2.6 + rand() * 4.2;
    if (target) {
      let voice = rand() < 0.5 ? 'groan' : 'moan',
        d = closest * (cover ? 1.7 : 1);
      if (
        rand() > BEDS.moanClips ||
        !sfx(voice, { pan: panTo(target), vol: cl(1.5 / (1 + d * 0.35), 0.05, 1), rate: 0.8 + rand() * 0.3, lowpass: cover ? 900 : 0 })
      )
        moan(t, d, panTo(target));
    }
  }
  if ((ambience -= dt) < 0) {
    ambience = 6 + rand() * 14;
    if (!cover) {
      let pan = rand() * 1.8 - 0.9;
      if (night) {
        pitchVoice(t, 379, 288, 0.83, 0.027, pan, 'Weather', 'sine', 0.17);
        pitchVoice(t + 0.81, 302, 289, 1.61, 0.019, pan, 'Weather', 'sine', 0.23);
      } else
        for (let i = 0; i < 2; i++) {
          burst(t + i * 0.61, 0.57, 0.045, 962, pan, 'Weather', 3, 0.064);
          pitchVoice(t + i * 0.61, 433, 295, 0.49, 0.014, pan, 'Weather', 'triangle', 0.074);
        }
    }
  }
}
function mixer() {
  let adjust = (k, val) => {
    levels[k] = round(cl(val, 0, 100));
    applyLevels();
    if (AC && !mute) {
      let t = AC.currentTime + 0.08;
      if (k == 'Footsteps') foot(t, surface(P), false, 0.1);
      if (k == 'Dead') moan(t, 3, 0.35);
      if (k == 'Music') synth(t, 38, 2, 0.13, 0, 1, 0.24);
      if (k == 'Effects') tone(370, 0.43, 0.12, 0.08);
    }
  };
  let [x, w] = basePanel('Sound levels', 'Changes are saved on this device');
  buttons[buttons.length - 1].fn = () => (mode = 'pause');
  Object.keys(defaults).forEach((key, i) => {
    let y = 214 + i * 70,
      u = x + w * 0.37,
      v = w * 0.38;
    txt(key, x + 34, y, 30, paper, 'poster');
    button(
      u - 60,
      y - 22,
      45,
      44,
      '−',
      () => {
        adjust(key, levels[key] - 10);
      },
      false,
      true,
    );
    fill(u, y - 7, v, 14, '#323334');
    fill(u, y - 7, (v * levels[key]) / 100, 14, amber);
    buttons.push({
      x: u,
      y: y - 24,
      w: v,
      h: 48,
      fn: (a) => {
        adjust(key, (100 * (a - u)) / v);
      },
    });
    button(
      u + v + 14,
      y - 22,
      45,
      44,
      '+',
      () => {
        adjust(key, levels[key] + 10);
      },
      false,
      true,
    );
    txt(levels[key] + '%', x + w - 33, y, 17, paper, mono, 'right');
  });
  button(
    x + 33,
    566,
    w * 0.42,
    57,
    mute ? 'Unmute all' : 'Mute all',
    () => {
      mute = !mute;
      applyLevels();
    },
    mute,
  );
  button(x + w * 0.52, 566, w * 0.42, 57, 'Reset sound', () => {
    mute = false;
    levels = { ...defaults };
    applyLevels();
  });
}

function respawn() {
  if (assault) {
    restartSiege();
    play();
    return;
  }
  let b = P.shelter != null ? buildings[P.shelter] : sites[P.base];
  P.energy = 100;
  combat = null;
  swing = 0;
  impactFreeze = 0;
  ride = null;
  P.x = b.x;
  P.z = b.z;
  P.lvl = 0;
  P.ub = undefined;
  P.hp = 100;
  P.stam = 100;
  P.med = max(1, P.med);
  P.energy = max(55, P.energy);
  P.minutes += 180;
  P.a = viewYaw = b.s == 1 ? 0 : pi;
  zombies = [];
  taskTimer = 0;
  taskHorde = false;
  hurt = 0;
  pitch = 0;
  save();
  play();
}
function update(dt) {
  actionCD = max(0, actionCD - dt);
  tapFlash = max(0, tapFlash - dt);
  if (impactFreeze > 0) {
    impactFreeze -= dt;
    return;
  }
  hitStamp = max(0, hitStamp - dt);
  P.energy = max(0, P.energy - dt * (moving ? 0.155 : 0.055));
  if (P.energy < 1 && P.hp > 19) P.hp = max(19, P.hp - dt * 0.31);
  siege(dt);
  if (mode !== 'play') return;
  clock += dt;
  P.minutes += dt * 1.65;
  if ((weatherTime -= dt) <= 0) {
    weather = (weather + 1 + floor(rand() * 4)) % 5;
    weatherTime = 85 + rand() * 115;
    notify('Weather   /   ' + weathers[weather]);
  }
  wet = mix(wet, weather == 1 || weather == 3 ? 1 : 0, dt * 0.28);
  lightning = max(0, lightning - dt * 1.9);
  if (weather == 3 && rand() < dt * 0.09) {
    lightning = 0.83;
    if (!sfx('thunder', { vol: 0.7 + rand() * 0.3, rate: 0.85 + rand() * 0.2, lowpass: roomAt() || ride ? 700 : 0 })) {
      noise(2.7, 0.71, 140);
      tone(46, 2.48, 0.41, 0, 22);
    }
  }
  swing = max(0, swing - dt);
  resolveBlow(dt);
  hurt = max(0, hurt - dt);
  recoil = max(0, recoil - dt);
  shake = max(0, shake - dt);
  toastTime -= dt;
  broadcasts();
  let f = cl(
    (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) + (touch.f || 0),
    -1,
    1,
  );
  let l = cl((keys.KeyA ? 1 : 0) - (keys.KeyD ? 1 : 0) + (touch.l || 0), -1, 1);
  if (ride) {
    moving = walking = false;
    drive(ride, f, l, dt);
  } else {
    P.a += dt * 2.16 * ((keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0));
    viewYaw = P.a;
    let n = hypot(f, l);
    walking = n > 0.05;
    moving =
      walking && (keys.ShiftLeft || keys.ShiftRight || touch.sprint) && P.stam > 1 && P.energy > 0;
    let v = ((moving ? 6.8 : 3.68) * dt) / max(1, n);
    let x0 = P.x,
      z0 = P.z;
    travel(P, (sin(P.a) * f + cos(P.a) * l) * v, (cos(P.a) * f - sin(P.a) * l) * v);
    P.stam = cl(P.stam + (moving ? -13 : swing > 0 ? 3 : P.energy > 15 ? 19 : 9) * dt, 0, 100);
    let travelled = hypot(P.x - x0, P.z - z0);
    walking = travelled > 0.00001;
    if (walking) {
      let a = floor(step / pi);
      step += (travelled * pi) / (moving ? 1.82 : 1.51);
      if (floor(step / pi) != a && AC) {
        stepSide *= -1;
        foot(AC.currentTime, surface(P), moving, stepSide * 0.12);
      }
    }
    if (attackHeld || keys.Space) strike();
  }
  populate();
  think(dt);
  bubbles(dt);
  updateJob(dt);
  escort(dt);
  interaction = lookForAction();
  if ((autoTime -= dt) < 0 && P.hp > 0) {
    save();
    autoTime = 16;
  }
}
let dyn = null,
  held = null;
function rewrite(old, parent) {
  let n = buf.length;
  if (!old || old.geometry.attributes.position.data.array.length < n) {
    if (old) {
      parent.remove(old);
      old.geometry.dispose();
    }
    buf.length = max(9000, Math.ceil((n * 1.45) / 9) * 9);
    buf.fill(0, n);
    old = mesh(true);
    parent.add(old);
  } else {
    let data = old.geometry.attributes.position.data;
    data.array.set(buf);
    data.clearUpdateRanges();
    data.addUpdateRange(0, n);
    data.needsUpdate = true;
    buf = [];
    origin();
  }
  old.geometry.setDrawRange(0, n / 9);
  return old;
}
function hand() {
  origin();
  if (P.useGun) {
    tube([0.23, -0.25, -0.23], [0.168, -0.16, -0.7], 0.066, 0.046, 0x683a22, wood);
    for (let i of [-1, 1])
      tube(
        [0.178 + i * 0.022, -0.134, -0.41],
        [0.123 + i * 0.022, -0.066, -1.15],
        0.024,
        0.016,
        0x424247,
        rough,
        7,
      );
    tube([-0.22, -0.38, -0.22], [0.124, -0.193, -0.63], 0.096, 0.059, 0x34403a, rough);
    box(0.132, -0.213, -0.65, 0.118, 0.086, 0.131, 0xb98861, rough);
  } else {
    gripModel();
  }
  held = rewrite(held, cam);
  held.visible = true;
  held.layers.set(1);
  held.frustumCulled = false;
  // 0.7: the weapon trails your turns on a spring and bobs with your steps (src/feel.js).
  let dt = cl(clock - handFeel.at, 0, 0.1),
    turn = wrap(viewYaw - handFeel.yaw),
    tilt = pitch - handFeel.pitch,
    weight = P.useGun ? 0.55 : cl((kit[P.tool].time - kit[1].time) / (kit[4].time - kit[1].time));
  handFeel.at = clock;
  handFeel.yaw = viewYaw;
  handFeel.pitch = pitch;
  // A snap turn (respawn, teleport, car exit) is not a swing of the arms.
  if (abs(turn) > 0.6) turn = tilt = 0;
  sway(handFeel.s, turn, tilt, dt, weight);
  let pose = arcPose(),
    b = bob(step, walking, moving, clock, P.stam),
    lagX = handFeel.s.x,
    lagY = handFeel.s.y;
  held.rotation.set(
    (P.useGun ? recoil * 0.8 : pose.pitch) - lagY * 1.4,
    // The head is the heavy end: it trails furthest, so the weapon turns and tips against the turn.
    pose.yaw - lagX * 1.6,
    pose.roll + tapFlash * 0.92 - lagX * 2.2 + b.x * 1.2,
  );
  held.position.set(b.x + lagX, -0.02 + b.y + lagY + pose.drop - (moving ? 0.035 : 0), recoil * 0.33 + pose.push);
}
const handFeel = { s: swayState(), at: 0, yaw: 0, pitch: 0 };
scene.add(cam);
const hero = {
  x: 3.31,
  z: 2.08,
  a: -0.55,
  hp: 3,
  phase: 0,
  body: 0x907868,
  trouser: 0x39353a,
  kind: 0,
  lag: 1,
  hair: 1,
  tilt: -0.012,
  scale: 1.02,
  stun: 0,
  angry: 2,
};
function drawWorld(title) {
  let hour = (P.minutes / 60) % 24,
    day = title ? 0.63 : cl(0.5 + sin(((hour - 6) * pi) / 12) * 1.32),
    evening = 1 - abs(day - 0.5) * 2;
  let deep = forest(P.x, P.z) && !town(P.x, P.z),
    fog = weather == 2 ? 0.56 : weather == 3 ? 0.69 : weather == 1 ? 0.79 : 1;
  // PS1 look: close fog hides the edge of the world, as in Silent Hill.
  let radius = title
    ? 62
    : (town(P.x, P.z) ? 58 : deep ? 46 : 78) * fog * (deep ? 0.6 + 0.4 * day : 0.75 + 0.25 * day);
  let w = title ? 0.59 : wet;
  U.sun.value = day * (1 - w * 0.22);
  U.clock.value = clock + menuTime;
  U.wet.value = w;
  U.reach.value = radius;
  U.storm.value = lightning;
  U.mist.value.set(
    0.095 + day * 0.5 + evening * 0.22,
    0.13 + day * 0.482 + evening * 0.056,
    0.185 + day * 0.435 - evening * 0.046,
  );
  U.torch.value = title ? 0.41 : P.torch || ride ? 1 : 0;
  U.flash.value = recoil > 0.135 ? 1.8 : 0;
  let a = viewYaw;
  if (title) {
    hero.x = 1.85 + cl(cam.aspect / 1.77, 0.62, 1.15) * 1.1;
    hero.z = 2.57;
    hero.a = -0.62;
    cam.position.set(1.85 + 0.1 * sin(menuTime * 0.24), 1.43, 4.14);
    a = pi + 0.037 * sin(menuTime * 0.17);
    cam.rotation.set(-0.037, pi + a, 0, 'YXZ');
  } else if (ride) {
    carCam(a);
  } else {
    cam.position.set(
      P.x,
      height(P.x, P.z) + elev(P) + 1.59 + (walking ? 0.038 * sin(step * 2) : 0.006 * sin(clock * 2.1)),
      P.z,
    );
    cam.rotation.set(
      pitch + shake * (rand() - 0.42) * 0.22 + recoil * 0.21,
      pi + a,
      (rand() - 0.5) * shake * 0.18,
      'YXZ',
    );
  }
  sky.position.copy(cam.position);
  let o = goal();
  U.lamp.value.set(o?.x || 0, 1, o?.z || 0);
  stream(cam.position.x, cam.position.z, radius);
  nearbyRooms();
  for (let c of cars) {
    if (dist(c, P) < radius + 5) drawCar(c);
    if (c.m) c.m.visible = dist(c, P) < radius + 5;
  }
  fittings();
  if (title) {
    hero.phase = menuTime * 0.67;
    undead(hero);
    for (let [x, z] of [
      [-0.18, -5],
      [1, -10],
      [4, -16],
      [-2.8, -22],
    ])
      undead(
        {
          ...hero,
          x,
          z,
          a: 0.31,
          scale: 0.99,
          hair: abs(z) % 5,
          kind: abs(z) % 8,
          phase: menuTime * 0.7 + x,
        },
        false,
      );
    origin();
    flat(2, 0.056, -0.4, 3.7, 5, blood);
  } else {
    drawCompanion();
    // Reject actors outside the view before constructing their articulated geometry.
    let ax = sin(a),
      az = cos(a),
      halfWidth = cam.aspect * 0.69;
    for (let q of zombies) {
      let u = q.x - cam.position.x,
        v = q.z - cam.position.z,
        forward = ax * u + az * v;
      if (
        abs(pitch) < 0.65 &&
        (forward < -2 || abs(az * u - ax * v) > max(0, forward) * halfWidth * 1.52 + 3)
      )
        continue;
      let d = dist(P, q);
      if (d < radius && d > 0.32) undead(q, d > 15);
    }
    for (let b of limbs) {
      origin(b.x, b.y, b.z, b.r);
      if (b.head) {
        skull(0, 0, 0, b.r * 0.3, 0.8, 0, b.style, b.kind, true);
      } else {
        tube([-0.21, -0.016, 0.01], [0.21, 0, 0], 0.096, 0.055, skin, wound);
        tube([0.19, 0, 0], [0.36, 0.029, 0.04], 0.066, 0.033, skin, wound);
      }
    }
    for (let [x, z, r, turn, born, y] of stains) {
      if (abs(x - P.x) > radius || abs(z - P.z) > radius) continue;
      let k = r * spread(clock - born, GORE.stainGrow);
      // Stack them a hair apart so overlapping splatters do not flicker.
      origin(x, y + 0.06 + (r % 0.01), z, turn);
      flat(0, 0, 0, k, k * 1.3, blood, bloodTint(clock - born));
    }
    // Drops are drawn as short streaks along their flight.
    for (let b of bits) {
      let sp = hypot(b.vx, b.vy, b.vz),
        len = max(b.r * 1.6, sp * GORE.streak),
        k = len / max(0.001, sp);
      origin(b.x, b.y, b.z);
      tube([0, 0, 0], [-b.vx * k, -b.vy * k, -b.vz * k], b.r, b.r * 0.55, b.c, 0, 3);
    }
    for (let l of loot) {
      if (P.taken.includes(l.id) || dist(l, P) > 49) continue;
      origin(l.x, height(l.x, l.z) + elev(l) + 0.08, l.z, l.site?.s < 0 ? pi : 0);
      let r = l.type == 'Rest',
        g = l.type == 'Armoury';
      box(0, 0, 0, r ? 1.2 : 0.65, g ? 1.53 : 0.51, 0.54, r ? 0x4c644e : g ? 0x384044 : 0xa24332, rough);
      panel(0, 0.09, 0.28, r ? 1 : 0.51, 0.29, r ? safeTex : g ? armTex : cross + 256);
      flat(0, g ? 1.54 : 0.52, 0, 0.45, 0.38, r ? safeTex : g ? armTex : cross + 256);
    }
    if (o && o !== home) {
      origin(o.x, 0.04, o.z, o.s < 0 ? pi : 0);
      box(0, 0, 0, 0.86, 0.78, 0.68, 0x604135, wood);
      box(0, 0.78, 0, 0.54, 0.3, 0.34, 0x34362f, rough);
      panel(0, 0.81, 0.18, 0.49, 0.21, radioTex + 256);
      box(-0.16, 1, 0, 0.025, 0.52, 0.02, 0x292222);
      box(0.22, 0.94, 0.18, 0.04, 0.04, 0.02, 0xffcc65, 256);
    }
  }
  dyn = rewrite(dyn, scene);
  if (!title && !ride) hand();
  else if (held) held.visible = false;
  drawLit();
}
function resize() {
  let a = innerWidth / innerHeight,
    h = PICTURE[quality].height;
  R.setSize(round(h * a), h, false);
  U.snap.value.set(round(h * a) / 2, h / 2);
  cam.aspect = a;
  cam.updateProjectionMatrix();
  H.height = 720;
  H.width = round(720 * a);
}
resize();
$('load').style.display = 'none';
let W = H.width,
  Y = 720,
  MX = -1,
  MY = -1,
  logo = document.createElement('canvas');
const paper = '#f1e7ce',
  red = '#ec4937',
  amber = '#f2b15e',
  dim = '#b3b0a6',
  black = '#0c0d0ef2',
  mono = 'tape,monospace';
function txt(str, x, y, size = 18, c = paper, font = mono, align = 'left', limit = 1500) {
  G.fillStyle = c;
  G.font = size + 'px ' + font;
  G.textAlign = align;
  G.textBaseline = 'middle';
  G.fillText(str, x, y, limit);
}
function fill(x, y, w, h, c) {
  G.fillStyle = c;
  G.fillRect(x, y, w, h);
}
function stroke(x, y, w, h, c, k = 1) {
  G.strokeStyle = c;
  G.lineWidth = k;
  G.strokeRect(x, y, w, h);
}
function path(ps, c, k = 1, fill = false) {
  G.beginPath();
  for (let [x, y] of ps) G.lineTo(x, y);
  G.strokeStyle = G.fillStyle = c;
  G.lineWidth = k;
  if (fill) G.fill();
  else G.stroke();
}
function disc(x, y, r, c) {
  G.fillStyle = c;
  G.beginPath();
  G.arc(x, y, r, 0, 2 * pi);
  G.fill();
}
function multiline(s, x, y, w, size, c = paper) {
  let row = '';
  G.font = size + 'px ' + mono;
  for (let t of s.split(' ')) {
    if (G.measureText(row + t).width > w) {
      txt(row, x, y, size, c);
      y += size * 1.5;
      row = '';
    }
    row += t + ' ';
  }
  txt(row, x, y, size, c);
  return y + size * 1.5;
}
function buildLogo() {
  logo.width = 1090;
  logo.height = 320;
  let g = logo.getContext('2d', { willReadFrequently: true });
  g.transform(1, -0.036, -0.055, 1, 25, 44);
  g.font = '328px poster';
  g.fillStyle = '#59130f';
  g.fillText('DEADSHIRE', 0, 262, 1040);
  g.fillStyle = '#dd3728';
  g.fillText('DEADSHIRE', 0, 253, 1040);
  for (let j = 0; j < 140; j++) {
    let x = rand() * 1025,
      y = 224 + rand() * 30;
    if (g.getImageData(x + 15, y + 42 - x * 0.036, 1, 1).data[3] > 0) {
      g.fillRect(x, y, 1 + rand() * 4, rand() * 53);
    }
  }
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 23000; i++) {
    g.fillStyle = 'rgba(0,0,0,' + rand() * 0.95 + ')';
    g.fillRect(rand() * 1080, rand() * 275, rand() ** 7 * 10 + 1, rand() * 3);
  }
  for (let i = 0; i < 71; i++) g.fillRect(rand() * 950, rand() * 265, rand() * 169, rand() * 2);
}
function button(x, y, w, h, label, fn, hot = false, small = false) {
  let hover = MX >= x && MY >= y && MX < x + w && MY < y + h;
  fill(x, y, w, h, hover ? paper : hot ? '#c63226' : '#201f1cf2');
  if (!hot && !hover) stroke(x, y, w, h, '#c8bca544');
  txt(
    label,
    x + w / 2,
    y + h * 0.54,
    small ? 17 : 26,
    hover ? '#211611' : paper,
    small ? mono : 'poster',
    'center',
    w - 10,
  );
  buttons.push({ x, y, w, h, fn });
}
function lineFrame() {
  fill(0, 0, W, 29, '#080909');
  fill(0, 691, W, 29, '#080909');
  txt('SP   ▸   PLAY', 42, 57, 17);
  txt('TAPE  01    /    1993', W - 42, 57, 16, paper, mono, 'right');
}
function titleCard() {
  let x = W * 0.066,
    w = min(W * 0.55, 740),
    g = G.createLinearGradient(0, 0, W * 0.77, 0);
  g.addColorStop(0, '#070809e6');
  g.addColorStop(0.58, '#12080780');
  g.addColorStop(1, '#1110');
  fill(0, 0, W, Y, g);
  lineFrame();
  txt('T H E   L O N G   R O A D   H O M E', x, 152, 17, paper, mono, 'left', w * 0.88);
  G.drawImage(logo, x - 9, 159, w, w * 0.294);
  let y = 174 + w * 0.294;
  txt('BLACKTHORN   /   WEST MERCIA   /   31 OCT 1993', x, y, 16, paper, mono, 'left', w);
  button(
    x,
    y + 49,
    247,
    54,
    resumeData ? 'Continue game   ▸' : 'Get home   ▸',
    () => begin(!!resumeData),
    true,
  );
  button(x, y + 114, 247, 48, 'Controls', () => {
    mode = 'guide';
  });
  if (resumeData) button(x, y + 172, 247, 43, 'New game', () => (mode = 'reset'), false, true);
  txt('18+    •    GRAPHIC VIOLENCE     /     FLASHING LIGHTS', x, 659, 14, dim, mono, 'left', W * 0.67);
  txt('00:00:' + String(floor(menuTime) % 60).padStart(2, '0'), W - 42, 658, 18, paper, mono, 'right');
}
let started = false;
function panelMode(m) {
  mode = m;
  keys = {};
  touch = {};
  attackHeld = drag = false;
  if (document.pointerLockElement) document.exitPointerLock();
  H.style.cursor = 'pointer';
  MX = MY = -1;
  if (m == 'journal') page = track >= 0 ? min(3, floor(track / 6)) : page;
  if (m == 'map') mapZoom = track == -2 ? 0 : town(P.x, P.z) ? 1 : 0;
  if (m == 'pause') save();
}
function lock() {
  if (!hasTouch && H.requestPointerLock && !document.pointerLockElement)
    try {
      let p = H.requestPointerLock();
      p?.catch(() => {});
    } catch {}
}
function play() {
  fingers = {};
  started = true;
  mode = 'play';
  H.style.cursor = 'none';
  keys = {};
  MX = MY = -1;
  initSound();
  lock();
}
function closePanel() {
  if (started) play();
  else mode = 'title';
}
function basePanel(title, sub = '') {
  fill(0, 0, W, Y, '#060809c9');
  let w = min(W - 70, 1070),
    x = (W - w) / 2;
  fill(x, 34, w, 652, black);
  fill(x, 34, w, 5, '#bd3525');
  txt(title, x + 32, 95, 58, paper, 'poster');
  txt(sub, x + 32, 143, 16, amber, mono, 'left', w - 171);
  button(x + w - 143, 68, 110, 43, 'BACK   ×', closePanel, false, true);
  fill(x + 30, 166, w - 60, 1, '#686357');
  return [x, w];
}
function guide() {
  let [x, w] = basePanel('Controls', 'Get to Woodbine Cottage. Keep Kate, Tom and Ellie safe.');
  let l = [
    ['W A S D', 'Walk or drive'],
    ['MOUSE', 'Look  /  drag if unlocked'],
    ['CLICK  •  SPACE', 'Attack  /  brake in car'],
    ['SHIFT', 'Sprint'],
    ['E', 'Interact  /  enter or exit car'],
    ['Q  /  1–6', 'Switch weapon'],
    ['F', 'Torch'],
    ['H', 'Use first aid'],
    ['M', 'Map  /  place a waypoint'],
    ['J', 'Radio jobs  /  free roam'],
    ['P  •  ESC', 'Pause and save'],
    ['B  /  V', 'Board / remove from inside'],
  ];
  l.forEach(([k, v], i) => {
    let u = x + 31 + floor(i / 6) * (w - 36) * 0.5,
      y = 202 + (i % 6) * 54;
    txt(k, u, y, 16, amber, mono, 'left', w * 0.145);
    txt(v, u + w * 0.155, y, 17, paper, mono, 'left', w * 0.29);
  });
  multiline(
    hasTouch
      ? 'Touch the left side to move. Drag the right side to look. In a car, slide left or right on the movement pad to steer.'
      : 'E searches green cases. T eats a tin. Board the door and both windows. Press G to track home. In a car use C for rear view and R to realign when stopped.',
    x + 31,
    549,
    w - 62,
    17,
  );
  txt(
    'Progress saves automatically in this browser, if local storage is allowed.',
    x + 31,
    640,
    15,
    dim,
    mono,
    'left',
    w - 62,
  );
}
function otherMenu() {
  if (mode == 'tale') {
    openingCard();
    return;
  }
  if (mode == 'breach') {
    let [x, w] = basePanel('They got through', 'WOODBINE COTTAGE   /   FAMILY DEFENCE');
    buttons.pop();
    fill(x + w - 150, 63, 120, 55, black);
    multiline(
      'The back room was overrun. Your supplies and boards will reset to the start of the night.',
      x + 32,
      268,
      w - 90,
      22,
    );
    button(
      x + 32,
      528,
      316,
      61,
      'Retry the night',
      () => {
        restartSiege();
        play();
      },
      true,
    );
    return;
  }
  if (mode == 'mix') {
    mixer();
    return;
  }
  if (mode == 'guide') {
    guide();
    return;
  }
  let paused = mode == 'pause',
    dead = mode == 'dead',
    end = mode == 'ending';
  let [x, w] = basePanel(
    paused ? 'Tape paused' : dead ? 'You died' : end ? 'This is Blackthorn' : 'Start again?',
    paused ? locationName() + '   /   ' + timeString() : 'DEADSHIRE   /   WEST MERCIA',
  );
  if (dead || mode == 'reset') {
    buttons.pop();
    fill(x + w - 148, 63, 120, 52, '#0c0d0e');
  }
  if (paused) {
    let list = [
      ['Resume', play],
      ['Radio jobs', () => panelMode('journal')],
      ['County map', () => panelMode('map')],
      ['Controls', () => (mode = 'guide')],
      [mute ? 'Sound levels / muted' : 'Sound levels', () => (mode = 'mix')],
      [
        'Picture  /  ' + PICTURE[quality].name,
        () => {
          quality = (quality + 1) % PICTURE.length;
          try {
            localStorage.setItem('deadshire.picture', String(quality));
          } catch (e) {}
          resize();
        },
      ],
    ];
    list.forEach(([s, f], i) => button(x + 31, 191 + i * 74, w * 0.36, 57, s, f, i == 0));
    txt('DAY ' + (1 + floor(P.minutes / 1440)), x + w * 0.47, 237, 44, paper, 'poster');
    txt(P.done.length + ' / 25   JOBS COMPLETE', x + w * 0.47, 305, 20, amber);
    txt(P.met.length + ' / 16   SURVIVORS MET', x + w * 0.47, 394, 18, amber);
    txt(P.kills + '   DEAD PUT DOWN', x + w * 0.47, 350, 20, dim);
    txt('RETURN POINT', x + w * 0.47, 464, 16, dim);
    txt(
      P.shelter == null
        ? sites[P.base].name
        : P.shelter === home.id
          ? 'WOODBINE COTTAGE'
          : 'BOARDED SHELTER',
      x + w * 0.47,
      505,
      34,
      paper,
      'poster',
    );
    txt(resumeData ? 'Tape saved locally' : 'Storage unavailable', x + w * 0.47, 603, 17, dim);
  } else {
    multiline(
      dead
        ? assault
          ? 'The dead took the front room. Retry the night with your family and supplies.'
          : 'Three hours pass. The survivors drag you back to ' +
            (P.shelter == null
              ? sites[P.base].name
              : P.shelter === home.id
                ? 'WOODBINE COTTAGE'
                : 'BOARDED SHELTER') +
            '. Your jobs and supplies are still with you.'
        : end
          ? '“If anyone can hear me, keep away from Blackthorn.” The red light fades. Then a voice comes back across the static. “We hear you, love. We’re still here.”'
          : 'Starting a fresh game will replace your current local save.',
      x + 42,
      236,
      w - 100,
      23,
    );
    button(
      x + 42,
      478,
      286,
      58,
      dead
        ? assault
          ? 'Retry the night'
          : 'Return to shelter'
        : end
          ? 'Keep exploring'
          : 'Start new game',
      dead ? respawn : end ? play : () => begin(false),
      true,
    );
    if (mode == 'reset') button(x + 42, 554, 286, 52, 'Cancel', () => (mode = 'title'));
  }
}
function journal() {
  let [x, w] = basePanel(
    'Radio jobs',
    P.done.length + ' / 25   COMPLETE     •     SELECT A JOB TO TRACK IT',
  );
  let span = (w - 64) / 4;
  for (let j = 0; j < 4; j++)
    button(x + 30 + span * j, 186, span - 5, 44, channels[j], () => (page = j), page == j, true);
  let row = page * 6;
  for (let i = 0; i < 6; i++) {
    let k = row + i,
      y = 246 + i * 54,
      j = jobs[k];
    let u = x + 31,
      b = w * 0.408;
    fill(u, y, b, 47, k == track ? '#793126' : '#202021');
    txt(
      P.done.includes(k) ? '✓' : P.stage[k] ? '▸' : String(k + 1).padStart(2, '0'),
      u + 15,
      y + 24,
      16,
      amber,
    );
    txt(j[0], u + 58, y + 25, 23, P.done.includes(k) ? dim : paper, 'poster', 'left', b - 70);
    if (!P.done.includes(k)) buttons.push({ x: u, y, w: b, h: 49, fn: () => select(k) });
  }
  let u = x + w * 0.49,
    b = w * 0.46;
  if (track >= 0) {
    txt('ON AIR   /   ' + String(track + 1).padStart(2, '0'), u, 265, 16, red);
    txt(jobs[track][0], u, 311, 42, paper, 'poster', 'left', b);
    multiline(jobs[track][4], u, 364, b, 17, dim);
    txt(objective().toUpperCase(), u, 505, 17, amber, mono, 'left', b);
    txt(goal().name, u, 541, 27, paper, 'poster', 'left', b);
  } else if (track == -2) {
    txt('MAIN STORY', u, 263, 16, red);
    txt('Woodbine Cottage', u, 306, 42, paper, 'poster', 'left', b);
    multiline(
      'Take the south road past Greenacre Dairy. Turn east at Waterworks and keep going past RAF Barrow. Find Kate inside.',
      u,
      358,
      b,
      17,
      dim,
    );
    txt(journey(), u, 516, 22, amber, mono, 'left', b);
  } else multiline('The radio is off. Choose an unfinished job to tune back in.', u, 290, b, 21);

  button(x + 31, 594, w * 0.19, 51, 'Free roam', () => select(-1));
  button(x + 37 + w * 0.19, 594, w * 0.21, 51, 'Go home', () => select(-2), track == -2);
  if (P.done.length >= 24 && !P.done.includes(24))
    button(u, 594, b, 51, 'Final broadcast', () => select(24), true);
  else
    txt(
      P.done.length == 25 ? 'BROADCAST COMPLETE' : 'Final broadcast after 24 jobs',
      u,
      616,
      16,
      dim,
      mono,
      'left',
      b,
    );
}
function timeString() {
  return (
    String(floor(P.minutes / 60) % 24).padStart(2, '0') +
    ':' +
    String(floor(P.minutes) % 60).padStart(2, '0')
  );
}
function locationName() {
  if (dist(P, home) < 50) return 'WOODBINE COTTAGE';
  for (let s of sites) if (dist(P, s) < 39) return s.name;
  return town(P.x, P.z)
    ? 'BLACKTHORN'
    : abs(P.z - 1280) < 23 && P.x >= -30
      ? 'BARROW ROAD'
      : abs(P.x) < 11 && P.z > 275
        ? 'B417 SOUTH'
        : forest(P.x, P.z)
          ? P.x < 0
            ? 'WITCH ELM WOOD'
            : 'ASH COPSE'
          : P.z < 0
            ? 'NORTH DOWNS'
            : 'THE VALE';
}
function playerArrow(x, y, a, r = 9) {
  G.save();
  G.translate(x, y);
  G.rotate(pi - a);
  path(
    [
      [0, -r],
      [r * 0.75, r],
      [0, r * 0.57],
      [-r * 0.75, r],
    ],
    paper,
    1,
    true,
  );
  G.restore();
}
/** County map width in metres: the whole county plus a small margin. */
const MAPW = 2 * LIMIT + 20;
let maps = [];
function prepareMaps() {
  for (let width of [MAPW, 568]) {
    let cv = document.createElement('canvas');
    cv.width = cv.height = 1040;
    let g = cv.getContext('2d'),
      s = 1040 / width;
    g.fillStyle = '#494a38';
    g.fillRect(0, 0, 1040, 1040);
    g.translate(520, 520);
    g.scale(s, s);
    if (width > 1000)
      for (let x = -MAPW / 2; x < MAPW / 2; x += 16)
        for (let z = -MAPW / 2; z < MAPW / 2; z += 16) {
          g.fillStyle = forest(x, z) ? '#293e32' : height(x, z) > 12 ? '#55503a' : '#484838';
          g.fillRect(x, z, 17, 17);
        }
    g.fillStyle = '#49423d';
    g.fillRect(-270, -270, 540, 540);
    g.fillStyle = '#a59b7b';
    for (let i = -4; i <= 4; i++) {
      g.fillRect(i * 64 - 4, -272, 8, 544);
      g.fillRect(-272, i * 64 - 4, 544, 8);
    }
    for (let i = -3; i <= 3; i++) {
      g.fillRect(i * 640 - 5, -MAPW / 2, 10, MAPW);
      g.fillRect(-MAPW / 2, i * 640 - 5, MAPW, 10);
    }
    for (let b of buildings) {
      g.fillStyle = b.site ? '#d6b675' : '#302c2b';
      g.fillRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d);
    }
    maps.push(cv);
  }
}
function chart() {
  let [x, w] = basePanel('County map', 'NORTH UP    /    CLICK THE MAP TO DROP A PIN');
  let d = min(475, w * 0.59),
    u = x + 31,
    v = 186,
    X = u + d / 2,
    Z = v + d / 2,
    s = d / (mapZoom ? 568 : MAPW),
    o = goal();
  G.drawImage(maps[mapZoom], u, v, d, d);
  buttons.push({
    x: u,
    y: v,
    w: d,
    h: d,
    fn: (a, b) => {
      P.pin = { x: (a - X) / s, z: (b - Z) / s };
      play();
    },
  });
  // County labels avoid each other, the dots, BLACKTHORN and HOME; the town view keeps its fixed layout.
  let taken = [
    [X - 50, Z - 57, 100, 16],
    [X + home.x * s - 20, Z + home.z * s + 11, 40, 14],
    [X + home.x * s - 6, Z + home.z * s - 6, 12, 12],
  ];
  for (let b of sites) if (!mapZoom && !town(b.x, b.z)) taken.push([X + b.x * s - 5, Z + b.z * s - 5, 10, 10]);
  for (let b of sites) {
    if (mapZoom != +town(b.x, b.z)) continue;
    let a = X + b.x * s,
      z = Z + b.z * s;
    disc(a, z, 5, b == o ? amber : b.safe ? '#84eac5' : paper);
    if (!mapZoom) {
      G.font = '11px ' + mono;
      let wide = min(109, G.measureText(b.name).width),
        // 0.4's side as the first try: names west of -200 read rightward, the rest leftward.
        // The 7 px gap clears the 5 px dot, so a site's own dot never blocks its label.
        at = placeLabel(taken, a, z, wide, 12, 7, [u, v, d, d], b.x < -200 ? 'right' : 'left');
      txt(b.name, at.x, at.y, 11, paper, mono, at.align, 109);
      continue;
    }
    let align = mapZoom
      ? b.x < 0
        ? 'right'
        : b.x < 140
          ? 'left'
          : 'right'
      : b.x < -1000
        ? 'left'
        : b.x > 1000
          ? 'right'
          : b.x < -200
            ? 'left'
            : 'right';
    txt(
      b.name,
      a + (align == 'right' ? -7 : 7),
      z + (mapZoom ? (b.kind == 'police' ? 12 : b.s > 0 ? -10 : 10) : 0),
      mapZoom ? 12 : 11,
      paper,
      mono,
      align,
      109,
    );
  }
  if (!mapZoom) {
    let px = home.x * s + X,
      pz = home.z * s + Z;
    if (track === -2)
      path(
        [
          // From you when you are still on the road north of town, as at the start.
          [X, Z + min(0, P.z) * s],
          [X, Z + 1280 * s],
          [px, Z + 1280 * s],
          [px, pz],
        ],
        amber,
        2,
      );
    disc(px, pz, 6, red);
    txt('HOME', px, pz + 18, 13, paper, mono, 'center');
  }
  for (let c of cast)
    if (!P.met.includes(c.i) && mapZoom == +town(c.x, c.z))
      disc(X + c.x * s + 3, Z + c.z * s + 3, 3, '#6acadf');
  if (!mapZoom) txt('BLACKTHORN', X, Z - 49, 14, amber, mono, 'center');
  if (P.pin && (!mapZoom || town(P.pin.x, P.pin.z))) disc(X + P.pin.x * s, Z + P.pin.z * s, 6, red);
  if (!mapZoom || town(P.x, P.z)) playerArrow(X + P.x * s, Z + P.z * s, P.a, 10);
  let b = u + d + 28,
    m = x + w - b - 30;
  button(b, 189, m, 47, mapZoom ? 'Show county' : 'Show town', () => (mapZoom = 1 - mapZoom), true);
  txt('TRACKING', b, 283, 16, dim);
  txt(o?.name || 'FREE ROAM', b, 325, 33, amber, 'poster', 'left', m);
  if (o) txt(round(dist(P, o)) + ' m', b, 366, 19, paper);
  txt('●   Shelter', b, 433, 17, '#84eac5');
  txt('●   Survivor', b, 466, 17, '#6acadf');
  txt('▲   You', b, 497, 17);

  if (P.pin) button(b, 543, m, 44, 'Clear pin', () => (P.pin = null));
  button(b, 601, m, 47, 'Radio jobs', () => panelMode('journal'));
}
function mini() {
  let x = 114,
    y = Y - 117,
    r = 82,
    s = ride ? 0.69 : 1.47;
  G.save();
  G.beginPath();
  G.arc(x, y, r, 0, pi * 2);
  G.clip();
  fill(x - r, y - r, r * 2, r * 2, '#27251c');
  let k = town(P.x, P.z) ? 1 : 0,
    w = (k ? 568 : MAPW) * s;
  G.globalAlpha = 0.87;
  G.drawImage(maps[k], x - w / 2 - P.x * s, y - w / 2 - P.z * s, w, w);
  G.globalAlpha = 1;
  function point(o, c, r, border = false) {
    let a = (o.x - P.x) * s,
      b = (o.z - P.z) * s,
      d = hypot(a, b);
    if (border && d > 72) {
      a *= 72 / d;
      b *= 72 / d;
    }
    disc(x + a, y + b, r + 1, '#171618');
    disc(x + a, y + b, r, c);
  }
  for (let q of zombies)
    if (q.hp > 0 && dist(q, P) < 43) point(q, q.mark == track ? amber : red, q.mark == track ? 4 : 2.4);
  for (let c of cars) point(c, '#93c3dc', 3);
  for (let o of sites) if (o.safe) point(o, '#6ce3ac', 5);
  for (let o of cast) if (!P.met.includes(o.i)) point(o, '#57dbea', 3);
  if (goal()) point(goal(), amber, 5, true);
  if (P.pin) point(P.pin, '#ee5df0', 4, true);
  playerArrow(x, y, P.a, 10);
  G.restore();
  G.strokeStyle = '#ded2b8';
  G.lineWidth = 2;
  G.stroke();
  txt('N', x, y - 94, 16, paper, mono, 'center');
}
function marker(o, c, icon = '◆') {
  let d = dist(P, o),
    a = wrap(angle(P, o) - viewYaw);
  vec.set(o.x, height(o.x, o.z) + 1.77, o.z).project(cam);
  let edge = vec.z > 1 || abs(vec.x) > 0.91 || abs(vec.y) > 0.9,
    x = edge ? (a > 0 ? 41 : W - 41) : (vec.x + 1) * W * 0.5,
    y = edge ? 295 : cl((1 - vec.y) * 360, 168, 487);
  if (d < 2.05) return;
  if (!edge && d < 13) y -= 39;
  fill(x - 33, y - 14, 66, 46, '#0b0d0fbb');
  txt(edge ? (a > 0 ? '◀' : '▶') : icon, x, y, 18, c, mono, 'center');
  txt(round(d) + 'm', x, y + 20, 14, paper, mono, 'center');
}
function rain(title) {
  if (!title && (ride || roomAt())) return;
  let n = title ? 0.35 : wet;
  if (n > 0.04) {
    for (let i = 0; i < 330 * n; i++) {
      let x = rand() * W,
        y = rand() * Y;
      path(
        [
          [x, y],
          [x - 2, y + 7 + rand() * 14],
        ],
        '#ccd5de49',
        1,
      );
    }
  }
}
function openingCard() {
  let [x, w] = basePanel(storyBox.title, storyBox.by);
  buttons.pop();
  fill(x + w - 152, 62, 126, 55, '#0c0d0e');
  let px = x + 36,
    pw = w - 72;
  // A cassette label and the family snapshot found in the glove box.
  let y = 226;
  for (let paragraph of storyBox.body.split('\n\n'))
    y = multiline(paragraph, px, y, pw * 0.686, 20, paper) + 21;
  let u = x + w * 0.755,
    ww = w * 0.207;
  G.save();
  G.translate(u, 224);
  G.rotate(0.065);
  fill(-7, -7, ww + 14, ww * 1.18, '#d8c7a7');
  fill(0, 0, ww, ww, '#938574');
  G.save();
  G.beginPath();
  G.rect(0, 0, ww, ww);
  G.clip();
  for (let i = 0; i < 18; i++) disc((ww * i) / 17, ww * 0.28 + sin(i) * 7, ww * 0.16, '#464535');
  fill(0, ww * 0.42, ww, ww * 0.58, '#70704f');
  for (let [a, b, h, c] of [
    [0.4, 0.28, 0.15, '#282838'],
    [0.66, 0.31, 0.136, '#6a3125'],
    [0.24, 0.53, 0.115, '#324652'],
    [0.62, 0.59, 0.099, '#944732'],
  ]) {
    let l = ww * a,
      v = ww * b,
      r = ww * h;
    disc(l, v, r * 0.63, '#362921');
    disc(l, v + r * 0.21, r * 0.54, '#c09871');
    path(
      [
        [l - r * 0.78, v + r],
        [l - r * 0.22, v + r * 0.57],
        [l + r * 0.29, v + r * 0.57],
        [l + r * 0.82, v + r],
        [l + r * 1.02, ww],
        [l - r, ww],
      ],
      c,
      1,
      true,
    );
  }
  for (let j = 0; j < ww; j += 3) fill(0, j, ww, 1, '#180b0942');
  G.restore();
  txt('RHYL   /   AUG 93', ww / 2, ww * 1.074, 13, '#463123', mono, 'center', ww - 5);
  G.restore();
  button(px, 579, 285, 59, storyBox.cta + '  ▸', acceptStory, true);
  txt('ENTER', px + 311, 610, 15, dim);
}
function homeInfo() {
  let b = roomAt(),
    g = nearestPort(),
    mid = W / 2;
  if (!hasTouch && !ride) {
    fill(W - 263, 560, 239, 38, '#0b0d0ed4');
    txt(
      P.timber + ' BOARDS    ' + P.food + ' TINS    ' + round(P.energy) + '%',
      W - 39,
      580,
      14,
      amber,
      mono,
      'right',
    );
  }
  if (impactFreeze > 0 || hitStamp > 0) {
    let h = hitStamp * 47 + 4;
    for (let i of [-1, 1])
      for (let j of [-1, 1])
        path(
          [
            [mid + h * i, 360 + h * j],
            [mid + (h + 9) * i, 360 + (h + 9) * j],
          ],
          '#e5b78a',
          2.4,
        );
  }
  if (assault) {
    let v = assault;
    fill(mid - 188, 24, 376, 76, '#100b0be8');
    txt(
      'WAVE ' + v.wave + ' / 3     FAMILY  ' + Math.ceil(v.guard) + '%',
      mid,
      48,
      21,
      paper,
      'poster',
      'center',
    );
    fill(mid - 166, 67, 332, 7, '#69423b');
    fill(mid - 166, 67, (332 * v.guard) / 100, 7, red);
    txt(
      v.wait > 4 ? 'Next wave in ' + Math.ceil(v.wait) + 's' : 'Keep them out of the back room',
      mid,
      87,
      13,
      dim,
      mono,
      'center',
    );
  }
  if (b && !ride) {
    let y = assault ? 182 : toastTime > 0 ? 179 : 126;
    if (b === home || g || covered(b)) {
      for (let j of [-1, 0, 1]) {
        let x = mid - 128 * j,
          hp = strength(b, j),
          gl = g?.j === j;
        fill(x - 62, y, 124, 41, gl ? '#513724e5' : '#100e0cce');
        txt(
          j == 0 ? 'FRONT DOOR' : b.s * (P.z - b.z) < b.d / 2 && j == 1 ? 'LEFT WINDOW' : 'RIGHT WINDOW',
          x,
          y + 12,
          13,
          gl ? amber : paper,
          mono,
          'center',
        );
        for (let n = 0; n < 3; n++) {
          fill(x - 53 + n * 36, y + 26, 33, 6, '#61352f');
          fill(x - 53 + n * 36, y + 26, 33 * cl((hp - n * 4) / 4), 6, '#e8ad5a');
        }
      }
    }
    if (g) {
      fill(mid - 218, 439, 436, 38, '#0b0d0ede');
      txt(
        (hasTouch ? 'Board / Remove' : '[B] Board    [V] Remove') + '    ' + P.timber + ' left',
        mid,
        459,
        17,
        amber,
        mono,
        'center',
      );
    }
    for (let o of b.home ? family : cast.filter((q) => q.house === b)) {
      if (dist(o, P) < 1.13 || !clearLine(P, o)) continue;
      vec.set(o.x, 1.9 * (o.r || 1), o.z).project(cam);
      if (vec.z > 1 || abs(vec.x) > 0.9 || abs(vec.y) > 0.63) continue;
      let x = (vec.x + 1) * mid,
        y = (1 - vec.y) * 360;
      fill(x - 49, y - 12, 98, 24, '#0a0b0ac9');
      txt(o.name, x, y, 14, '#a7e1bf', mono, 'center');
    }
  }
  if (track == -2 && P.chapter < 2 && !b && toastTime <= 0 && dist(home, P) > 46) {
    let t = nextTurn();
    if (t) {
      let turn = wrap(angle(P, t) - viewYaw);
      let pointer = abs(turn) > 2.77 ? '▼' : abs(turn) < 0.28 ? '▲' : turn > 0 ? '◀' : '▶';
      fill(mid - 183, 116, 366, 35, '#101112cd');
      txt(
        pointer + '  ' + t.name + '  ' + round(dist(P, t)) + ' m',
        mid,
        133,
        15,
        paper,
        mono,
        'center',
        346,
      );
    }
  }
}

function status() {
  if (hurt > 0) {
    let g = G.createRadialGradient(W * 0.5, 360, 120, W * 0.5, 360, W * 0.57);
    g.addColorStop(0, '#63000000');
    g.addColorStop(1, 'rgba(180,0,0,' + cl(hurt) + ')');
    fill(0, 0, W, Y, g);
  }
  for (let [x, y, r, t] of screenBlood)
    disc(x * W, y * Y + (3 - t) * 14, r, 'rgba(116,0,0,' + cl(t) * 0.8 + ')');
  fill(24, 24, 320, 79, '#0d0d0dca');
  fill(24, 24, 4, 79, track == -1 ? dim : red);
  txt(
    track === -2 ? 'THE LONG ROAD HOME' : track < 0 ? 'FREE ROAM' : jobs[track][0],
    44,
    51,
    30,
    paper,
    'poster',
  );
  let title = objective() + (track >= 0 ? '  /  ' + goal().name : '');
  txt(title, 44, 83, 15, amber, mono, 'left', 287);
  fill(W - 251, 24, 227, 79, '#0d0d0dbd');
  txt(locationName(), W - 40, 49, 27, paper, 'poster', 'right', 198);
  txt(timeString() + '   ' + weathers[weather].toUpperCase(), W - 40, 81, 15, dim, mono, 'right');
  if (goal() && !(track === -2 && roomAt() === home)) marker(goal(), amber);
  if (P.pin) marker(P.pin, '#ff82f8', '×');
  if (track >= 0 && P.stage[track] && jobs[track][3] == 'drive' && !ride) {
    let c = cars[P.stage[track] - 1];
    if (dist(c, goal().entry) > 11) marker(c, '#9bdfef', 'CAR');
  }
  if (taskHorde && track >= 0 && jobs[track][3] == 'clear') {
    for (let q of zombies)
      if (q.mark == track && q.hp > 0 && dist(P, q) < 42) {
        vec.set(q.x, height(q.x, q.z) + 2.22, q.z).project(cam);
        if (vec.z < 1 && abs(vec.x) < 0.95 && abs(vec.y) < 0.75)
          txt('▼', (vec.x + 1) * W * 0.5, (1 - vec.y) * 360, 16, amber, mono, 'center');
      }
  }

  if (!ride) {
    disc(W / 2, 360, 3, '#131113bb');
    disc(W / 2, 360, 1.8, paper);
    if (P.useGun)
      for (let j = 0; j < 4; j++) {
        let a = (pi * j) / 2;
        path(
          [
            [W / 2 + sin(a) * 8, 360 + cos(a) * 8],
            [W / 2 + sin(a) * 15, 360 + cos(a) * 15],
          ],
          paper,
          2,
        );
      }
  }
  if (ride) txt(round(abs(ride.v) * 2.237) + ' MPH', W / 2, 627, 38, paper, 'poster', 'center');
  if (!hasTouch) mini();
  if (track >= 0 && P.stage[track] && jobs[track][3] == 'rescue')
    txt(ride ? 'PASSENGER ON BOARD' : 'SURVIVOR FOLLOWING', 46, 125, 16, amber);
  let x = hasTouch ? 28 : 211,
    y = hasTouch ? 138 : 612;
  fill(x - 8, y - 16, 202, 80, '#0d0c0dba');
  txt('+', x, y, 23, red);
  fill(x + 24, y - 5, 127, 10, '#53433b');
  fill(x + 24, y - 5, P.hp * 1.27, 10, red);
  txt(Math.ceil(P.hp), x + 161, y, 15, paper);
  fill(x + 24, y + 13, P.stam * 1.27, 4, paper);
  txt((hasTouch ? '' : '[H]  ') + 'FIRST AID   ×' + P.med, x + 3, y + 42, 15, paper);
  if (!hasTouch) {
    fill(W - 263, 603, 239, 81, '#0d0c0dbb');
    txt(
      ride ? 'MOTOR' : P.useGun ? 'SHOTGUN   /   ' + P.ammo : kit[P.tool].name,
      W - 39,
      630,
      30,
      paper,
      'poster',
      'right',
    );
    txt(
      ride ? 'C  REAR   R  REALIGN' : 'Q  SWAP   J  JOBS   P  PAUSE',
      W - 39,
      666,
      14,
      dim,
      mono,
      'right',
    );
  }
  if (toastTime > 0) {
    fill(W / 2 - 288, 119, 576, 39, '#0d0c0dd9');
    txt(toast, W / 2, 139, 16, paper, mono, 'center', 553);
  }
  if (taskTimer > 0)
    txt('ON AIR   /   ' + Math.ceil(taskTimer) + ' s', W / 2, 201, 31, amber, 'poster', 'center');
  if (track >= 0 && jobs[track][3] == 'clear' && P.stage[track] && taskHorde)
    txt(
      remaining() ? remaining() + ' MARKED DEAD' : 'CLEAR   /   USE THE RADIO INSIDE',
      W / 2,
      200,
      28,
      amber,
      'poster',
      'center',
    );
  if (interaction && !ride) {
    fill(W / 2 - 144, 492, 288, 46, '#0b0b0bdf');
    txt((hasTouch ? '' : '[ E ]   ') + interaction.label, W / 2, 516, 19, amber, mono, 'center', 269);
  }
  homeInfo();
  if (hasTouch) touchControls();
}
function action(k) {
  if (k == 'KeyE') lookForAction()?.f();
  if (k == 'KeyQ') equip(-1);
  if (/^Digit[1-6]$/.test(k)) equip(+k.slice(-1) - 1);
  if (k == 'KeyB') board();
  if (k == 'KeyV') board(true);
  if (k == 'KeyT') eat();
  if (k == 'KeyC' && ride) glance = !glance;
  if (k == 'KeyR' && ride) recoverCar();
  if (k == 'KeyG' && !assault) select(-2);
  if (k == 'KeyF') {
    P.torch = !P.torch;
    notify('Torch ' + (P.torch ? 'on' : 'off'), 1);
    sfx('click', { rate: P.torch ? 1 : 0.85 });
  }
  if (k == 'KeyH' && P.hp < 100 && P.med > 0) {
    P.med--;
    P.hp = min(100, P.hp + 55);
    tone(480, 0.26, 0.075);
    notify('Treated wounds');
  }
  if (k == 'KeyJ' && !assault) panelMode('journal');
  if (k == 'KeyM') panelMode('map');
  if (k == 'KeyP' || k == 'Escape') panelMode('pause');
}
function touchControls() {
  if (nearestPort()) {
    button(W - 260, 206, 99, 45, 'Board', () => board(), false, true);
    button(W - 150, 206, 119, 45, 'Remove', () => board(true), false, true);
  }
  if (!ride) button(W - 90, 279, 64, 44, 'Eat', eat, false, true);
  else button(W - 182, 220, 149, 45, 'Realign', recoverCar, false, true);
  txt(P.timber + ' planks   ' + kit[P.tool].name, 25, 225, 15, amber);
  for (let [i, k] of ['M', 'J', 'P', 'F', 'Q', 'H'].entries())
    button(W - 90 - i * 72, 123, 64, 51, k, () => action('Key' + k));
  disc(145, 544, 100, '#17171980');
  disc(145 - 65 * (touch.l || 0), 544 - 65 * (touch.f || 0), 39, '#ddd8bc88');
  for (let [x, y, r, t] of [
    [W - 109, 538, 70, ride ? 'Brake' : 'Attack'],
    [W - 237, 609, 51, ride ? 'Exit' : 'Use'],
    [W - 227, 473, 48, 'Run'],
  ]) {
    disc(x, y, r, '#171718b0');
    txt(t, x, y, 23, paper, 'poster', 'center');
  }
}
let fingers = {};
function uiPos(e) {
  return [(e.clientX * W) / innerWidth, (e.clientY * Y) / innerHeight];
}
H.addEventListener('pointerdown', (e) => {
  let [x, y] = uiPos(e);
  if (e.pointerType == 'touch') hasTouch = true;
  let b = buttons.find((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
  if (b && (!started || mode != 'play' || hasTouch)) {
    sfx('press', { rate: 0.95 + rand() * 0.1 });
    b.fn(x, y);
    return;
  }
  if (mode != 'play') return;
  if (e.pointerType == 'touch') {
    if (hypot(x - W + 237, y - 609) < 57) {
      action('KeyE');
      return;
    }
    let role =
      hypot(x - W + 109, y - 538) < 80
        ? 'hit'
        : hypot(x - W + 227, y - 473) < 57
          ? 'run'
          : x < W * 0.43
            ? 'pad'
            : 'look';
    fingers[e.pointerId] = { role, x, y };
    if (role == 'hit') {
      attackHeld = true;
      keys.Space = true;
    }
    if (role == 'run') touch.sprint = true;
    if (role == 'pad') {
      touch.l = cl((145 - x) / 77, -1, 1);
      touch.f = cl((544 - y) / 77, -1, 1);
    }
  } else {
    drag = true;
    lock();
    if (e.button === 0) {
      attackHeld = true;
      strike();
    }
  }
});
function look(x, y) {
  if (abs(x) > 185 || abs(y) > 185 || ride) return;
  P.a -= x * 0.00265;
  pitch = cl(pitch - y * 0.00244, -1.26, 1.27);
}
document.addEventListener('pointermove', (e) => {
  let [x, y] = uiPos(e);
  MX = x;
  MY = y;
  if (mode != 'play') return;
  let b = fingers[e.pointerId];
  if (b) {
    if (b.role == 'pad') {
      touch.l = cl((145 - x) / 77, -1, 1);
      touch.f = cl((544 - y) / 77, -1, 1);
    }
    if (b.role == 'look') look((x - b.x) * 1.65, (y - b.y) * 1.65);
    b.x = x;
    b.y = y;
  } else if (document.pointerLockElement || drag) look(e.movementX, e.movementY);
});
function lift(e) {
  let b = fingers[e.pointerId];
  if (b?.role == 'pad') {
    touch.l = touch.f = 0;
  }
  if (b?.role == 'run') touch.sprint = false;
  if (!b || b.role == 'hit') {
    attackHeld = drag = false;
    if (b) keys.Space = false;
  }
  delete fingers[e.pointerId];
}
window.onpointerup = window.onpointercancel = lift;
document.oncontextmenu = (e) => e.preventDefault();
window.onkeydown = (e) => {
  let k = e.code;
  if (e.repeat) return;
  if (k == 'KeyG' && mode == 'journal') {
    select(-2);
    return;
  }
  if (mode == 'tale') {
    if (k == 'Enter') acceptStory();
    return;
  }
  if (mode == 'breach') {
    if (k == 'Enter') {
      restartSiege();
      play();
    }
    return;
  }
  if (mode == 'mix' && k == 'Escape') {
    mode = 'pause';
    return;
  }
  if (mode == 'play') {
    keys[k] = 1;
    action(k);
  } else if (mode == 'title' && k == 'Enter') begin(!!resumeData);
  else if (mode == 'dead' && k == 'Enter') respawn();
  else if (mode != 'dead' && mode != 'title' && mode != 'reset') {
    if (
      k == 'Escape' ||
      k == 'KeyP' ||
      (k == 'KeyM' && mode == 'map') ||
      (k == 'KeyJ' && mode == 'journal')
    )
      closePanel();
    else if (started && k == 'KeyJ') panelMode('journal');
    else if (started && k == 'KeyM') {
      mode == 'map' ? (mapZoom = 1 - mapZoom) : panelMode('map');
    }
  }
};
window.onkeyup = (e) => (keys[e.code] = 0);
document.onpointerlockchange = () => {
  if (!document.pointerLockElement && mode == 'play' && !hasTouch) panelMode('pause');
};
window.onblur = () => {
  if (mode == 'play') panelMode('pause');
};
window.onpagehide = () => {
  if (started && P.hp > 0) save();
};
let last = 0;
function loop(t) {
  let dt = min(0.1, (t - last) * 0.001);
  last = t;
  if (W != H.width) W = H.width;
  G.clearRect(0, 0, W, Y);
  buttons = [];
  let title = !started;
  if (mode == 'play') {
    for (let n = Math.ceil(dt / 0.022), i = 0; i < n && mode == 'play'; i++) update(dt / n);
  } else if (title) menuTime += dt;
  audio(dt);
  drawWorld(title);
  rain(title);
  if (mode == 'title') titleCard();
  else if (mode == 'play') status();
  else if (mode == 'map') chart();
  else if (mode == 'journal') journal();
  else otherMenu();
  if (W < 755) {
    fill(0, 0, W, Y, '#080809ef');
    txt('DEADSHIRE', W / 2, 294, 68, red, 'poster', 'center', W - 20);
    txt('Turn your screen sideways', W / 2, 378, 18, paper, mono, 'center', W - 20);
  }
  requestAnimationFrame(loop);
}
window.onresize = resize;
prepareMaps();
document.fonts
  .load('100px poster')
  .then(() => document.fonts.load('16px tape'))
  .then(() => {
    buildLogo();
    requestAnimationFrame(loop);
  });
