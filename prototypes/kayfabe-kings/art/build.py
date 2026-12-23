# PROTOTYPE - NOT FOR PRODUCTION
# Renders the sprite sheets: one PNG per wrestler, plus blood overlays, portraits and rookie templates.
#   python build.py all            everything, in parallel        python build.py w_kodiak m_gentlegus   just these
#   python build.py index          rewrite assets/sprites/index.js from the finished sheets
# Needs numpy, scipy, numba, pillow and the MakeHuman base mesh (see README.md).
import sys, os, json, subprocess, time
from multiprocessing import Pool
for _v in ('OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS', 'MKL_NUM_THREADS', 'NUMBA_NUM_THREADS'): os.environ[_v] = '1'
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.dirname(HERE); OUT = os.path.join(GAME, 'assets', 'sprites'); PART = os.environ.get('KK_PARTS', '/tmp/kk_parts')
WEAPONS = {'chairshot': 'chair', 'caneshot': 'cane', 'beltshot': 'belt', 'bottleshot': 'bottle'}
WIDTH = 1536
REF = dict(body='stocky', height=.98, skin='#e8b890', hair='balding', hairColor='#5a4a3c', beard='none', gear='striped', gearColor='#1c1824', gearColor2='#1c1824', boots='#1c1824', acc='none')
MINE = dict(body='fat', height=1, skin='#f0c8a0', hair='pompadour', hairColor='#202020', beard='moustache', gear='suit', gearColor='#c0a020', gearColor2='#202020', boots='#402010', acc='sunglasses')

def jobs():
    js = "global.window=global;const fs=require('fs');for(const f of ['data/gimmicks.js','data/cast.js'])(0,eval)(fs.readFileSync(f,'utf8'));console.log(JSON.stringify({w:ROSTER.map(r=>[r.id,r.look]),m:MANAGERS.map(r=>[r.id,r.look])}))"
    d = json.loads(subprocess.check_output(['node', '-e', js], cwd=GAME)); J = {}
    for i, l in d['w']: J[i] = ('w', l)
    for i, l in d['m']: J[i] = ('m', l)
    J['ref'] = ('r', REF); J['m_you'] = ('m', MINE)
    for i, l in json.load(open(os.path.join(HERE, 'templates.json'))).items(): J[i] = ('t', {**dict(height=1, skin='#e0a878', gearColor='#c02020', gearColor2='#f0c020', facepaint=None), **l})
    return J
def prop(kind):
    import forge, rig
    def f(s, G, dy):
        up = np.array([0, dy, 0]); a, b = [G['finger3-1.' + k][1] + up for k in 'RL']; ea, eb = [G['lowerarm01.' + k][1] + up for k in 'RL']; k = s.scale; m = (a + b) / 2
        d = rig.unit(rig.unit(a - ea) + rig.unit(b - eb) + np.array([0, .25, 0])); l = np.array([1., 0, 0]); l = rig.unit(l - d * (l @ d)); n = np.cross(d, l); o = []
        T = lambda pts, r, mt: o.append((*forge.tube(np.array(pts), r * k, r * k, 6), forge.M[mt]))
        def slab(p, q, w, t, mt):     # a flat plate from p to q
            ax = rig.unit(q - p); sd = rig.unit(np.cross(ax, n)); V = np.array([c + sd * w * i + n * t * j for c in (p, q) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]); F = [[0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7], [0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7]]
            o.append((V, np.array(F, np.int32), forge.M[mt]))
        if kind == 'chair':
            tilt = rig.unit(n + l * .75); l2 = rig.unit(np.cross(tilt, d)); n = tilt
            for sg in (-1, 1): T([m + l2 * .20 * sg - d * .10, m + l2 * .20 * sg + d * .78], .017, 'metal')
            T([m - l2 * .20 + d * .78, m + l2 * .20 + d * .78], .017, 'metal'); T([m - l2 * .20 + d * .02, m + l2 * .20 + d * .02], .015, 'metal')
            slab(m + d * .50, m + d * .74, .19, .012, 'metal'); slab(m + d * .08, m + d * .40, .18, .014, 'metal')
        if kind == 'cane':
            p = a - d * .12; T([p, p + d * .5, p + d * .95], .016, 'wood'); T([p + d * .95, p + d * 1.03 + n * .05, p + d * 1.0 + n * .13, p + d * .90 + n * .14], .016, 'wood')
        if kind == 'belt':
            pts = [m + d * t + np.array([0, -.35 * max(0, t) ** 2, 0]) for t in (-.05, .2, .45, .7, .95)]
            for p, q in zip(pts, pts[1:]): slab(p, q, .055, .010, 'belt')
            c = pts[2]; slab(c - d * .11, c + d * .11, .115, .022, 'gold')
            for t in (.18, .72): c = m + d * t + np.array([0, -.35 * t * t, 0]); slab(c - d * .05, c + d * .05, .07, .02, 'gold')
        if kind == 'bottle':
            T([a - d * .02, a + d * .10], .018, 'bottle'); T([a + d * .12, a + d * .32], .042, 'bottle')
        return o
    return f
def framelist(kind):
    import clips, poses
    L = {'w': poses.LOOPS, 't': poses.LOOPS, 'r': poses.REF_LOOPS, 'm': poses.MGR_LOOPS}[kind]; out = []
    def add(f):
        if f not in out: out.append(f)
    for fs, _ in L.values(): [add(f) for f in fs]
    if kind in 'wt':
        for c in clips.CLIPS.values():
            for tr in (c['a'], c['d']): [add(k[1]) for k in clips.frames_for(tr, c['dur'])]
        for w, p in WEAPONS.items(): [add(k[1] + '+' + p) for k in clips.frames_for(clips.CLIPS[w]['a'], clips.CLIPS[w]['dur'])]
    return out
def one(a):
    os.environ['NUMBA_NUM_THREADS'] = '1'
    import forge, clips
    from PIL import Image
    name, (kind, look) = a; t0 = time.time(); os.makedirs(PART, exist_ok=True); os.makedirs(OUT, exist_ok=True)
    F = forge.Fighter(look); names = framelist(kind); rec = {}; x = y = h = 0; A = np.zeros((16000, WIDTH), np.uint8); B = np.zeros((16000, WIDTH), np.uint8); red = kind != 'm'
    for f in names:
        fid, _, pr = f.partition('+')
        i, b = F.render(clips.posedef(fid), w=None, h=None, blood=red, props=prop(pr) if pr else None); ax, ay = F.anchor
        ys, xs = np.nonzero(i); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; i = i[y0:y1, x0:x1]; b = b[y0:y1, x0:x1]; hh, ww = i.shape
        if x + ww > WIDTH: x = 0; y += h + 2; h = 0
        A[y:y + hh, x:x + ww] = i; B[y:y + hh, x:x + ww] = np.where((b > 0) & (i < 240), b * 4 + np.clip((i.astype(int) - 1) % 6, 1, 4) - 1, 0); rec[f] = [x, y, ww, hh, int(ax - x0), int(ay - y0)]; x += ww + 2; h = max(h, hh)
    H = y + h; A, B = A[:H], B[:H]
    def save(ix, pal, path):
        u = np.unique(np.append(ix, 0)); mp = np.zeros(256, np.uint8); mp[u] = np.arange(len(u)); im = Image.fromarray(mp[ix], 'P'); p = np.zeros((256, 3), np.uint8); p[:len(u)] = pal[u]; im.putpalette(p[:len(u)].tobytes()); im.save(path, 'PNG', optimize=True, transparency=0)
    if kind == 't': Image.fromarray(A, 'L').save(f'{PART}/{name}.png', 'PNG', optimize=True)
    else: save(A, F.pal, f'{OUT}/{name}.png')
    if red:                              # three stacked layers: level 1, what level 2 adds, what level 3 adds
        rp = np.zeros((256, 3), np.uint8); rp[1:5] = [(92, 8, 20), (140, 12, 24), (184, 18, 28), (214, 40, 40)]
        lay = np.concatenate([np.where(B // 4 == k, B % 4 + 1, 0) for k in (1, 2, 3)]).astype(np.uint8); lay[np.concatenate([B == 0] * 3)] = 0
        if name[0] == 't' and kind == 't' or kind in 'wr': save(lay, rp, f'{OUT}/{name}_blood.png')
    # portraits, with the hat on
    G = forge.Fighter(look, hat=True); P = {}
    for sz in (96, 48, 32):
        i, _ = G.render(dict(turn=52, hd=(0, -8, 0)), ppm=150 * sz / 64, w=sz, h=sz, ax=sz / 2, ay=sz / 2, cam=2, crop=(0, .04, .04), detail=True, ss=4 if sz < 90 else 3); P[f'p{sz}'] = i
    np.savez_compressed(f'{PART}/{name}.npz', pal=G.pal, rec=json.dumps(rec), size=[WIDTH, H], kind=kind, **P)
    return f'{name}: {len(names)} frames, sheet {WIDTH}x{H}, {time.time() - t0:.0f}s'
def index():
    import poses, clips, base64, paint
    from PIL import Image
    J = jobs(); N = {k: framelist(k) for k in 'wrm'}; S = {}; ids = [i for i in J if os.path.exists(f'{PART}/{i}.npz')]; cols = 8
    real = [i for i in ids if J[i][0] != 't']; at = np.zeros((-(-len(real) // cols) * 97, cols * 146, 4), np.uint8); import forge
    for k, i in enumerate(real):
        z = np.load(f'{PART}/{i}.npz'); X, Y = k % cols * 146, k // cols * 97
        for q, dx, dy in (('p96', 0, 0), ('p48', 97, 0), ('p32', 97, 49)): im = forge.to_rgba(z[q], z['pal']); at[Y + dy:Y + dy + im.shape[0], X + dx:X + dx + im.shape[1]] = im
    Image.fromarray(at).quantize(255, method=2, dither=0).save(f'{OUT}/portraits.png', 'PNG', optimize=True) if False else Image.fromarray(at).save(f'{OUT}/portraits.png', 'PNG', optimize=True)
    for i in ids:
        z = np.load(f'{PART}/{i}.npz'); kd = J[i][0]; r = json.loads(str(z['rec'])); S[i] = dict(k='w' if kd == 't' else kd, s=[int(v) for v in z['size']], f=[v for n in N['w' if kd == 't' else kd] for v in r[n]])
        if kd != 't': S[i]['p'] = real.index(i)
        else: S[i]['look'] = J[i][1]
    C = {}
    for n, c in clips.CLIPS.items():
        # each key: time, frame, x, y, mirrored. In-between drawings carry no x/y of their own.
        C[n] = dict(dur=c['dur'], hits=c['hits'], sfx=c['sfx'], shake=c['shake'], end=c['end'], **({'blood': c['blood']} if 'blood' in c else {}), **{w: [[round(k[0], 4), k[1], k[2], k[3], k[4]] for k in clips.frames_for(c[w], c['dur'])] for w in 'ad'})
    D = dict(names=N, sheets=S, clips=C, alias=clips.ALIAS, weapons=WEAPONS, loops=dict(w=poses.LOOPS, r=poses.REF_LOOPS, m=poses.MGR_LOOPS), clinch=clips.R, reach=clips.N, mats=paint.MATS, refLook={**REF, 'sheet': 'ref'}, myLook={**MINE, 'sheet': 'm_you'})
    open(f'{OUT}/index.js', 'w').write('// PROTOTYPE - NOT FOR PRODUCTION\n// Written by art/build.py: where every frame sits on its sheet, and the choreography of every move.\nwindow.SHEETS = ' + json.dumps(D, separators=(',', ':')) + ';\n')
    for i in ids:                        # rookie templates are recoloured in the browser, so they travel as script data
        if J[i][0] != 't': continue
        z = np.load(f'{PART}/{i}.npz'); import io; b = io.BytesIO(); a = np.zeros((96, 176), np.uint8); a[:96, :96] = z['p96']; a[:48, 96:144] = z['p48']; a[48:80, 96:128] = z['p32']; Image.fromarray(a, 'L').save(b, 'PNG', optimize=True)
        e = lambda v: 'data:image/png;base64,' + base64.b64encode(v).decode()
        open(f'{OUT}/{i}.js', 'w').write(f'// PROTOTYPE - NOT FOR PRODUCTION\n// Rookie template {i}, written by art/build.py: palette numbers, recoloured by pixel/sprites.js.\n(window.TPL = window.TPL || {{}}).{i} = {{ sheet: "{e(open(f"{PART}/{i}.png", "rb").read())}", faces: "{e(b.getvalue())}" }};\n')
    print('index:', len(S), 'sheets', os.path.getsize(f'{OUT}/index.js') // 1024, 'KB')
if __name__ == '__main__':
    a = sys.argv[1:]; J = jobs()
    if a != ['index']:
        todo = list(J) if a == ['all'] else a
        with Pool(min(4, len(todo))) as p:
            for r in p.imap_unordered(one, [(i, J[i]) for i in todo], chunksize=1): print(r, flush=True)
    index()
