# PROTOTYPE - NOT FOR PRODUCTION
# Body model for the sprite workshop: MakeHuman base mesh + morph targets (CC0), a posable
# skeleton with two-bone IK, and linear blend skinning. Units: metres, x=left, y=up, z=forward.
import gzip, json, os, functools
import numpy as np
D = os.environ.get('MPFB', '/tmp/claude-0/anny/anny/data/mpfb2')

def _obj():
    V, F, G, grp = [], [], [], ''
    for l in open(f'{D}/3dobjs/base.obj'):
        if l.startswith('v '): V.append([float(a) for a in l.split()[1:4]])
        elif l.startswith('g '): grp = l[2:].strip()
        elif l.startswith('f '): F.append([int(a.split('/')[0]) - 1 for a in l.split()[1:]]); G.append(grp)
    return np.array(V) * 0.1, F, G
BASE, FACES, FGRP = _obj()
NV = len(BASE)
def tris(group):
    out = []
    for f, g in zip(FACES, FGRP):
        if g == group:
            out.append(f[:3])
            if len(f) == 4: out.append([f[0], f[2], f[3]])
    return np.array(out, np.int32)
GROUPS = sorted(set(FGRP))
BODY_T = tris('body')
CUBES = {g: np.unique([i for f, gg in zip(FACES, FGRP) if gg == g for i in f]) for g in GROUPS if g.startswith('joint-')}

@functools.lru_cache(None)
def target(name):
    d = np.zeros((NV, 3))
    for l in gzip.open(f'{D}/targets/{name}.target.gz', 'rt'):
        if l[0] == '#' or not l.strip(): continue
        a = l.split(); d[int(a[0])] = [float(a[1]), float(a[2]), float(a[3])]
    return d * 0.1

RIG = json.load(open(f'{D}/rigs/standard/rig.default.json')); RIG = RIG.get('bones', RIG)
_w = json.load(open(f'{D}/rigs/standard/weights.default.json')); _w = _w.get('weights', _w)
BONES = []
def _add(b):
    if b in BONES: return
    p = RIG[b].get('parent')
    if p: _add(p)
    BONES.append(b)
for b in RIG: _add(b)
BI = {b: i for i, b in enumerate(BONES)}
W = np.zeros((NV, len(BONES)))
for b, l in _w.items():
    if b in BI:
        for i, w in l: W[int(i), BI[b]] = w
_s = W.sum(1); W[_s > 0] /= _s[_s > 0][:, None]

def morph(male=1.0, muscle=0.5, weight=0.5, ideal=0.5, african=0.0, asian=0.0, extra=None, old=0.0):
    """Blend the macro targets. muscle/weight 0..1 (0.5 = average)."""
    V = BASE.copy()
    ms = [('minmuscle', max(0, 1 - 2 * muscle)), ('averagemuscle', 1 - abs(2 * muscle - 1)), ('maxmuscle', max(0, 2 * muscle - 1))]
    ws = [('minweight', max(0, 1 - 2 * weight)), ('averageweight', 1 - abs(2 * weight - 1)), ('maxweight', max(0, 2 * weight - 1))]
    for sex, sw in (('male', male), ('female', 1 - male)):
        if sw <= 0: continue
        for age, aw in (('young', 1 - old), ('old', old)):
            if aw <= 0: continue
            for race, rw in (('african', african), ('asian', asian), ('caucasian', 1 - african - asian)):
                if rw > 0: V += target(f'macrodetails/{race}-{sex}-{age}') * sw * rw * aw
            for m, mw in ms:
                for w, ww in ws:
                    if mw * ww <= 0: continue
                    V += target(f'macrodetails/universal-{sex}-{age}-{m}-{w}') * sw * mw * ww * aw
                    try: V += target(f'macrodetails/proportions/{sex}-{age}-{m}-{w}-idealproportions') * sw * mw * ww * aw * ideal
                    except FileNotFoundError: pass
    for k, v in (extra or {}).items():
        for n in ([k.replace('*', 'l'), k.replace('*', 'r')] if '*' in k else [k]): V += target(n) * v
    return V

def joints(V):
    H, T = {}, {}
    for b, r in RIG.items():
        for k, o in (('head', H), ('tail', T)):
            s = r[k]
            if s['strategy'] == 'CUBE': o[b] = V[CUBES[s['cube_name']]].mean(0)
            elif s['strategy'] == 'VERTEX': o[b] = V[s['vertex_index']]
            else: o[b] = V[s['vertex_indices']].mean(0) if 'vertex_indices' in s else np.array(s['default_position'])[[0, 2, 1]] * [1, 1, -1]
    return H, T
