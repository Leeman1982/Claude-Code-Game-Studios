# PROTOTYPE - NOT FOR PRODUCTION
# The sprite workshop: builds one wrestler (body, gear, hair, hat), poses them, and turns the
# render into hard-pixel arcade art: flat colour steps, one-pixel dark outline, stamped faces.
import numpy as np, numba as nb
import body, rig, raster, paint, muscle
from paint import M, MATS, NS, ramp
NBV = 13380
HEAD, HAND, LEG, LONG = 1.28, .42, 1.09, 1.055     # arcade proportions: head, hand, thigh and leg length against the body type
PPM = 53.0      # sprite pixels per metre: a six-footer stands about 96 px tall
SS = 4
REFV = body.morph(1, 1, .6, 1)[:NBV]                      # paint coordinates live on this body
def _attrs():
    B = body.BI; W = body.W[:NBV]
    grp = lambda ks: W[:, [i for b, i in B.items() if any(b.startswith(k) for k in ks)]].sum(1)
    aw = grp(['upperarm', 'lowerarm', 'wrist', 'metacarpal', 'finger'])
    hw = grp(['head', 'jaw', 'neck03', 'special', 'temporalis', 'oculi', 'orbicularis', 'oris', 'levator', 'risorius', 'eye', 'tongue'])
    H, T = body.joints(body.morph(1, 1, .6, 1)); a = np.zeros(NBV)
    for k, sg in (('L', 1), ('R', -1)):
        s = REFV[:, 0] * sg > .12; sh, el, wr = H['upperarm01.' + k], H['lowerarm01.' + k], H['wrist.' + k]
        t1 = ((REFV - sh) @ (el - sh)) / ((el - sh) @ (el - sh)); t2 = ((REFV - el) @ (wr - el)) / ((wr - el) @ (wr - el))
        fore = (REFV - el) @ rig.unit(rig.unit(el - sh) + rig.unit(wr - el)) > 0
        a[s] = np.where(fore, 1 + np.clip(t2, 0, 2), np.clip(t1, 0, 1))[s]
    return aw, a, hw
AW, AP, HW = _attrs()
AT = muscle.arm_angle(REFV)
def _parts():
    """One label per triangle: limbs, hands and single fingers, so lines can be drawn where they meet."""
    W = body.W[:NBV]; lab = np.zeros(NBV, np.int32); best = np.full(NBV, .0)
    names = [('head', 1), ('jaw', 1), ('special', 1)]; cols = {}
    for b, i in body.BI.items():
        k = 2 if b.endswith('.L') else 3 if b.endswith('.R') else 0; l = 4          # 4 = trunk
        if b.startswith('finger') : l = 20 + int(b[6]) * 2 + k % 2
        elif b.startswith(('wrist', 'metacarpal')): l = 8 + k
        elif b.startswith('lowerarm'): l = 12 + k
        elif b.startswith('upperarm'): l = 12 + k
        elif b.startswith('upperleg'): l = 14 + k
        elif b.startswith('lowerleg'): l = 14 + k
        elif b.startswith(('foot', 'toe')): l = 14 + k
        elif b.startswith(('head', 'jaw', 'special', 'temporalis', 'oculi', 'orbicularis', 'oris', 'levator', 'risorius', 'eye', 'tongue', 'neck03')): l = 1
        cols[l] = cols.get(l, 0) + W[:, i]
    ks = list(cols); return np.array(ks)[np.argmax(np.stack([cols[k] for k in ks], 1), 1)]
PART = _parts(); PART_T = PART[body.BODY_T].max(1).astype(np.int32)
AW_T = AW[body.BODY_T]
EYE_T = np.concatenate([body.tris('helper-l-eye'), body.tris('helper-r-eye')])

BODIES = {   # muscle, weight, ideal, extras, girth(arm, leg, torso w, torso d), leg length, overall, definition
    'lean':   dict(m=1.30, w=.56, arm=1.24, leg=1.16, tw=1.10, td=1.08, ll=.90, cut=1.0),
    'muscle': dict(m=1.65, w=.68, arm=1.38, leg=1.24, tw=1.18, td=1.14, ll=.88, cut=1.05),
    'heavy':  dict(m=1.15, w=1.10, arm=1.40, leg=1.34, tw=1.22, td=1.28, ll=.86, cut=.5, belly=.6),
    'giant':  dict(m=1.45, w=.92, arm=1.42, leg=1.32, tw=1.24, td=1.20, ll=.93, cut=.8, big=1.03),
    'stocky': dict(m=1.50, w=.95, arm=1.44, leg=1.36, tw=1.26, td=1.24, ll=.82, cut=.75, belly=.18),
    'fat':    dict(m=.60, w=1.75, arm=1.46, leg=1.46, tw=1.36, td=1.46, ll=.84, cut=.15, belly=1.35),
    'wiry':   dict(m=1.10, w=.42, arm=1.14, leg=1.08, tw=1.04, td=1.03, ll=.92, cut=.95),
    'roided': dict(m=2.0, w=.72, arm=1.52, leg=1.30, tw=1.26, td=1.18, ll=.86, cut=1.2),
    'female': dict(m=1.0, w=.50, arm=1.05, leg=1.06, tw=1.0, td=1.0, ll=.95, cut=.0, male=0),
}
def build_body(L):
    B = BODIES[L.get('body', 'lean')]; mus = B['m']; male = B.get('male', 1); wt = B['w']
    if L.get('gear') in ('suit', 'tux', 'striped'): mus = min(mus, .8)
    kw = dict(male=male, ideal=1, old=.35 if L.get('old') else 0, african=.9 if L.get('skin') in ('#6a4228', '#4a2c1c', '#5e3a26', '#7c4e30', '#9a6840') else 0, asian=.8 if L.get('asian') else 0)
    ex = {'nose/nose-scale-depth-incr': .25, 'chin/chin-width-incr': .45, 'chin/chin-prominent-incr': .35, 'head/head-square': .35 if male else 0, 'eyebrows/eyebrows-trans-forward': .5 if male else 0, 'arms/*-upperarm-shoulder-muscle-incr': .5 * min(1.4, mus) if male else .1,
          'torso/torso-vshape-incr': .5 if B['cut'] > .6 else 0, 'torso/torso-muscle-pectoral-incr': .55 * min(1.3, mus) if male else 0, 'torso/torso-muscle-dorsi-incr': .5 * min(1.3, mus)}
    if B.get('belly'): ex['stomach/stomach-pregnant-incr'] = B['belly'] * .62
    if B.get('belly', 0) > .8: ex.update({'neck/neck-double-incr': .8, 'head/head-fat-incr': .8})
    ex.update(L.get('face') or {})
    V = body.morph(muscle=min(1, mus), weight=min(1, wt), extra={k: v for k, v in ex.items() if v}, **kw)
    if mus > 1: V += (body.morph(muscle=1, weight=min(1, wt), **kw) - body.morph(muscle=.5, weight=min(1, wt), **kw)) * (mus - 1) * 1.1
    if wt > 1: V += (body.morph(muscle=min(1, mus), weight=1, **kw) - body.morph(muscle=min(1, mus), weight=.5, **kw)) * (wt - 1)
    H, T = body.joints(V)
    # stylise: thicker limbs and trunk, bigger head and hands, shorter legs
    def radial(p, q, k, w):
        d = rig.unit(q - p); r = V - p; al = r @ d; perp = r - al[:, None] * d; V[:] += perp * ((k - 1) * w)[:, None]
    W = body.W; bi = body.BI
    for k in 'LR':
        wu = W[:, [bi['upperarm01.' + k], bi['upperarm02.' + k]]].sum(1); wl = W[:, [bi['lowerarm01.' + k], bi['lowerarm02.' + k]]].sum(1)
        radial(H['upperarm01.' + k], H['lowerarm01.' + k], B['arm'], wu * np.r_[np.clip(.42 + 1.7 * AP, 0, 1), np.ones(len(V) - NBV)]); radial(H['lowerarm01.' + k], H['wrist.' + k], 1 + (B['arm'] - 1) * .9, wl)
        wt_ = W[:, [bi['upperleg02.' + k]]].sum(1); wc = W[:, [bi['lowerleg01.' + k], bi['lowerleg02.' + k]]].sum(1)
        radial(H['upperleg01.' + k], H['lowerleg01.' + k], B['leg'] * LEG, wt_ * .85); radial(H['lowerleg01.' + k], H['foot.' + k], 1 + (B['leg'] * LEG - 1) * .9, wc)
    tw = np.clip((V[:, 1] - .10) / .12, 0, 1) * np.clip((.70 - V[:, 1]) / .08, 0, 1); 
    V[:, 0] *= 1 + (B['tw'] - 1) * tw; V[:, 2] = V[:, 2] * (1 + (B['td'] - 1) * tw)
    nk = np.clip(1 - np.abs(V[:, 1] - .70) / .06, 0, 1) * (np.hypot(V[:, 0], V[:, 2] - .02) < .11); kk = 1.10 + .10 * min(1.5, mus) if male else 1.0
    V[:, 0] *= 1 + (kk - 1) * nk; V[:, 2] = .02 + (V[:, 2] - .02) * (1 + (kk - 1) * nk)
    hs = HEAD if male else HEAD - .06
    s = np.clip((V[:, 1] - H['neck03'][1]) / .035, 0, 1) * (np.hypot(V[:, 0], V[:, 2] - .04) < .2); c = np.array([0, H['neck03'][1] + .01, .035]); V += (V - c) * ((hs - 1) * s)[:, None]
    for k in 'LR':
        d = rig.unit(H['wrist.' + k] - H['lowerarm01.' + k]); q = ((V - H['wrist.' + k]) @ d > -.01) & (np.linalg.norm(V - H['wrist.' + k], axis=1) < .42) & (np.abs(V[:, 0]) > abs(H['wrist.' + k][0]) * .72); V[q] += (V[q] - H['wrist.' + k]) * (HAND + .30 * max(0, B['arm'] - 1) if male else HAND * .55)
    hy = H['upperleg01.L'][1]; q = V[:, 1] < hy; V[q, 1] = hy + (V[q, 1] - hy) * B['ll'] * LONG
    f = V[:, 1] < V[:NBV, 1].min() + .09; 
    for k, sg in (('L', 1), ('R', -1)):
        ff = f & (V[:, 0] * sg > 0) & (np.abs(V[:, 0]) < .3); cx = V[ff, 0].mean(); V[ff, 0] = cx + (V[ff, 0] - cx) * 1.15; V[ff, 2] *= 1.08
    V *= B.get('big', 1) * L.get('height', 1)
    return V, B

HL_Z = np.array([-.08, -.03, .0, .03, .055, .085, .12, .15]); HL_Y = np.array([.735, .738, .748, .800, .838, .862, .880, .888])
def scalp(C, style):
    y, z, ax = C[:, 1], C[:, 2], np.abs(C[:, 0]); s = (HW > .5) & (y > np.interp(z, HL_Z, HL_Y))
    ear = (ax > .073) & (y < .835) & (z > .02) & (z < .08)
    s &= ~ear
    if style == 'balding': s &= (y < .885 - .3 * np.maximum(0, z - .02))
    return s
def tube(pts, r0, r1, n=6):
    m = len(pts); d = np.gradient(pts, axis=0); d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9
    a = np.cross(d, [0.3, .2, .93]); a /= np.linalg.norm(a, axis=1)[:, None] + 1e-9; b = np.cross(d, a)
    r = np.linspace(r0, r1, m); r[0] *= .8; th = np.arange(n) * 2 * np.pi / n
    V = (pts[:, None] + r[:, None, None] * (np.cos(th)[None, :, None] * a[:, None] + np.sin(th)[None, :, None] * b[:, None])).reshape(-1, 3)
    T = [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + j] for i in range(m - 1) for j in range(n)] + [[i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for i in range(m - 1) for j in range(n)]
    T += [[(m - 1) * n, (m - 1) * n + j, (m - 1) * n + j + 1] for j in range(1, n - 1)]
    return V, np.array(T, np.int32)
def lathe(prof, sx, sz, n=20, warp=None):
    th = np.arange(n) * 2 * np.pi / n; V = np.array([[r * sx * np.sin(t), h, r * sz * np.cos(t)] for r, h in prof for t in th]); m = len(prof)
    if warp: V = warp(V)
    T = []
    for i in range(m - 1):
        for j in range(n): a, b, c, d = i * n + j, i * n + (j + 1) % n, (i + 1) * n + j, (i + 1) * n + (j + 1) % n; T += [[a, b, c], [b, d, c]]
    return V, np.array(T, np.int32)

class Fighter:
    def __init__(s, look, hat=False):
        L = s.L = dict(look); L['gear'] = {'military': 'suit', 'furcoat': 'suit', 'robe': 'tux'}.get(L.get('gear'), L.get('gear')); V, B = build_body(L); s.B = B; L['cut'] = B['cut'] * (0 if L.get('gear') in ('suit', 'tux', 'striped', 'longjohns') else 1)
        s.rig = rig.Rig(V); s.scale = B.get('big', 1) * L.get('height', 1)
        N = raster.vnormals(V[:NBV].astype(np.float32), body.BODY_T); dome, _ = muscle.field(REFV, AW, AP, HW, np.cos(AT), np.sin(AT), L.get('body') == 'female'); V[:NBV] += N * (.020 * (dome - .45) * (dome > 0) * L['cut'] * (.55 + .45 * (AW > .5)))[:, None]; s.rig = rig.Rig(V); N = raster.vnormals(V[:NBV].astype(np.float32), body.BODY_T); d = paint.lift(L, REFV, AW, AP, HW); s.V = V.copy(); s.V[:NBV] += N * d[:, None]
        s.rig.floor = s.V[:NBV, 1].min(); s.rig.ankle = s.rig.H['foot.L'][1] - s.rig.floor
        s.C = np.concatenate([REFV, AW[:, None], AP[:, None], HW[:, None], np.cos(AT)[:, None], np.sin(AT)[:, None]], 1).astype(np.float32)
        s.rigid = []         # (verts in rest space, tris, material): everything fixed to the skull
        s.locks = []; s._hair(N); s._hat(hat)
        lm = REFV.copy(); f = lambda p: int(np.argmin(((lm - p) ** 2).sum(1)))
        s.lm = dict(eL=f([.031, .821, .14]), eR=f([-.031, .821, .14]), mo=f([0, .752, .155]), ch=f([0, .73, .15]), no=f([0, .785, .165]), bL=f([.031, .84, .145]), bR=f([-.031, .84, .145]), top=f([0, .93, .05]), chest=f([0, .5, .13]), ear=f([-.083, .81, .045]))
        s.palette()
    def _hair(s, N):
        L = s.L; st = L.get('hair', 'short')
        if L.get('mask') or st == 'bald': st = 'bald' if st not in ('long', 'mullet', 'ponytail') or L.get('mask') else st
        hd = lambda y, z, x=0: np.array([x, y, z])
        s.style = st
        if st == 'bald': return
        C = REFV; sc = scalp(C, st); y, z, x = C[:, 1], C[:, 2], C[:, 0]; ax = np.abs(x); up = np.clip((y - .84) / .09, 0, 1); hatd = s.L.get('acc') in ('bandana',)
        h = np.full(NBV, .010); U = N.copy()
        nz = np.sin(x * 160 + z * 60) * np.sin(y * 150 + z * 130)
        if st == 'buzz' or st == 'balding': h[:] = .005
        if st in ('short', 'mullet'): h = .010 + .014 * up + .006 * nz
        if st == 'flattop': h = np.where(up > .35, np.maximum(.012, (.972 - y)), .009); U = np.where((up > .35)[:, None], np.array([0, 1., 0]) + .25 * N * [1, 0, 1], N)
        if st == 'pompadour': h = .012 + .050 * up * np.clip((z - .02) / .10, 0, 1); U = N * .6 + np.array([0, .8, .15])
        if st == 'afro': h = np.full(NBV, .062) + .008 * nz; h[y < .80] = .035
        if st == 'curly': h = .026 + .012 * nz + .010 * up
        if st == 'jheri': h = .022 + .010 * nz
        if st in ('long', 'ponytail', 'braids'): h = .012 + .010 * up + .004 * nz
        if st == 'mohawk': sc = sc & (ax < .030); h = np.where(ax < .017, .062 + .006 * np.sin(z * 150), .0); U = N * .5 + np.array([0, .6, -.05])
        if hatd: h = np.minimum(h, .004)
        U = U / np.linalg.norm(U, axis=1)[:, None]; S = s.scale
        T = body.BODY_T[sc[body.BODY_T].all(1)]
        # edge vertices taper to the skin
        cnt = np.zeros(NBV); allc = np.zeros(NBV); np.add.at(cnt, T.ravel(), 1); np.add.at(allc, body.BODY_T.ravel(), 1); edge = (cnt < allc)
        Vh = s.V[:NBV] + U * (np.where(edge, .002, h) * S)[:, None]; use = np.unique(T); mp = np.zeros(NBV, int); mp[use] = np.arange(len(use))
        s.rigid.append((Vh[use], mp[T].astype(np.int32), M['hair']))
        r = np.random.RandomState(L.get('seed', 5))
        def root(ang, yy): # nearest scalp vertex at an angle around the head (0 = back) and height
            p = np.array([np.sin(ang) * .085, yy, .045 - np.cos(ang) * .10]); q = np.where(sc)[0]; return q[np.argmin(((C[q] - p) ** 2).sum(1))]
        ln = dict(mullet=(.17, .24, 1.15), long=(.24, .34, 1.75), braids=(.22, .30, 1.8), jheri=(.10, .15, 1.8)).get(st)
        if ln:
            for row, yy in enumerate((.86, .81, .765)):
                k = 13 if st != 'braids' else 8
                for i in range(k):
                    a = (i / (k - 1) * 2 - 1) * ln[2] + r.uniform(-.06, .06)
                    if row == 2 and abs(a) > 1.15: continue
                    s.locks.append((root(a, yy + .03 * abs(a) * (row == 2)), r.uniform(ln[0], ln[1]) * (1.12 - .10 * row), .021 if st != 'braids' else .012, r.uniform(-.25, .25)))
        if st == 'ponytail':
            for i in range(5): s.locks.append((root(r.uniform(-.1, .1), .875), .27 + r.uniform(-.03, .03), .020, r.uniform(-.2, .2)))
    def _hat(s, on):
        a = s.L.get('acc'); c = np.array([0, .872, .045])
        if not on and s.L.get('gear') not in ('suit', 'tux', 'striped'):
            if a not in ('bandana', 'headband'): return
        J = s.rig.H['neck03'][1] / s.scale; hs = HEAD if s.L.get('body') != 'female' else HEAD - .06
        def put(V, T, m):  # rest coordinates of the reference head -> this body's head
            top = s.V[s_lmtop, :]; base = REFV[s_lmtop]
            s.rigid.append(((V - base) * hs * s.scale + top, T, M[m]))
        s_lmtop = int(np.argmin(((REFV - [0, .93, .05]) ** 2).sum(1)))
        def add(prof, sx, sz, m, warp=None, off=(0, 0, 0)): V, T = lathe(prof, sx, sz, 24, warp); put(V + c + np.array(off), T, m)
        if a == 'cowboyhat':
            def curl(V): V[:, 1] += np.clip(np.abs(V[:, 0]) - .09, 0, 1) ** 1 * .55 - np.clip(np.abs(V[:, 2]) - .10, 0, 1) * .25; return V
            add([(.093, .012), (.205, .0), (.21, .006), (.095, .022)], .92, 1.12, 'acc', curl); add([(.097, .0), (.095, .05), (.088, .10), (.070, .128), (.02, .108)], .92, 1.08, 'acc'); add([(.0985, .010), (.098, .034)], .93, 1.09, 'acc2')
        if a == 'fedora':
            add([(.093, .010), (.150, -.004), (.153, .003), (.095, .018)], .98, 1.12, 'acc'); add([(.097, .0), (.094, .05), (.084, .092), (.05, .10), (.01, .085)], .92, 1.08, 'acc'); add([(.099, .008), (.098, .036)], .93, 1.09, 'acc2')
        if a == 'tophat': add([(.093, .012), (.148, .002), (.150, .010), (.095, .020)], 1, 1.1, 'acc'); add([(.093, .0), (.088, .07), (.096, .165), (.0, .168)], .95, 1.06, 'acc'); add([(.096, .012), (.093, .042)], .95, 1.06, 'acc2')
        if a == 'crown':
            V, T = lathe([(.092, -.006), (.094, .030), (.098, .060)], .95, 1.08, 24); V[48:, 1] += .032 * (np.arange(24) % 4 == 0) - .012 * (np.arange(24) % 4 == 2); put(V + c, T, 'gold')
        if a == 'helmet':
            add([(.104, -.030), (.106, .0), (.098, .045), (.070, .085), (.0, .098)], .95, 1.10, 'acc'); add([(.108, -.032), (.110, -.012)], .95, 1.10, 'acc2')
        if a == 'feathers':
            for i in range(9):
                t = (i - 4) * .30; p = np.array([[np.sin(t) * .06, -.01, -.03], [np.sin(t) * .13, .06 + .02 * np.cos(t), -.05], [np.sin(t) * .20, .10 + .08 * np.cos(t), -.07], [np.sin(t) * .25, .10 + .15 * np.cos(t), -.10]]); V, T = tube(p + c, .016, .012, 5); put(V, T, 'acc' if i % 2 else 'white')
            add([(.094, -.004), (.095, .022)], .95, 1.08, 'acc2')
        if a == 'bandana':
            for i in range(2): V, T = tube(np.array([[.0, .862, -.055], [.02 * (i * 2 - 1), .83, -.10], [.035 * (i * 2 - 1), .78, -.115]]), .014, .008, 5); put(V, T, 'acc')
        if a == 'headband':
            for i in range(2): V, T = tube(np.array([[.0, .855, -.055], [.02 * (i * 2 - 1), .82, -.10], [.040 * (i * 2 - 1), .76, -.105]]), .010, .006, 5); put(V, T, 'acc')
    def palette(s):
        L = s.L; sk = L.get('skin', '#e0a070'); sk = paint.SKIN.get(sk, sk); hc = L.get('hairColor', '#3a2410')
        if hc in ('#1a1208', '#181818', '#101010'): hc = '#30241c'
        if hc in ('#3a2410',): hc = '#4a3018'
        fixb = lambda c: {'#181818': '#33333c', '#101010': '#2e2e36'}.get(c, c) if c else c
        mk = L.get('mask') or {}; fp = L.get('facepaint'); fc = {'skull': ('#f0f0ec', '#26222e'), 'stripes': (L.get('gearColor'), L.get('gearColor2') or '#f0f0f0'), 'star': (L.get('gearColor'), '#fff'), 'demon': ('#d02020', '#26222e'), 'warpaint': ('#e03020', '#f0f0f0')}.get(fp, ('#ffffff', '#202020'))
        g, g2 = fixb(L.get('gearColor', '#c02020')), fixb(L.get('gearColor2') or '#f0f0f0')
        if L.get('gear') == 'striped': g, g2 = '#33333c', '#33333c'
        c = dict(hair=hc, gear=g, gear2=g2, boots=fixb(L.get('boots') or '#181818'), lace='#e8e8e8' if L.get('boots') not in ('#f0f0f0', '#ffffff') else '#b8bcc8', knee=fixb(L.get('kneepads') or '#f0f0f0'), tape=fixb(L.get('wristtape') or '#f0f0f0'),
                 white='#eeeeee', black='#2c2c36', gold='#e8b020', mask=fixb(mk.get('color') or g), mask2=fixb(mk.get('color2') or '#f0f0f0'), paint=fixb(fc[0]), paint2=fixb(fc[1]), shirt='#f0f0f0', ink='#4a5a86', metal='#a8b0bc', wood='#a86a34',
                 eyew='#f4f0e8', eyed='#241c28', glass='#2a2a3c', belt='#4a3426', mouth='#5a1c22', blood='#c01018', bottle='#2f7a3a')
        acc = {'cowboyhat': '#8a5a30', 'fedora': '#4a4a58', 'tophat': '#33333c', 'helmet': '#f0c020' if L.get('gear') == 'overalls' else '#8a8f98', 'armband': '#e8b020', 'glove': '#33333c'}.get(L.get('acc'), g2 if g2 != sk else g)
        c['acc'] = fixb(L.get('accColor') or acc); c['acc2'] = '#c02828' if L.get('acc') in ('fedora', 'tophat') else '#e8b020'
        P = np.zeros((256, 3), np.uint8); R = {}
        for m, i in M.items():
            if m == 'skin': r = ramp(sk, 'skin')
            elif m == 'lips': r0 = ramp(sk, 'skin'); r = [tuple(int(v) for v in (q[0] * .92, q[1] * .66, q[2] * .68)) for q in r0]
            elif m in ('brow', 'lash'): r0 = ramp(hc if m == 'brow' and hc not in ('#f4ecb0', '#eeeeee') else sk, 'skin'); r = [tuple(int(v * .62) for v in q) for q in r0]
            else: r = ramp(c[m])
            for k in range(NS): P[1 + i * NS + k] = r[k]
        P[250] = (22, 14, 24); P[251] = ramp(sk, 'skin')[0]
        s.pal = P; s.ink = tuple(int(v) for v in P[250])
    # -------------------------------------------------------------- render
    def render(s, pose, ppm=PPM, ss=SS, w=200, h=200, ax=100, ay=170, cam=9, crop=None, blood=False, detail=False, props=None, ground=True, light=(.42, .60, .68)):
        """Returns (index image h*w, blood level image). The feet anchor sits at (ax, ay)."""
        G = s.rig.solve(pose); X = s.rig.skin(G, s.V[:NBV])[:NBV]
        cp = np.radians(cam); U = np.array([np.sin(cp), np.cos(cp), 0]); F = np.array([np.cos(cp), -np.sin(cp), 0]); Rt = np.array([0, 0, 1.])
        S = ppm * ss; dy = 0
        if ground and pose.get('gnd'): dy = -X[:, 1].min()
        if 'lift' in pose: dy += pose['lift'] * s.rig.leg
        X[:, 1] += dy
        if w is None:                           # crop the canvas to the pose
            u, v = X @ Rt * ppm, X @ U * ppm; mg = 21 if s.locks or s.style == 'ponytail' else 5; ex = 48 if props else 0
            ax, ay = int(-u.min()) + mg + ex, int(v.max()) + mg + ex; w, h = ax + int(u.max()) + mg + 1 + ex, ay + int(-v.min()) + mg + 1
        s.anchor = (ax, ay)
        W_, H_ = w * ss, h * ss
        o = np.array([0, 0, 0.])
        if crop is not None:                    # head-and-shoulders framing
            R, p = G['head']; cc = p + R @ (np.array(crop) * s.scale); cc[1] += dy; o = cc
        def pr(Y): Y = Y - o; return np.stack([Y @ Rt * S + ax * ss, ay * ss - Y @ U * S, Y @ F], 1).astype(np.float32)
        zb, ab, ib = raster.buffers(W_, H_, 11)
        N = raster.vnormals(X, body.BODY_T); raster.raster(pr(X), body.BODY_T, np.concatenate([N, s.C], 1).astype(np.float32), PART_T + 100, W_, H_, zb, ab, ib)
        Rh, ph = G['head']; h0 = s.rig.H['head']
        def extra(V, T, m):
            if not len(T): return
            Nn = raster.vnormals(V.astype(np.float32), T); A = np.concatenate([Nn, np.zeros((len(V), 8), np.float32)], 1).astype(np.float32)
            raster.raster(pr(V), T, A, np.full(len(T), m, np.int32), W_, H_, zb, ab, ib)
        for V, T, m in s.rigid: Y = (V - h0) @ Rh.T + ph; Y[:, 1] += dy; extra(Y, T, m)
        if detail:
            Ev = np.unique(EYE_T); Y = (s.rig.V[Ev] - h0) @ Rh.T + ph; Y[:, 1] += dy; mp = np.zeros(EYE_T.max() + 1, int); mp[Ev] = np.arange(len(Ev)); extra(Y, mp[EYE_T].astype(np.int32), M['eyew'])
        Rc, pc = G['spine01']; c0 = s.rig.H['spine01']; grav = np.array([0, -1., 0]); wind = np.array([-pose.get('wind', (0, 0))[0] * 0, pose.get('wind', (0, 0))[1], pose.get('wind', (0, 0))[0]])
        for vi, ln, rad, wob in s.locks:
            q = s.V[vi]; p = (q - h0) @ Rh.T + ph; n0 = Rh @ rig.unit(q - s.rig.V[s.lm['top']] + np.array([0, .10, 0]) * s.scale); pts = [p - n0 * .01]; d = rig.unit(n0 * .7 - Rh[:, 1] * .7); st = ln * s.scale / 7
            for i in range(7):
                d = rig.unit(d * .52 + (grav + wind) * .48 + Rh[:, 0] * .05 * wob); p = p + d * st
                loc = Rc.T @ (p - pc) + c0; r_ = loc / s.scale
                if r_[1] < .672 and abs(r_[0]) < .25 and -.125 < r_[2] < .10:       # rest on the back and shoulders
                    if r_[2] < .015: r_[2] = -.128
                    else: r_[1] = .672
                    p = pc + Rc @ (r_ * s.scale - c0)
                hl = Rh.T @ (p - ph) + h0; c = (hl / s.scale - np.array([0, .80, .045])); rr = np.linalg.norm(c / np.array([.105, .15, .125]))
                if rr < 1: hl = (np.array([0, .80, .045]) + c / max(rr, .2)) * s.scale; p = ph + Rh @ (hl - h0)
                pts.append(p)
            P = np.array(pts); P[:, 1] += dy; V, T = tube(P, rad * s.scale, rad * .45 * s.scale); extra(V, T, M['hair'])
        for V, T, m in (props(s, G, dy) if props else []): extra(V, T, m)
        lab = np.where(ib >= 100, ib - 100, np.where(ib >= 0, 60, 0)).astype(np.int8); ib = np.where(ib >= 100, 0, ib); hit = ib >= 0; n = ab[..., :3]; nx, ny, nz = n[hit] @ Rt, n[hit] @ U, -(n[hit] @ F)
        nl = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-9; nx, ny, nz = nx / nl, ny / nl, nz / nl
        C = ab[hit][:, 3:]; own = ib[hit]; mat = own.astype(np.int8).copy(); et = np.zeros(len(mat), np.float32); b0 = own == 0
        mat[b0], et[b0] = paint.paint(s.L, C[b0, :3], C[b0, 3], C[b0, 4], C[b0, 5])
        lt = np.array(light); lt /= np.linalg.norm(lt)
        d = nx * lt[0] + ny * lt[1] + nz * lt[2]; L = .235 + .56 * np.clip(d, -.40, 1)
        hv = np.array([lt[0], lt[1], lt[2] + 1]); hv /= np.linalg.norm(hv); sp = np.clip(nx * hv[0] + ny * hv[1] + nz * hv[2], 0, 1)
        L += np.where(mat == M['skin'], .17 * sp ** 9, .16 * sp ** 9)
        im = np.zeros((H_, W_), np.float32); im[hit] = zb[hit]; wv = hit.astype(np.float32); cav = np.zeros(len(mat), np.float32)
        for rad, k, cl in ((.016, 9.0, .013), (.040, 4.6, .034)):      # ridges catch light, creases go dark
            sg = max(1., rad * S); bl = gauss(im, sg) / np.maximum(gauss(wv, sg), 1e-3); cav += np.clip(bl[hit] - zb[hit], -cl, cl) * k
        L = L + cav * (1.0 if s.L['cut'] > .3 else .7) - et * .42
        cut = min(1.1, .30 + .75 * s.B['cut']); dm = np.zeros(len(mat), np.float32); ln = np.zeros(len(mat), np.float32); c0 = C[b0]
        dm[b0], ln[b0] = muscle.field(c0[:, :3], c0[:, 3], c0[:, 4], c0[:, 5], c0[:, 6], c0[:, 7], s.L.get('body') == 'female')
        mk = np.where(mat == M['skin'], 1., np.where((mat == M['gear']) | (mat == M['gear2']), .45, 0.)) * (dm > 0) * cut * (0 if detail and False else 1)
        L = L + mk * (.30 * (dm - .5) * np.clip(.55 + d, .25, 1.2) - .30 * ln)
        skn = mat == M['skin']; w = np.clip(s.B['cut'], .35, 1) * (dm > 0)
        flat = .25 + .34 * np.clip(d, -.35, 1) + cav * .8 - et * .46                     # skin: broad warm middle...
        shine = np.clip((dm - .70) / .22, 0, 1) * np.clip((sp - .74) / .2, 0, 1)            # ...and one small oval of shine per muscle
        Ls = flat + w * (.34 * (dm - .5) * np.clip(.5 + d, .2, 1.1) - .32 * ln + .30 * shine) + (1 - w) * .20 * sp ** 9
        Ls = Ls + .09 * ((C[:, 4] > 1.85) & (C[:, 3] > .5))                                  # hands read brighter than the forearm
        L = np.where(skn, Ls, L)
        if detail:                       # iris on the eyeballs
            pass
        shade = np.zeros((H_, W_), np.float32); shade[hit] = L; mm = np.full((H_, W_), -1, np.int8); mm[hit] = mat
        bl = np.zeros((H_, W_), np.int8)
        lab[(lab > 0) & (mm == M['hair'])] = 61
        if blood: bl[hit] = bloodmap(C, own, b0, mat)
        idx, dep, bo, lb = pixelise(mm, shade, zb, bl, lab, ss, len(MATS))
        s.dbg = (G, X, zb, pr, dy)
        if detail: s._eyes_big(idx, G, X, pr, ss, zb)
        else: s._face(idx, X, N, pr, ss, zb, F, U, Rt)
        idx = finish(idx, dep, lb, .055)
        return idx, bo
    def _pt(s, i, X, pr, ss): p = pr(X[i:i + 1])[0]; return p[0] / ss, p[1] / ss, p[2]
    def _face(s, idx, X, N, pr, ss, zb, F, U, Rt):
        """Stamps the features by hand: brow, eye, nose, cheek, mouth and ear, as an arcade artist would place them."""
        L = s.L; lm = s.lm; e = {k: s._pt(lm[k], X, pr, ss) for k in lm}; up = np.array([e['top'][0] - e['ch'][0], e['top'][1] - e['ch'][1]]); up = up / max(1e-6, np.hypot(*up))
        h, w = idx.shape; fem = L.get('body') == 'female'
        def vis(k, tol=.035):
            x, y, z = e[k]; xi, yi = int(x * ss), int(y * ss); return 0 <= xi < w * ss and 0 <= yi < h * ss and z < zb[yi, xi] + tol
        fwd = rig.unit(np.cross(X[lm['eL']] - X[lm['eR']], X[lm['top']] - X[lm['ch']])); fv = -(fwd @ F)
        if fv < -.35: return
        an = np.arctan2(up[1], up[0]); sq = np.round(an / (np.pi / 2)) * np.pi / 2; square = abs(an - sq) < .62
        if square: up = np.round(np.array([np.cos(sq), np.sin(sq)]))      # keep a nearly upright face on the pixel grid
        rt = np.array([-up[1], up[0]])              # screen-space 'toward the face front' axis
        if (rt @ np.array([fwd @ Rt, -(fwd @ U)])) < 0: rt = -rt
        HAIR = M['hair']; SK = M['skin']
        def put(o, a, b, v, skin=False):            # a pixels toward the face front, b pixels up, from landmark o
            xi, yi = int(np.floor(o[0] + rt[0] * a + up[0] * b)), int(np.floor(o[1] + rt[1] * a + up[1] * b))
            if 0 <= xi < w and 0 <= yi < h and idx[yi, xi] > 0:
                m = (int(idx[yi, xi]) - 1) // NS
                if m == HAIR and v // NS != HAIR and L.get('beard') in (None, 'none', 'stubble'): return
                if skin and m not in (SK, M['lips'], M['lash'], M['brow']): return
                idx[yi, xi] = v
        T = lambda m, k: 1 + M[m] * NS + k
        paint_ = L.get('facepaint'); mask = L.get('mask'); beard = L.get('beard') not in (None, 'none', 'stubble')
        brow = T('paint2', 0) if paint_ == 'skull' else T('brow', 0)
        KEY = {'B': brow, 'W': T('eyew', 5), 'P': T('eyed', 0), 'M': T('mouth', 0), 'R': T('lips', 2), 'r': T('lips', 3), 'L': T('lash', 0), **{str(k): T('skin', k) for k in range(6)}}
        gap = 0
        if 'eL' in e and vis('eL', .05) and fv > .12: gap = int(round((np.array(e['eL'][:2]) - np.array(e['eR'][:2])) @ rt))
        if not vis('eR', .06): return
        o = e['eR']; hard = set('BWPMRrL')
        if L.get('acc') == 'sunglasses' and L.get('gear') in ('suit', 'tux'):
            for g in (0, gap) if gap >= 3 else (0,):
                for a in (-1, 0, 1): put(o, g + a, 0, T('glass', 4 if a == -1 else 1)); put(o, g + a, 1, T('glass', 0))
            put(o, 2, 1, T('glass', 0))
            skip_eyes = True
        else: skip_eyes = False
        if mask:
            for g in (0, gap) if gap >= 2 else (0,): put(o, g, 0, KEY['W']); put(o, g + 1, 0, KEY['P'])
            return
        wide = gap >= 3; name = ('fem' if fem else 'man') + ('3' if wide else '')
        for r, row in enumerate(FACE[name]):
            b = 3 - r
            for c, ch in enumerate(row):
                a = c - 3
                if ch in '. ' or skip_eyes and ch in 'BWPL': continue
                if wide and a > 2: a += gap - 4       # the far side moves with the real distance between the eyes
                if L.get('acc') == 'eyepatch' and a < 2 and b in (0, 1, 2): continue
                if ch in hard or not (paint_ and b > -4): put(o, a, b, KEY[ch], ch not in 'BWPLM' and not (ch in 'Rr'))
        if fv < .80 and vis('ear', .05):
            o = e['ear']; put(o, 0, 0, KEY['1'], True); put(o, 0, 1, KEY['4'], True); put(o, -1, 0, KEY['3'], True); put(o, 0, -1, KEY['3'], True)
    def _eyes_big(s, idx, G, X, pr, ss, zb):
        h, w = idx.shape; R, p = G['head']; h0 = s.rig.H['head']
        for k in 'LR':
            c = s.rig.V[np.unique(body.tris('helper-%s-eye' % k.lower()))]; q = c[np.argmax(c[:, 2])] + np.array([0, -.0005, 0]); Y = (R @ (q - h0) + p)[None]; Y[:, 1] += s.dbg[4]; x, y, z = pr(Y)[0]; x /= ss; y /= ss
            for dx in (-1, 0, 1):
                for dyy in (-1, 0, 1):
                    xi, yi = int(x) + dx, int(y) + dyy
                    if 0 <= xi < w and 0 <= yi < h and (int(idx[yi, xi]) - 1) // NS == M['eyew'] and abs(dx) + abs(dyy) < 2: idx[yi, xi] = 1 + M['eyed'] * NS + (0 if dx == 0 else 3)
            if s.L.get('acc') == 'sunglasses':
                r = .024 * s.scale * pr(np.array([[0, 0, 1.]]))[0][0] * 0 + 4.2 * (w / 64)
                for yi in range(h):
                    for xi in range(w):
                        if idx[yi, xi] > 0 and abs(xi - x) < r and -r * .62 < yi - y < r * .66 and not (abs(xi - x) > r * .8 and yi - y > r * .3): idx[yi, xi] = 1 + M['glass'] * NS + (4 if (xi - x) + (yi - y) < -r * .6 else 2 if yi < y else 1)

def bloodmap(C, own, b0, mat):
    x, y, z = C[:, 0], C[:, 1], C[:, 2]; hw = C[:, 5]; aw = C[:, 3]; o = np.zeros(len(x), np.int8); wv = .006 * np.sin(y * 130)
    f = b0 & (hw > .5) & (z > .05) & (y > .70); tor = b0 & (aw < .5) & (hw <= .5) & (z > .0)
    o[tor & (y > .30) & (y < .70) & ((np.abs(x + .03 + wv) < .022) | (np.abs(x - .05 - wv) < .016) & (y > .42) | (y > .57 + .05 * np.sin(x * 60)) & (np.abs(x) < .13))] = 3
    o[f] = 3; o[f & (np.abs(x + .012 + wv) < .040)] = 2; o[f & (y > .85) & (np.abs(x) < .055)] = 2
    o[f & ((np.abs(x + .018 + wv) < .013) | (np.abs(x + .044 - wv) < .008) & (y > .77) | (y > .868) & (np.abs(x + .02) < .034))] = 1
    e = f & (np.hypot(np.abs(x) - .031, (y - .821) * 1.8) < .016); o[e] = 0
    return o
@nb.njit(cache=True, fastmath=True)
def _g1(a, k, out):
    h, w = a.shape; r = len(k) // 2
    for y in range(h):
        for x in range(w):
            t = 0.
            for i in range(-r, r + 1):
                q = x + i
                if 0 <= q < w: t += a[y, q] * k[i + r]
            out[y, x] = t
def gauss(a, sg):
    r = int(sg * 2.2) + 1; k = np.exp(-.5 * (np.arange(-r, r + 1) / sg) ** 2).astype(np.float32); k /= k.sum(); o = np.empty_like(a); _g1(a, k, o); p = o.T.copy(); q = np.empty_like(p); _g1(p, k, q); return q.T.copy()
THR = np.array([.20, .335, .475, .635, .815], np.float32)
@nb.njit(cache=True)
def pixelise(mm, sh, zb, bl, lab, ss, nm):
    h, w = mm.shape[0] // ss, mm.shape[1] // ss; idx = np.zeros((h, w), np.uint8); dep = np.full((h, w), 1e9, np.float32); bo = np.zeros((h, w), np.uint8); lb = np.zeros((h, w), np.uint8); cl = np.zeros(64, np.int64); cnt = np.zeros(nm, np.int64); sm = np.zeros(nm); T = (.20, .335, .48, .655, .86)
    for y in range(h):
        for x in range(w):
            cnt[:] = 0; cl[:] = 0; sm[:] = 0.; tot = 0; dz = 0.; b3 = np.zeros(4, np.int64)
            for j in range(ss):
                for i in range(ss):
                    m = mm[y * ss + j, x * ss + i]
                    if m >= 0: cnt[m] += 1; sm[m] += sh[y * ss + j, x * ss + i]; tot += 1; dz += zb[y * ss + j, x * ss + i]; b3[bl[y * ss + j, x * ss + i]] += 1; cl[lab[y * ss + j, x * ss + i]] += 1
            if tot * 2 < ss * ss: continue
            b = 0
            for m in range(nm):
                if cnt[m] > cnt[b]: b = m
            L = sm[b] / cnt[b]; k = 0
            for t in T:
                if L > t: k += 1
            idx[y, x] = 1 + b * 6 + k; dep[y, x] = dz / tot; lb[y, x] = np.argmax(cl)
            q = 0
            if b3[0] < tot * .55:
                q = 1
                for t in (2, 3):
                    if b3[t] > b3[q]: q = t
            bo[y, x] = q
    return idx, dep, bo, lb
# The face, pixel by pixel. Column 4 is the near eye, rows run from the forehead (3) down to the jaw (-7).
# 0-5 skin tones, B brow, W white of the eye, P pupil, M mouth, R/r lips, L lash; '.' keeps what the light drew.
FACE = {
    'man3': ("..34554..", ".BB3444B.", "..1BB3BB.", "..2WP3WP.", "..332443.", ".444245..", "..43101..", "..32222..", "..3MMMM..", "...3443..", "...2332.."),
    'man':  ("..3455...", ".BB344...", "..1BB4...", "..2WP4...", "..3324...", ".44425...", "..4310...", "..3222...", "...3MMM..", "...344...", "...233..."),
    'fem3': ("..44554..", ".LL4444L.", "..444444.", ".LLWP4LWP", "..444444.", ".344444..", "..44323..", "..43333..", "...4RRR..", "...4rr4..", "...3443.."),
    'fem':  ("..4455...", ".LL444...", "..4444...", ".LLWP4...", "..4444...", ".34444...", "..4432...", "..4333...", "...4RR...", "...4rr...", "...344..."),
}
@nb.njit(cache=True)
def finish(idx, dep, lab, gap):
    """Remove lone pixels, draw the line where one body part crosses another, and add the outer outline."""
    h, w = idx.shape; o = idx.copy(); D4 = ((0, 1), (0, -1), (1, 0), (-1, 0))
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            v = idx[y, x]
            if v == 0 or v > 200: continue
            m = (v - 1) // 6; k = (v - 1) % 6
            if m in (20, 21, 27): continue          # eyes and mouth are single pixels on purpose
            same = 0; s2 = 0; c = 0
            for d in D4:
                q = idx[y + d[0], x + d[1]]
                if q and (q - 1) // 6 == m:
                    c += 1; s2 += (q - 1) % 6
                    if (q - 1) % 6 == k: same += 1
            if same == 0 and c >= 3: o[y, x] = 1 + m * 6 + int(s2 / c + .5)
    r = o.copy()
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            v = o[y, x]
            if v == 0:                              # outline: dark skin tone beside skin, ink beside everything else
                n = 0; sk = 0
                for d in D4:
                    q = o[y + d[0], x + d[1]]
                    if q: n += 1; sk += (q - 1) // 6 == 0
                if n: r[y, x] = 251 if sk * 2 > n else 250
                continue
            if v > 240: continue
            m = (v - 1) // 6
            if m in (20, 21, 27): continue
            g = 0.; fing = False; l = lab[y, x]
            for d in D4:
                if not o[y + d[0], x + d[1]]: continue
                e = dep[y, x] - dep[y + d[0], x + d[1]]; q = lab[y + d[0], x + d[1]]
                if q != l and e > 0:
                    if l >= 20 and l < 40 and q >= 20 and q < 40: fing = fing or (e > 0 and abs(int(l) - int(q)) >= 2)
                    elif e > .022: e = max(e, gap * 1.01)
                g = max(g, e)
            if g > gap * 3: r[y, x] = 250 if m else 251
            elif g > gap: r[y, x] = 1 + m * 6
            elif fing: r[y, x] = 1 + m * 6
    f = r.copy()
    for y in range(1, h - 1):                       # a line pixel standing on its own is a speck: take it out
        for x in range(1, w - 1):
            v = r[y, x]; q = o[y, x]
            if 0 < v < 240 and lab[y, x] not in (1, 60) and (v - 1) // 6 == 0 and (v - 1) % 6 <= 1:      # dark dot on bright skin
                n = 0; t2 = 0
                for a in (-1, 0, 1):
                    for b in (-1, 0, 1):
                        t = r[y + a, x + b]
                        if (a or b) and 0 < t < 7 and t - 1 >= 3: n += 1; t2 = max(t2, 0) + t - 1
                if n >= 6: f[y, x] = 1 + t2 // n; continue
            if v == q or q == 0 or q > 240 or lab[y, x] == 1: continue
            n = 0
            for a in (-1, 0, 1):
                for b in (-1, 0, 1):
                    t = r[y + a, x + b]
                    if (a or b) and t and ((t > 240) or (t - 1) % 6 <= 1): n += 1
            if n < 2: f[y, x] = q
    return f
def to_rgba(idx, pal):
    o = np.zeros(idx.shape + (4,), np.uint8); o[..., :3] = pal[idx]; o[..., 3] = (idx > 0) * 255; return o
