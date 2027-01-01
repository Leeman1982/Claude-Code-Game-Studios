# PROTOTYPE - NOT FOR PRODUCTION
# Poses the body: root + spine + head angles, two-bone IK for arms and legs, finger curl.
# Axes: x = body left, y = up, z = forward (screen right). The viewer stands at -x.
import numpy as np
from body import BONES, BI, RIG, W, joints, NV
NB = 13380
FS = 1
W32 = W.astype(np.float32)
def Rx(a): c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def Ry(a): c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def Rz(a): c, s = np.cos(a), np.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def Raxis(u, a):
    u = unit(u); K = np.array([[0, -u[2], u[1]], [u[2], 0, -u[0]], [-u[1], u[0], 0]])
    return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
def unit(v): return v / max(1e-9, np.linalg.norm(v))
def frame(d, n):
    d = unit(d); n = n - d * (n @ d)
    if np.linalg.norm(n) < 1e-6: n = np.cross(d, [0.3, 0.5, 0.81])
    n = unit(n); return np.stack([d, n, np.cross(d, n)], 1)
def partial(R, f):
    """The rotation R scaled to fraction f of its angle."""
    a = np.arccos(np.clip((np.trace(R) - 1) / 2, -1, 1))
    if a < 1e-5: return np.eye(3)
    ax = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]])
    if np.linalg.norm(ax) < 1e-6: return R if f > .5 else np.eye(3)
    return Raxis(ax, a * f)
def root_rot(p):
    r = np.radians
    return Ry(-r(p.get('yaw', 0))) @ Rx(r(p.get('pitch', 0))) @ Rz(r(p.get('roll', 0))) @ Ry(-r(p.get('turn', 38)))

def turn_to(a, b, w):
    """Shortest rotation from direction a to direction b, scaled by w (0..1)."""
    a, b = unit(a), unit(b); x = np.cross(a, b); n = np.linalg.norm(x)
    return np.eye(3) if n < 1e-6 or w <= 0 else Raxis(x, np.arctan2(n, a @ b) * w)

class Rig:
    def __init__(s, V):
        s.V = V.astype(np.float64); s.H, s.T = joints(V)
        s.leg = np.mean([np.linalg.norm(s.H['lowerleg01.' + k] - s.H['upperleg01.' + k]) + np.linalg.norm(s.H['foot.' + k] - s.H['lowerleg01.' + k]) for k in 'LR'])
        s.arm = np.mean([np.linalg.norm(s.H['lowerarm01.' + k] - s.H['upperarm01.' + k]) + np.linalg.norm(s.H['wrist.' + k] - s.H['lowerarm01.' + k]) for k in 'LR'])
        s.floor = V[:NB, 1].min(); s.ankle = s.H['foot.L'][1] - s.floor
        s.pelvis = s.H['root'].copy()
        s.hipw = abs(s.H['upperleg01.L'][0])
        s.sole = {k: unit((s.T['foot.' + k] - s.H['foot.' + k]) * [1, 0, 1]) for k in 'LR'}
    def solve(s, p):
        """Returns {bone: (R, posed head)} for pose dict p (see poses.py for the fields)."""
        H = s.H; G = {}; r = np.radians
        R0 = root_rot(p); L = s.leg
        x, y, z = p.get('pos', (0, 0, 0))            # (forward, up, toward viewer) in leg lengths
        hip = np.array([-z * L, (s.pelvis[1] - s.floor) + y * L, x * L])
        def put(b, R, par=None):
            par = par or RIG[b].get('parent')
            if not par: G[b] = (R, hip.copy())
            else:
                Rp, pp = G[par]; G[b] = (R, pp + Rp @ (H[b] - H[par]))
        put('root', R0)
        put('pelvis.L', R0); put('pelvis.R', R0)
        b, tw, sd = p.get('sp', (0, 0, 0))
        def spine(f): return R0 @ Ry(-r(tw * f)) @ Rx(r(b * f)) @ Rz(r(sd * f))
        for bn, f in (('spine05', .1), ('spine04', .35), ('spine03', .62), ('spine02', .86), ('spine01', 1)): put(bn, spine(f))
        C = spine(1)
        hp, hy, hs = p.get('hd', (0, 0, 0)); hy = hy * .3 if hy < 0 and p.get('turn', 38) > 15 else hy      # show the audience more face
        def nk(f): return C @ Ry(-r(hy * f)) @ Rx(r(hp * f)) @ Rz(r(hs * f))
        for bn, f in (('neck01', .2), ('neck02', .4), ('neck03', .65), ('head', 1)): put(bn, nk(f))
        s.chest = C; s.hands = {}; s.feet = {}
        for k, key, sg in (('L', 'l', 1), ('R', 'r', -1)):        # l = far arm, r = near arm
            a = p.get('a' + key, dict(t=(.25, -.85, .3)))
            sh0 = H['upperarm01.' + k]; el0 = H['lowerarm01.' + k]; wr0 = H['wrist.' + k]
            la, lb = np.linalg.norm(el0 - sh0), np.linalg.norm(wr0 - el0)
            put('clavicle.' + k, C)
            sh = G['clavicle.' + k][1] + C @ (sh0 - H['clavicle.' + k])
            def loc(v, R): return R @ np.array([sg * v[2], v[1], v[0]])
            if 'w' in a: tgt = np.array([-a['w'][2] * L, a['w'][1] * L, a['w'][0] * L])     # world, leg lengths
            else: tgt = sh + loc(a['t'], C) * s.arm
            # shoulder girdle follows a raised or reaching arm
            v = C.T @ (tgt - sh) / s.arm; up = np.clip(v[1], -.3, 1.); fw = np.clip(v[2], -.6, 1.)
            Rc = C @ Rz(sg * r(32) * max(0, up)) @ Ry(-sg * r(22) * fw * (1 - .5 * max(0, up)))
            put('clavicle.' + k, Rc); put('shoulder01.' + k, C @ Rz(sg * r(46) * max(0, up)) @ Ry(-sg * r(30) * fw * (1 - .6 * max(0, up))))
            put('upperarm01.' + k, C); sh = G['upperarm01.' + k][1]
            d = tgt - sh; n = np.linalg.norm(d); D = np.clip(n, abs(la - lb) + .02, (la + lb) * .995); u = unit(d)
            pole = loc(a.get('e', (-.3, -1, .5)), C); pole = pole - u * (pole @ u); pole = unit(pole)
            ca = (la * la + D * D - lb * lb) / (2 * la * D); ca = np.clip(ca, -1, 1)
            el = sh + u * la * ca + pole * la * np.sqrt(1 - ca * ca); wr = sh + u * D
            n0 = np.cross(el0 - sh0, wr0 - el0); n1 = np.cross(el - sh, wr - el)
            if np.linalg.norm(n1) < 1e-4: n1 = np.cross(u, pole)
            Ru = frame(el - sh, n1) @ frame(el0 - sh0, n0).T; Rl = frame(wr - el, n1) @ frame(wr0 - el0, n0).T
            Rs = G['shoulder01.' + k][0]; dR = Ru @ Rs.T
            put('upperarm01.' + k, Ru); put('upperarm02.' + k, Ru)
            tw = r(a.get('tw', 0)) * sg; ax = unit(wr - el)
            put('lowerarm01.' + k, Raxis(ax, tw * .35) @ Rl); put('lowerarm02.' + k, Raxis(ax, tw * .8) @ Rl)
            Rw = Raxis(ax, tw) @ Rl
            if a.get('wb'): Rw = Rw @ Raxis(H['finger2-1.' + k] - H['finger5-1.' + k], sg * r(a['wb']))
            put('wrist.' + k, Rw); s.hands[key] = G['wrist.' + k][1] + Rw @ (H['finger3-1.' + k] - wr0)
            for i in range(1, 5): put(f'metacarpal{i}.{k}', Rw)
            cu = a.get('c', .5); c = -cu * FS; axf = H['finger2-1.' + k] - H['finger5-1.' + k]; fist = float(np.clip((cu - .3) / .35, 0, 1))
            fw = unit(H['finger3-2.' + k] - H['finger3-1.' + k]); pal = unit(Raxis(axf, sg * -FS * 1.2) @ fw - fw * np.cos(1.2)); acr = unit(-axf)
            for i in (2, 3, 4, 5):
                for j in (1, 2, 3):                 # closing fingers also come together
                    put(f'finger{i}-{j}.{k}', Rw @ Raxis(axf, sg * c * sum((1.35, 1.75, 1.2)[:j])) @ turn_to(H[f'finger{i}-2.{k}'] - H[f'finger{i}-1.{k}'], fw, fist * .9))
            want = (fw * .80 + pal * .60 - acr * .15, fw * .45 + pal * .35 + acr * .80, acr * .95 + fw * .05 - pal * .05)   # a fist locks the thumb over the fingers
            for j in (1, 2, 3):
                d = H[f'finger1-{min(j, 2) + 1}.{k}'] - H[f'finger1-{min(j, 2)}.{k}']; put(f'finger1-{j}.{k}', Rw @ turn_to(d, want[j - 1], fist))
        for k, key, sg in (('L', 'l', 1), ('R', 'r', -1)):
            g = p.get('l' + key, dict(g=(.0, 0, .35)))
            h0 = H['upperleg01.' + k]; kn0 = H['lowerleg01.' + k]; an0 = H['foot.' + k]
            la, lb = np.linalg.norm(kn0 - h0), np.linalg.norm(an0 - kn0)
            hp_ = G['root'][1] + R0 @ (h0 - H['root'])
            if 'g' in g:       # planted: (forward, height, toward viewer) in leg lengths, on the mat
                f, uh, o = g['g']; tgt = np.array([-o * L, s.ankle + uh * L, f * L])
            else:              # free: relative to the hip in the pelvis frame
                f, uh, o = g['t']; tgt = hp_ + R0 @ np.array([sg * o, uh, f]) * L
            d = tgt - hp_; D = np.clip(np.linalg.norm(d), abs(la - lb) + .02, (la + lb) * .998); u = unit(d)
            kp = g.get('k', (1, 0, .35))
            pole = R0 @ np.array([sg * kp[2], kp[1], kp[0]]); pole = pole - u * (pole @ u); pole = unit(pole)
            ca = np.clip((la * la + D * D - lb * lb) / (2 * la * D), -1, 1)
            kn = hp_ + u * la * ca + pole * la * np.sqrt(1 - ca * ca); an = hp_ + u * D
            n1 = np.cross(pole, u); n0 = np.cross(np.array([sg * .12, 0, 1.]), kn0 - h0)
            Ru = frame(kn - hp_, n1) @ frame(kn0 - h0, n0).T; Rl = frame(an - kn, n1) @ frame(an0 - kn0, n0).T
            put('upperleg01.' + k, Ru); put('upperleg02.' + k, Ru); put('lowerleg01.' + k, Rl); put('lowerleg02.' + k, Rl)
            sole0 = s.sole[k]
            if 'g' in g:       # foot flat, heading fh degrees toward the viewer, heel lift fp
                a = r(g.get('fh', 20 if k == 'R' else 50)); hd = np.array([-np.sin(a), 0, np.cos(a)])
                Rf = frame(hd, np.array([0, 1., 0])) @ frame(sole0, np.array([0, 1., 0])).T
                if g.get('fp'): Rf = Raxis(np.cross([0, 1, 0], hd), r(g['fp'])) @ Rf
            else: Rf = Rl @ Raxis([1, 0, 0], r(g.get('fp', 25)))
            put('foot.' + k, Rf); s.feet[key] = G['foot.' + k][1]
            for i in range(1, 6):
                for j in range(1, 4):
                    bn = f'toe{i}-{j}.{k}'
                    if bn in RIG: put(bn, Rf if not ('g' in g and g.get('fp')) else Raxis(np.cross([0, 1, 0], hd), -r(g['fp']) * .8) @ Rf)
        for bn in BONES:
            if bn not in G: put(bn, G[RIG[bn]['parent']][0])
        return G
    def skin(s, G, V=None):
        V = s.V if V is None else V
        M = np.zeros((len(BONES), 12), np.float32)
        for b, (R, q) in G.items():
            i = BI[b]; M[i, :9] = R.reshape(-1); M[i, 9:] = q - R @ s.H[b]
        X = W32[:len(V)] @ M
        return np.einsum('nij,nj->ni', X[:, :9].reshape(-1, 3, 3), V.astype(np.float32)) + X[:, 9:]
