# PROTOTYPE - NOT FOR PRODUCTION
# Muscle map: every muscle is an oval on the rest-pose body. Arcade artists light each one on its own,
# with a bright centre, a dark edge and a drawn line where two meet; this gives the painter all three.
import numpy as np
import body, rig
# torso and legs: (centre |x|, centre y, radius x, radius y, tilt, side: 1 front, -1 back, strength)
FRONT = [(.092, .520, .092, .074, .18, 1, 1.0),                                                     # chest
         (.036, .402, .036, .034, 0, 1, .80), (.036, .340, .036, .032, 0, 1, .78), (.035, .280, .035, .032, 0, 1, .74), (.032, .205, .034, .048, 0, 1, .66),   # stomach
         (.108, .300, .034, .105, .16, 1, .70), (.146, .415, .034, .026, -.5, 1, .66), (.138, .365, .030, .024, -.5, 1, .60),       # sides
         (.070, .650, .065, .030, -.5, 1, .74)]                                                     # neck to shoulder
BACK = [(.060, .600, .066, .070, .5, -1, .9), (.118, .520, .056, .062, -.3, -1, .86), (.112, .400, .064, .115, -.28, -1, .95), (.034, .290, .032, .120, 0, -1, .76), (.080, .045, .080, .085, 0, -1, .9)]
LEGS = [(.150, -.105, .056, .165, .10, 1, .95), (.100, -.085, .046, .150, .08, 1, .88), (.082, -.215, .036, .060, .2, 1, .80), (.168, -.215, .034, .066, -.2, 1, .76),
        (.120, -.120, .070, .190, .05, -1, .90), (.158, -.445, .050, .105, .0, -1, 1.0), (.168, -.430, .036, .120, .06, 1, .76)]
# arms: (centre along: 0 shoulder, 1 elbow, 2 wrist; centre around: 0 biceps side, pi/2 outside; radii; strength)
P = np.pi
ARMS = [(.17, P * .5, .27, 1.55, 1.0), (.66, 0, .29, 1.02, 1.0), (.60, P, .33, 1.12, .95), (.80, P * .52, .20, .48, .66), (1.20, P * .36, .36, .86, .95), (1.26, -P * .45, .40, 1.0, .88), (1.22, P * .95, .40, .80, .84)]
def arm_angle(V):
    """Angle around the arm for every vertex, and which vertices it applies to."""
    import forge
    H, _ = body.joints(body.morph(1, 1, .6, 1)); th = np.zeros(len(V))
    for k, sg in (('L', 1), ('R', -1)):
        s = V[:, 0] * sg > .12; sh, el, wr = H['upperarm01.' + k], H['lowerarm01.' + k], H['wrist.' + k]
        u0, u1 = rig.unit(el - sh), rig.unit(wr - el); b = rig.unit((wr - el) - u0 * ((wr - el) @ u0)); fore = (V - el) @ rig.unit(u0 + u1) > 0
        for u, q0, m in ((u0, sh, s & ~fore), (u1, el, s & fore)):
            bb = rig.unit(b - u * (b @ u)); l = np.cross(u, bb); l = l if l @ np.array([sg, 1, 0]) > 0 else -l
            p = V[m] - q0; th[m] = np.arctan2(p @ l, p @ bb)
    return th
def field(C, aw, a, hw, co, si, female=False, soft=0.):
    """-> (dome 0..1: how near the middle of its muscle, line 0..1: how near the seam between two)."""
    n = len(C); x, y, z = np.abs(C[:, 0]), C[:, 1], C[:, 2]; b1 = np.zeros(n, np.float32); b2 = np.zeros(n, np.float32)
    def put(m, v):
        q = b1[m]; w = b2[m]; up = v > q; b2[m] = np.where(up, q, np.maximum(w, v)); b1[m] = np.where(up, v, q)
    arm = aw > .5; rest = ~arm & (hw < .5); fr = z > .015 - .02 * (y < -.3)
    for grp, rng in ((FRONT, (.10, .72)), (BACK, (-.05, .72)), (LEGS, (-.60, .06))):
        r0 = rest & (y > rng[0]) & (y < rng[1])
        for cx, cy, rx, ry, tl, sd, st in grp:
            if female and grp is FRONT and cy < .5 and cx < .1: continue
            m = np.where(r0 & (fr if sd > 0 else ~fr))[0]
            if not len(m): continue
            dx, dy = x[m] - cx, y[m] - cy; c, s = np.cos(tl), np.sin(tl); d = ((dx * c + dy * s) / rx) ** 2 + ((dy * c - dx * s) / ry) ** 2
            put(m, np.clip(1 - .62 * d, 0, 1) * st)
    m = np.where(arm & (a < 1.72))[0]
    if len(m):
        th = np.arctan2(si[m], co[m]); am = a[m]
        for ca, ct, ra, rt, st in ARMS:
            dt = (th - ct + np.pi) % (2 * np.pi) - np.pi; d = ((am - ca) / ra) ** 2 + (dt / rt) ** 2; put(m, np.clip(1 - .62 * d, 0, 1) * st)
    line = np.clip(1 - (b1 - b2) / .16, 0, 1) * (b2 > .10) * (b1 < .86)
    return b1, line
