# PROTOTYPE - NOT FOR PRODUCTION
# Two-man move sequences. Each wrestler has his own track of (time 0..1, pose, x, y, faces away).
# x and y are sprite pixels: the attacker starts at 0 facing right, the victim at N facing him.
R = 36    # victim's x in a clinch
N = 60    # victim's x at arm's length: where every move starts
CLIPS = {}
def clip(name, dur, hits, sfx, shake, end, a, d, count=None):
    CLIPS[name] = dict(dur=dur, hits=hits, sfx=sfx, shake=shake, end=dict(a=end[0], d=end[1]), a=[k + (0,) * (5 - len(k)) for k in a], d=[k + (0,) * (5 - len(k)) for k in d])
def bumpback(t0, t1, x0=R, dist=26, h=16, land=None):
    """Knocked off the feet and onto the back."""
    s = (t1 - t0); x = x0
    return [(t0, 'fall1', x + 3, 2), (t0 + s * .30, 'fall2', x + dist * .45, h), (t0 + s * .55, 'fall3', x + dist * .75, h * .6), (t0 + s * .74, 'bump', x + dist, 0), (t0 + s * .86, 'bump', x + dist + 2, 5), (t1, 'down1', x + dist + 2, 0)]
def flat(t, x=R + 14, y=0): return [(t, 'bump', x, y), (t + .05, 'bump', x + 1, 6), (t + .11, 'down1', x + 2, 0), (1, 'down2', x + 2, 0)]
S0, D0 = (0, 'idle1', 0, 0), (0, 'idle1', N, 0)
def strike(name, wind, hit, sfx, shake=.3, dur=.62, react='hitHi', lunge=7, d0='idle1', second='dazed1'):
    clip(name, dur, [.46], sfx, shake, ('stand', 'hurt'), [S0, (.18, wind, -3, 0), (.34, wind, -3, 0), (.42, hit, lunge, 0), (.72, hit, lunge, 0), (1, 'idle1', 3, 0)],
         [(0, d0, N, 0), (.44, 'idle2', N, 0), (.48, react, N + 2, 0), (.72, react, N + 6, 0), (1, second, N + 5, 0)])
# ------------------------------------------------ strikes
strike('punch', 'jabA', 'jabB', 'punch')
strike('forearm', 'foreA', 'foreB', 'punch', lunge=20)
strike('chop', 'chopA', 'chopB', 'chop', .35, lunge=14, react='hitHi2')
strike('axehandle', 'axeA', 'axeB', 'punch', .45, .8, react='hitLo', lunge=16)
strike('eyerake', 'jabA', 'reachB', 'punch', .2, react='hitHi2', lunge=5)
strike('lowblow', 'lowA', 'lowB', 'punch', .45, .8, react='hitLo', second='bentL', lunge=16)
strike('kick', 'kickA', 'kickB', 'kick', .35, .66, react='hitLo', second='bentL', lunge=2)
strike('foreignobject', 'jabA', 'jabB', 'chair', .5, .8)
strike('powder', 'jabA', 'reachB', 'punch', .2, .9, react='hitHi2')
clip('headbutt', .8, [.5], 'punch', .45, ('stand', 'hurt'), [S0, (.16, 'hbA', 3, 0), (.38, 'hbA', 3, 0), (.48, 'hbB', 8, 0), (.70, 'hbB', 8, 0), (1, 'idle1', 0, 0)], [D0, (.16, 'grabbed', R - 2, 0), (.46, 'grabbed', R - 2, 0), (.51, 'hitHi', R + 2, 0), (.76, 'stag1', R + 6, 0), (1, 'dazed1', R + 18, 0)])
clip('knee', .8, [.5], 'punch', .4, ('stand', 'hurt'), [S0, (.16, 'lock1', 2, 0), (.36, 'lock1', 2, 0), (.47, 'kneeB', 7, 0), (.68, 'kneeB', 7, 0), (1, 'idle1', 0, 0)], [D0, (.16, 'grabbed', R - 2, 0), (.46, 'grabbed', R - 2, 0), (.51, 'hitLo', R, 6), (.62, 'hitLo', R + 1, 0), (1, 'bentL', R + 14, 0)])
def downer(name, wind, hit, sfx, shake, dur=1.05, lunge=8, run=False, dist=26, h=16, d0='idle1'):
    a = [(0, 'run1', -58, 0), (.10, 'run3', -44, 0), (.20, 'run5', -30, 0), (.30, wind, -16, 0), (.42, hit, lunge, 0)] if run else [S0, (.20, wind, -4, 0), (.36, wind, -4, 0), (.42, hit, lunge, 0)]
    clip(name, dur, [.46], sfx, shake, ('stand', 'down'), a + [(.68, hit, lunge + 3, 0), (.86, 'idle2', lunge, 0), (1, 'idle1', lunge, 0)], [(0, d0, N, 0), (.44, 'idle2', N, 0)] + bumpback(.48, .92, N, dist, h) + [(1, 'down2', N + dist + 2, 0)])
downer('bigboot', 'kickA', 'bootB', 'kick', .6)
downer('superkick', 'kickA', 'superB', 'kick', .7)
downer('clothesline', 'lariatA', 'lariatB', 'chop', .6, run=True, lunge=14, h=24, dist=30, d0='dazed1')
downer('lariat', 'lariatA', 'lariatB', 'slam', .9, run=True, lunge=14, h=32, dist=36, d0='dazed1')
downer('shoulderblock', 'run5', 'shoulderB', 'slam', .6, run=True, dist=30, lunge=26)
def weapon(name, dur=1.15): clip(name, dur, [.48], 'chair', .7, ('stand', 'down'), [S0, (.16, 'swingA', -4, 0), (.38, 'swingA', -4, 0), (.46, 'swingB', 7, 0), (.72, 'swingB', 7, 0), (1, 'idle1', 3, 0)], [D0, (.45, 'idle2', N, 0), (.49, 'hitLo', N + 1, 0), (.58, 'hitHi', N + 3, 0)] + bumpback(.62, .94, N + 2, 18, 10) + [(1, 'down2', N + 22, 0)])
for w in ('chairshot', 'caneshot', 'beltshot', 'bottleshot'): weapon(w)
clip('stomp', 1.0, [.34, .76], 'thud', .4, ('stand', 'down'), [(0, 'idle1', 2, 0), (.16, 'stompA', 6, 0), (.28, 'stompA', 6, 0), (.34, 'stompB', 10, 0), (.46, 'stompB', 10, 0), (.60, 'stompA', 6, 0), (.70, 'stompA', 6, 0), (.76, 'stompB', 10, 0), (.88, 'stompB', 10, 0), (1, 'idle1', 4, 0)], [(0, 'down1', R + 6, 0), (.33, 'down1', R + 6, 0), (.36, 'downhurt', R + 6, 2), (.60, 'down2', R + 6, 0), (.75, 'down1', R + 6, 0), (.78, 'downhurt', R + 6, 2), (1, 'down1', R + 6, 0)])
clip('choke', 1.6, [.35, .6, .85], 'thud', .15, ('stand', 'hurt'), [S0, (.14, 'choke2', 2, 0), (.34, 'choke2b', 3, 0), (.52, 'choke2', 2, 0), (.70, 'choke2b', 3, 0), (.88, 'choke2', 2, 0), (1, 'idle1', 0, 0)], [D0, (.16, 'slpD', N - 4, 0), (.36, 'hitHi2', N - 3, 0), (.54, 'slpD', N - 4, 0), (.72, 'hitHi2', N - 3, 0), (1, 'dazed1', N, 0)])
clip('claw', 1.8, [.4, .7], 'thud', .15, ('stand', 'hurt'), [S0, (.14, 'reachB', 0, 0), (.50, 'reachB', 3, 0), (.90, 'reachB', 0, 0), (1, 'idle1', 0, 0)], [D0, (.18, 'slpD', N - 3, 0), (.40, 'slpD2', N - 3, 0), (.60, 'slpD', N - 3, 0), (.80, 'slpD2', N - 3, 0), (1, 'dazed2', N - 3, 0)])
clip('tenpunch', 2.0, [.13 + i * .085 for i in range(10)], 'punch', .22, ('stand', 'hurt'), [(0, 'idle1', 6, 0)] + [k for i in range(10) for k in ((.09 + i * .085, 'jabA', 8, 0), (.13 + i * .085, 'jabB', 10, 0))] + [(1, 'idle1', 6, 0)], [(0, 'cornD', N - 4, 0)] + [k for i in range(10) for k in ((.12 + i * .085, 'cornD', N - 4, 0), (.14 + i * .085, 'hitHi2', N - 2, 0))] + [(1, 'dazed1', N, 0)])
# ------------------------------------------------ holds
clip('lockup', 1.3, [.3, .7], 'thud', .15, ('stand', 'stand'), [S0, (.18, 'lock1', 5, 0), (.36, 'lock2', 8, 0), (.54, 'lock1', 2, 0), (.72, 'lock2', 6, 0), (.90, 'lock1', 3, 0), (1, 'idle1', 0, 0)], [D0, (.18, 'lock1', R + 9, 0), (.36, 'lock1', R + 12, 0), (.54, 'lock2', R + 6, 0), (.72, 'lock1', R + 11, 0), (.90, 'lock2', R + 8, 0), (1, 'idle1', N - 6, 0)])
clip('headlock', 2.0, [.35, .65, .9], 'thud', .15, ('stand', 'hurt'), [S0, (.10, 'lock1', 5, 0), (.24, 'hlA', 9, 0), (.42, 'hlA2', 9, 0), (.58, 'hlA', 9, 0), (.74, 'hlA2', 9, 0), (.90, 'hlA', 9, 0), (1, 'idle1', 0, 0)], [D0, (.10, 'lock1', R - 3, 0), (.24, 'hlD', R - 3, 0), (.42, 'hlD2', R - 4, 0), (.58, 'hlD', R - 3, 0), (.74, 'hlD2', R - 4, 0), (.90, 'hlD', R - 3, 0), (1, 'dazed1', N - 6, 0)])
clip('armbar', 1.9, [.4, .7], 'thud', .2, ('stand', 'hurt'), [S0, (.16, 'wristA', 0, 0), (.38, 'wristA2', -2, 0), (.56, 'wristA', 0, 0), (.74, 'wristA2', -2, 0), (1, 'idle1', 0, 0)], [D0, (.16, 'wristD', R - 1, 0), (.38, 'wristD2', R - 3, 0), (.56, 'wristD', R - 1, 0), (.74, 'wristD2', R - 3, 0), (1, 'dazed2', N - 6, 0)])
clip('bearhug', 2.2, [.35, .6, .85], 'thud', .25, ('stand', 'hurt'), [S0, (.12, 'waistA', 4, 0), (.26, 'hugA', 6, 0), (.44, 'hugA2', 6, 0), (.60, 'hugA', 6, 0), (.76, 'hugA2', 6, 0), (.90, 'hugA', 6, 0), (1, 'idle1', 0, 0)], [D0, (.12, 'grabbed', R - 6, 0), (.26, 'hugD', R - 10, 8), (.44, 'hugD2', R - 10, 10), (.60, 'hugD', R - 10, 9), (.76, 'hugD2', R - 10, 10), (.90, 'hugD', R - 10, 6), (1, 'dazed1', N - 6, 0)])
clip('sleeper', 2.4, [.4, .7], 'thud', .15, ('stand', 'kneel'), [S0, (.14, 'slpA', 12, 0), (.34, 'slpA2', 12, 0), (.52, 'slpA', 12, 0), (.70, 'slpA2', 13, 0), (.90, 'slpA2', 13, 0), (1, 'idle1', 6, 0)], [(0, 'idle1', R, 0, 1), (.14, 'slpD', R - 8, 0, 1), (.34, 'slpD', R - 9, 0, 1), (.52, 'slpD2', R - 8, 0, 1), (.70, 'slpD2', R - 8, 0, 1), (.88, 'kneeb', R - 6, 0, 1), (1, 'kneeb', R - 4, 0, 1)])
clip('abstretch', 2.2, [.45, .75], 'thud', .2, ('stand', 'hurt'), [S0, (.12, 'lock1', 5, 0), (.28, 'absA', 16, 0), (.90, 'absA', 16, 0), (1, 'idle1', 4, 0)], [D0, (.12, 'grabbed', R - 4, 0, 1), (.28, 'absD', R - 4, 0, 1), (.46, 'absD', R - 5, 1, 1), (.62, 'absD', R - 4, 0, 1), (.78, 'absD', R - 5, 1, 1), (.90, 'absD', R - 4, 0, 1), (1, 'dazed1', N - 6, 0, 1)])
# ------------------------------------------------ throws
clip('irishwhip', 1.9, [.56], 'rope', .4, ('stand', 'stagger'), [S0, (.10, 'lock1', 3, 0), (.20, 'whipA', 8, 0), (.34, 'whipA', 8, 0), (.48, 'idle1', 4, 0), (1, 'idle1', 4, 0)],
     [D0, (.10, 'grabbed', R - 2, 0), (.18, 'stag2', R + 6, 0, 1), (.24, 'run1', R + 16, 0, 1), (.30, 'run2', R + 30, 0, 1), (.36, 'run3', R + 46, 0, 1), (.42, 'run4', R + 62, 0, 1), (.48, 'run5', R + 78, 0, 1), (.54, 'ropeD', R + 92, 0), (.62, 'ropeD', R + 95, 0), (.68, 'run1', R + 80, 0), (.74, 'run2', R + 62, 0), (.80, 'run3', R + 46, 0), (.86, 'run4', R + 30, 0), (.92, 'run5', R + 16, 0), (1, 'stag1', N - 4, 0)])
clip('cornerwhip', 1.7, [.62], 'slam', .6, ('stand', 'hurt'), [S0, (.12, 'lock1', 3, 0), (.24, 'whipA', 8, 0), (.44, 'whipA', 8, 0), (.60, 'idle1', 4, 0), (1, 'idle1', 4, 0)], [D0, (.12, 'grabbed', R - 2, 0), (.20, 'stag2', R + 6, 0, 1), (.28, 'run1', R + 18, 0, 1), (.36, 'run2', R + 34, 0, 1), (.44, 'run3', R + 50, 0, 1), (.52, 'run4', R + 66, 0, 1), (.60, 'cornD', R + 78, 0), (.70, 'ropeD', R + 80, 0), (.84, 'cornD', R + 76, 0), (1, 'dazed1', R + 66, 0)])
clip('armdrag', 1.3, [.62], 'slam', .5, ('stand', 'down'), [S0, (.18, 'lock1', 4, 0), (.34, 'tossA', 5, 0), (.52, 'throw', 6, 0), (.74, 'throw', 6, 0), (1, 'idle1', 2, 0)], [D0, (.18, 'grabbed', R - 4, 0), (.32, 'toss1', R - 8, 22), (.44, 'toss2', R - 4, 34), (.56, 'inv4', R + 8, 14)] + flat(.62, R + 14))
clip('hiptoss', 1.4, [.62], 'bodyslam_big', .6, ('stand', 'down'), [S0, (.18, 'waistA', 6, 0), (.34, 'tossA', 6, 0), (.48, 'throw', 7, 0), (.74, 'throw', 7, 0), (1, 'idle1', 2, 0)], [D0, (.18, 'grabbed', R - 6, 0), (.30, 'toss1', R - 14, 24), (.42, 'inv2', R - 8, 38), (.52, 'inv3', R + 4, 26), (.58, 'inv4', R + 12, 10)] + flat(.62, R + 18))
clip('snapmare', 1.3, [.62], 'slam', .45, ('stand', 'sit'), [S0, (.18, 'ddtA', 6, 0), (.36, 'kneeK', 8, 0), (.56, 'kneeK', 8, 0), (.80, 'kneel1', 6, 0), (1, 'idle1', 2, 0)], [D0, (.18, 'bentL', R - 4, 0), (.32, 'toss1', R - 6, 18), (.44, 'inv2', R - 2, 26), (.54, 'inv4', R + 8, 8), (.62, 'bump', R + 14, 0), (.76, 'sit1', R + 14, 0), (1, 'sit2', R + 14, 0)])
LIFTSTART = [D0, (.12, 'grabbed', R - 4, 0), (.22, 'hitLo', R - 8, 0)]
clip('bodyslam', 1.9, [.72], 'bodyslam_big', .9, ('stand', 'down'), [S0, (.12, 'lock1', 4, 0), (.22, 'squat', 8, 0), (.34, 'chest', 6, 0), (.54, 'chest', 6, 0), (.64, 'throw', 8, 0), (.71, 'slam', 8, 0), (.86, 'slam', 8, 0), (1, 'idle1', 4, 0)], LIFTSTART + [(.30, 'up60', R - 10, 26), (.38, 'flat1', R - 14, 42), (.54, 'flat2', R - 14, 44), (.62, 'flat1', R - 2, 34)] + flat(.72, R + 8))
clip('gorillapress', 2.5, [.80], 'bodyslam_big', 1.1, ('stand', 'down'), [S0, (.10, 'lock1', 4, 0), (.18, 'squat', 8, 0), (.27, 'chest', 6, 0), (.36, 'press1', 5, 0), (.45, 'press2', 4, 0), (.52, 'press1', 4, 0), (.59, 'press2', 4, 0), (.68, 'press2', 4, 0), (.76, 'throw', 8, 0), (.90, 'throw', 8, 0), (1, 'idle1', 4, 0)], [D0, (.10, 'grabbed', R - 4, 0), (.18, 'hitLo', R - 8, 0), (.24, 'up60', R - 14, 28), (.29, 'flat1', R - 20, 42), (.36, 'flat1', R - 28, 62), (.45, 'flat2', R - 31, 80), (.52, 'flat1', R - 30, 66), (.59, 'flat2', R - 31, 81), (.68, 'flat1', R - 31, 81), (.75, 'flat2', R - 8, 52)] + flat(.80, R + 14))
clip('backbreaker', 1.9, [.66], 'bodyslam_big', .8, ('stand', 'down'), [S0, (.12, 'lock1', 4, 0), (.22, 'squat', 8, 0), (.34, 'chest', 6, 0), (.52, 'chest', 6, 0), (.64, 'kneeK', 6, 0), (.86, 'kneeK', 6, 0), (1, 'idle1', 0, 0)], LIFTSTART + [(.30, 'up60', R - 12, 26), (.38, 'flat1', R - 14, 42), (.54, 'flat1', R - 14, 46), (.66, 'drape', R - 10, 2), (.80, 'drape', R - 10, 1), (.90, 'bump', R + 2, 0), (1, 'down1', R + 6, 0)])
clip('atomicdrop', 1.5, [.62], 'slam', .6, ('stand', 'hurt'), [S0, (.16, 'waistA', 6, 0), (.34, 'hugA', 8, 0), (.50, 'hugA2', 8, 0), (.60, 'kneeB', 8, 0), (.78, 'kneeB', 8, 0), (1, 'idle1', 2, 0)], [(0, 'idle1', R, 0, 1), (.16, 'grabbed', R - 8, 0, 1), (.34, 'neckup', R - 10, 20, 1), (.50, 'neckup', R - 10, 26, 1), (.62, 'sit1', R - 6, 18, 1), (.72, 'stag1', R + 4, 2, 1), (1, 'stag1', R + 18, 0, 1)])
clip('suplex', 2.3, [.74], 'bodyslam_big', .9, ('down', 'down'), [S0, (.10, 'ddtA', 6, 0), (.20, 'squat', 6, 0), (.32, 'suplA', 6, 0), (.54, 'suplA', 6, 0), (.64, 'suplF', 4, 3), (.70, 'suplG', 2, 2), (.75, 'bump', 0, 0), (.88, 'down1', 0, 0), (1, 'down2', 0, 0)],
     [D0, (.10, 'bentL', R - 6, 0), (.20, 'bentL', R - 8, 0), (.27, 'inv1', R - 12, 38), (.36, 'inv2', R - 16, 58), (.54, 'inv2', R - 20, 60), (.62, 'inv3', R - 44, 44), (.69, 'inv4', R - 68, 20), (.74, 'bump', R - 86, 0, 1), (.80, 'bump', R - 87, 5, 1), (.88, 'down1', R - 88, 0, 1), (1, 'down2', R - 88, 0, 1)])
clip('brainbuster', 2.2, [.74], 'bodyslam_big', 1.0, ('down', 'down'), [S0, (.10, 'ddtA', 6, 0), (.20, 'squat', 6, 0), (.32, 'suplA', 6, 0), (.58, 'suplA', 6, 0), (.66, 'suplF', 4, 2), (.74, 'bump', 2, 0), (1, 'down1', 2, 0)], [D0, (.10, 'bentL', R - 6, 0), (.20, 'bentL', R - 8, 0), (.27, 'inv1', R - 12, 38), (.36, 'inv2', R - 16, 58), (.58, 'inv2', R - 18, 60), (.68, 'inv2', R - 22, 20), (.74, 'crump', R - 24, 0), (.86, 'inv4', R - 18, 0), (.93, 'front1', R - 10, 0), (1, 'down1', R - 4, 0)])
clip('german', 2.1, [.66], 'bodyslam_big', .9, ('stand', 'down'), [S0, (.14, 'waistA', 12, 0), (.28, 'waistA', 12, 0), (.40, 'hugA2', 12, 0), (.52, 'suplF', 8, 2), (.64, 'bridgeA', 0, 0), (.88, 'bridgeA', 0, 0), (1, 'crouch', 0, 0)], [(0, 'idle1', R, 0, 1), (.14, 'grabbed', R - 8, 0, 1), (.28, 'grabbed', R - 8, 0, 1), (.38, 'gerD1', R - 14, 22, 1), (.50, 'gerD2', R - 34, 44, 1), (.60, 'gerD3', R - 58, 20, 1), (.66, 'gerD3', R - 66, 0, 1), (.88, 'gerD3', R - 66, 0, 1), (.95, 'bump', R - 72, 0, 1), (1, 'down1', R - 74, 0, 1)])
clip('bellytobelly', 1.8, [.66], 'bodyslam_big', .85, ('down', 'down'), [S0, (.16, 'waistA', 8, 0), (.32, 'hugA', 8, 0), (.46, 'hugA2', 8, 0), (.56, 'suplF', 4, 2), (.66, 'bump', 0, 0), (1, 'down1', 0, 0)], [D0, (.16, 'grabbed', R - 8, 0), (.32, 'hugD', R - 10, 10), (.44, 'toss1', R - 22, 38), (.54, 'inv2', R - 46, 40), (.61, 'inv4', R - 66, 16), (.66, 'bump', R - 78, 0, 1), (.72, 'bump', R - 79, 5, 1), (1, 'down1', R - 80, 0, 1)])
def driver(name, drop, dy): clip(name, 2.2, [.72], 'bodyslam_big', 1.0, (('sit' if drop == 'pileS' else 'kneel'), 'down'), [S0, (.10, 'kickB', 2, 0), (.18, 'kickB', 2, 0), (.26, 'squat', 8, 0), (.38, 'pileA', 8, 0), (.60, 'pileA', 8, 0), (.66, drop, 8, 12), (.72, drop, 8, 0), (.90, drop, 8, 0), (1, 'kneel1' if drop != 'pileS' else 'sit1', 4, 0)], [D0, (.10, 'hitLo', R - 2, 0), (.24, 'bentL', R - 10, 0), (.32, 'inv1', R - 16, 26), (.40, 'inv2', R - 18, 34), (.60, 'inv2', R - 18, 38), (.66, 'inv2', R - 18, 22), (.72, 'crump', R - 18, 0), (.82, 'crump', R - 16, 3), (.90, 'inv4', R - 6, 0), (.95, 'bump', R + 4, 0), (1, 'down1', R + 8, 0)])
driver('piledriver', 'pileS', 0); driver('tombstone', 'kneeK', 0)
clip('ddt', 1.6, [.66], 'bodyslam_big', .7, ('down', 'downfront'), [S0, (.14, 'kickB', 0, 0), (.26, 'ddtA', 8, 0), (.44, 'ddtA', 8, 0), (.56, 'suplF', 4, 2), (.66, 'bump', 0, 0), (1, 'down1', -2, 0)], [D0, (.14, 'hitLo', R - 2, 0), (.26, 'hlD', R - 6, 0), (.44, 'hlD2', R - 6, 0), (.56, 'toss1', R - 10, 8), (.66, 'crump', R - 18, 0), (.76, 'inv1', R - 14, 0), (.88, 'front1', R - 4, 0), (1, 'front2', R - 2, 0)])
clip('neckbreaker', 1.6, [.62], 'bodyslam_big', .6, ('down', 'down'), [S0, (.18, 'nbA', 10, 0), (.40, 'nbA', 12, 0), (.52, 'elb1', 12, 6), (.62, 'bump', 12, 0), (.80, 'down1', 10, 0), (1, 'down2', 10, 0)], [D0, (.18, 'slpD', R - 2, 0), (.40, 'hitHi', R - 2, 0), (.52, 'fall2', R + 2, 8)] + flat(.62, R + 8))
clip('bulldog', 1.4, [.62], 'bodyslam_big', .6, ('sit', 'downfront'), [(0, 'run1', -30, 0), (.14, 'run3', -16, 0), (.28, 'run5', 0, 0), (.42, 'bullA', 22, 20), (.54, 'bullA', 36, 12), (.62, 'sit1', 44, 0), (1, 'sit1', 44, 0)], [(0, 'dazed1', R, 0, 1), (.36, 'dazed2', R, 0, 1), (.46, 'bow', R + 2, 6, 1), (.56, 'faceD', R + 6, 8, 1), (.62, 'front1', R + 8, 0, 1), (.68, 'front1', R + 8, 4, 1), (1, 'front2', R + 8, 0, 1)])
clip('powerslam', 1.7, [.66], 'bodyslam_big', 1.0, ('kneel', 'down'), [S0, (.18, 'squat', 4, 0), (.32, 'squat', 6, 0), (.44, 'chest', 6, 0), (.56, 'throw', 12, 0), (.66, 'splashG', 22, 6), (.86, 'cover1', 24, 6), (1, 'kneel1', 14, 0)], [(0, 'run1', R + 58, 0), (.10, 'run3', R + 40, 0), (.20, 'run5', R + 20, 0), (.30, 'bow', R - 2, 14), (.38, 'up60', R - 10, 34), (.48, 'flat1', R - 10, 50), (.58, 'flat1', R + 4, 34)] + flat(.66, R + 12))
clip('spinebuster', 1.6, [.62], 'bodyslam_big', 1.0, ('kneel', 'down'), [S0, (.18, 'squat', 6, 0), (.32, 'hugA', 8, 0), (.44, 'hugA', 10, 0), (.56, 'throw', 14, 0), (.62, 'slam', 18, 0), (.84, 'slam', 18, 0), (1, 'kneel1', 12, 0)], [(0, 'run1', R + 40, 0), (.10, 'run3', R + 22, 0), (.20, 'hitLo', R - 2, 0), (.32, 'neckup', R - 8, 18), (.44, 'up30', R - 4, 34), (.54, 'fall3', R + 8, 26)] + flat(.62, R + 14))
clip('chokeslam', 2.0, [.72], 'bodyslam_big', 1.1, ('stand', 'down'), [S0, (.12, 'reachB', 0, 0), (.34, 'reachB', 0, 0), (.46, 'chkA', 4, 0), (.60, 'chkA', 4, 0), (.71, 'chkS', 10, 0), (.88, 'chkS', 10, 0), (1, 'idle1', 4, 0)], [D0, (.14, 'slpD', R, 0), (.34, 'hitHi2', R, 0), (.46, 'neckup', R, 22), (.58, 'neckup', R, 28), (.66, 'fall3', R + 2, 36)] + flat(.72, R + 8))
clip('samoandrop', 1.9, [.72], 'bodyslam_big', .9, ('down', 'down'), [S0, (.14, 'squat', 8, 0), (.32, 'shldr', 6, 0), (.56, 'shldr', 6, 0), (.66, 'fall2', 2, 6), (.72, 'bump', 0, 0), (1, 'down1', 0, 0)], [D0, (.14, 'bentL', R - 8, 0), (.24, 'bow', R - 14, 34), (.34, 'flatF', R - 34, 60), (.56, 'flatF', R - 34, 60), (.66, 'flat1', R - 48, 34, 1), (.72, 'bump', R - 56, 0, 1), (.78, 'bump', R - 57, 5, 1), (1, 'down1', R - 58, 0, 1)])
clip('airplanespin', 2.8, [.88], 'bodyslam_big', .7, ('stagger', 'down'), [S0, (.10, 'squat', 8, 0), (.20, 'shldr', 6, 0), (.30, 'shldr', 6, 0, 1), (.40, 'shldr', 6, 0), (.50, 'shldr', 6, 0, 1), (.60, 'shldr', 6, 0), (.70, 'shldr', 6, 0, 1), (.78, 'shldr', 6, 0), (.86, 'throw', 8, 0), (.95, 'stag2', 6, 0), (1, 'stag1', 4, 0)], [D0, (.10, 'bentL', R - 8, 0), (.17, 'bow', R - 16, 40), (.22, 'flatF', R - 34, 60), (.30, 'flat2', R - 28, 60), (.40, 'flatF', R - 34, 60, 1), (.50, 'flat2', R - 28, 60, 1), (.60, 'flatF', R - 34, 60), (.70, 'flat2', R - 28, 60), (.78, 'flatF', R - 34, 60), (.84, 'flat1', R - 6, 50), (.88, 'bump', R + 16, 0), (.94, 'down1', R + 18, 0), (1, 'down1', R + 18, 0)])
clip('giantswing', 2.6, [.88], 'thud', .5, ('stagger', 'down'), [(0, 'idle1', 4, 0), (.12, 'crabA', 6, 0), (.24, 'crabA2', 6, 0, 1), (.36, 'crabA2', 6, 0), (.48, 'crabA2', 6, 0, 1), (.60, 'crabA2', 6, 0), (.72, 'crabA2', 6, 0, 1), (.82, 'crabA2', 6, 0), (.90, 'stag2', 4, 0), (1, 'stag1', 2, 0)], [(0, 'down1', R + 8, 0), (.12, 'flat1', R + 10, 8), (.24, 'flat1', -32, 22, 1), (.36, 'flat1', R + 10, 22), (.48, 'flat1', -32, 22, 1), (.60, 'flat1', R + 10, 22), (.72, 'flat1', -32, 22, 1), (.82, 'flat1', R + 10, 22), (.88, 'bump', R + 24, 0), (1, 'down1', R + 28, 0)])
clip('postslam', 1.4, [.56], 'slam', .8, ('stand', 'downfront'), [S0, (.18, 'waistA', 4, 0), (.36, 'whipA', 8, 0), (.60, 'whipA', 10, 0), (1, 'idle1', 4, 0)], [(0, 'grabbed', R, 0, 1), (.20, 'bow', R, 4, 1), (.38, 'run3', R + 12, 0, 1), (.54, 'bow', R + 24, 4, 1), (.60, 'hitHi', R + 24, 0), (.74, 'stag1', R + 20, 0), (.86, 'kneeb', R + 16, 0), (1, 'front1', R + 6, 0)])
CLIPS['railthrow'] = CLIPS['postslam']; CLIPS['cageram'] = CLIPS['postslam']
# ------------------------------------------------ off the feet
clip('dropkick', 1.3, [.42], 'kick', .7, ('down', 'down'), [S0, (.14, 'crouch', -6, 0), (.24, 'jump1', -4, 18), (.34, 'dk1', 0, 38), (.42, 'dk2', 4, 40), (.52, 'dk2', 4, 34), (.62, 'faceD', -10, 16), (.72, 'front1', -10, 0), (1, 'getA', -10, 0)], [D0, (.42, 'idle2', N, 0)] + bumpback(.44, .86, N, 34, 20) + [(1, 'down2', N + 36, 0)])
clip('missiledropkick', 1.8, [.58], 'kick', .9, ('down', 'down'), [(0, 'climb1', -46, 14), (.12, 'climb2', -46, 24), (.24, 'perch', -46, 40), (.38, 'perch', -46, 40), (.48, 'dk1', -26, 66), (.58, 'dk2', 4, 40), (.68, 'dk2', 6, 26), (.76, 'front1', -8, 0), (1, 'getA', -8, 0)], [(0, 'dazed1', N, 0), (.56, 'dazed2', N, 0)] + bumpback(.59, .92, N, 40, 24) + [(1, 'down2', N + 42, 0)])
clip('crossbody', 1.5, [.52], 'bodyslam_big', .8, ('cover', 'down'), [(0, 'run1', -44, 0), (.12, 'run3', -28, 0), (.24, 'crouch', -14, 0), (.36, 'fly1', 4, 26), (.50, 'cross', 24, 40), (.62, 'cross', 38, 26), (.74, 'cross', 48, 8), (.86, 'cover1', 50, 6), (1, 'cover2', 46, 4)], [(0, 'dazed1', R, 0), (.48, 'dazed2', R, 0)] + bumpback(.52, .84, R, 22, 8) + [(1, 'down1', R + 24, 0)])
clip('flyingknee', 1.2, [.48], 'kick', .7, ('stand', 'down'), [(0, 'run1', -44, 0), (.14, 'run3', -26, 0), (.28, 'kdrop', -6, 20), (.46, 'kdrop', 16, 28), (.62, 'crouch', 26, 0), (1, 'idle1', 22, 0)], [(0, 'dazed1', R, 0), (.46, 'dazed2', R, 0)] + bumpback(.49, .90, R, 30, 18) + [(1, 'down2', R + 32, 0)])
def top(name, seq, end, hit=.64, dx=R + 6, face='down1', dur=2.1, shake=1.0): clip(name, dur, [hit], 'bodyslam_big', shake, (end, 'downfront' if face[0] == 'f' else 'down'), [(0, 'climb1', -50, 14), (.10, 'climb2', -50, 22), (.18, 'climb1', -50, 32), (.27, 'perch', -50, 42), (.36, 'perch2', -50, 42), (.43, 'perch', -50, 42)] + seq, [(0, face, dx, 0), (hit - .01, face, dx, 0), (hit + .03, 'downhurt' if face[0] != 'f' else 'front2', dx, 5), (hit + .12, face, dx, 0), (1, face, dx, 0)])
top('topsplash', [(.50, 'fly1', -26, 68), (.57, 'fly2', 8, 56), (.64, 'splashG', 34, 9), (.70, 'splashG', 35, 14), (.78, 'splashG', 35, 9), (1, 'cover1', 34, 8)], 'cover')
top('topelbow', [(.49, 'elb1', -26, 66), (.57, 'elb2', 4, 48), (.64, 'elb3', 26, 9), (.80, 'elb3', 26, 7), (1, 'kneel1', 22, 0)], 'kneel')
top('divingheadbutt', [(.50, 'fly1', -26, 66), (.57, 'head1', 2, 52), (.64, 'head1', 24, 8), (.76, 'front1', 18, 0), (1, 'getA', 10, 0)], 'kneel')
top('moonsault', [(.48, 'moon1', -36, 64), (.54, 'moon2', -8, 62), (.60, 'moon3', 18, 36), (.64, 'splashG', 32, 9), (.72, 'splashG', 32, 12), (1, 'cover1', 32, 8)], 'cover')
def drop(name, seq, end, hit=.62, dur=1.25, shake=.55, sfx='thud'): clip(name, dur, [hit], sfx, shake, (end, 'down'), seq, [(0, 'down1', R + 4, 0), (hit - .01, 'down2', R + 4, 0), (hit + .04, 'downhurt', R + 4, 4), (hit + .16, 'down1', R + 4, 0), (1, 'down2', R + 4, 0)])
drop('elbowdrop', [(0, 'idle1', -8, 0), (.18, 'swingA', -8, 0), (.34, 'elb1', 0, 22), (.48, 'elb2', 14, 28), (.62, 'elb3', 28, 7), (.80, 'elb3', 28, 6), (1, 'kneel1', 22, 0)], 'kneel')
drop('legdrop', [(0, 'run1', -30, 0), (.14, 'run3', -16, 0), (.26, 'crouch', -8, 0), (.42, 'leg1', 0, 30), (.54, 'leg1', 4, 22), (.62, 'leg2', 6, 2), (.86, 'leg2', 6, 0), (1, 'sit1', 4, 0)], 'sit')
drop('kneedrop', [(0, 'idle1', -4, 0), (.20, 'crouch', -2, 0), (.38, 'kdrop', 14, 26), (.52, 'kdrop', 28, 20), (.62, 'kneel1', 32, 5), (.84, 'kneel1', 30, 2), (1, 'idle1', 18, 0)], 'stand')
drop('splash', [(0, 'run1', -30, 0), (.14, 'run3', -14, 0), (.28, 'crouch', -4, 0), (.44, 'fly1', 14, 32), (.54, 'fly2', 26, 28), (.62, 'splashG', 34, 9), (.70, 'splashG', 35, 13), (.80, 'splashG', 35, 9), (1, 'cover1', 34, 8)], 'cover', shake=.9, sfx='bodyslam_big')
clip('cornersplash', 1.3, [.50], 'bodyslam_big', .8, ('stand', 'sit'), [(0, 'run1', -40, 0), (.12, 'run2', -28, 0), (.22, 'run3', -14, 0), (.32, 'run5', 0, 0), (.42, 'lariatA', 12, 10), (.50, 'hugA', 22, 8), (.62, 'hugA', 20, 0), (1, 'idle1', 4, 0)], [(0, 'cornD', R + 6, 0), (.48, 'cornD', R + 6, 0), (.52, 'ropeD', R + 9, 0), (.66, 'dazed1', R + 6, 0), (.80, 'kneeb', R + 4, 0), (1, 'sit1', R + 4, 0)])
# ------------------------------------------------ mat holds
def mat(name, dur, hits, a0, a, d0, d, ax, dx, end, dfl=0, ay=0): clip(name, dur, hits, 'thud', .15, end, [(0, a0, 2, 0), (.12, 'crouch', ax * .6, 0), (.26, a[0], ax, ay), (.42, a[1], ax, ay), (.58, a[0], ax, ay), (.74, a[1], ax, ay), (.90, a[0], ax, ay), (1, 'idle1', 0, 0)], [(0, d0, dx, 0, dfl), (.18, d0, dx, 0, dfl), (.27, d[0], dx, 0, dfl), (.43, d[1], dx, 0, dfl), (.59, d[0], dx, 0, dfl), (.75, d[1], dx, 0, dfl), (.90, d[0], dx, 0, dfl), (1, d0, dx, 0, dfl)])
mat('chinlock', 2.2, [.42, .74], 'idle1', ('chinA', 'chinA2'), 'sit1', ('chinD', 'chinD2'), 6, R - 12, ('stand', 'sit'), 1)
mat('cobraclutch', 2.2, [.42, .74], 'idle1', ('chinA2', 'chinA'), 'sit1', ('chinD', 'chinD2'), 6, R - 12, ('stand', 'sit'), 1)
mat('camelclutch', 2.4, [.42, .74], 'idle1', ('camA', 'camA'), 'front1', ('camD', 'camD'), 14, R - 6, ('stand', 'downfront'), 1)
mat('bostoncrab', 2.6, [.42, .74], 'idle1', ('crabA', 'crabA2'), 'front1', ('crabD', 'crabD2'), 18, R + 4, ('stand', 'downfront'), 1)
mat('scorpion', 2.6, [.42, .74], 'idle1', ('crabA2', 'crabA'), 'front1', ('crabD', 'crabD2'), 18, R + 4, ('stand', 'downfront'), 1)
mat('surfboard', 2.4, [.42, .74], 'idle1', ('surfA', 'surfA'), 'front1', ('surfD', 'surfD'), 4, R + 2, ('stand', 'downfront'), 1)
mat('figurefour', 2.6, [.42, .74], 'idle1', ('figA', 'figA2'), 'down1', ('figD', 'figD2'), -14, R + 20, ('sit', 'down'))
mat('groundarmbar', 2.2, [.42, .74], 'idle1', ('armA', 'armA2'), 'down1', ('armD', 'armD'), 2, R + 14, ('sit', 'down'))
# ------------------------------------------------ pins
clip('cover', 2.0, [.55, .7, .85], 'count', .3, ('cover', 'down'), [(0, 'idle1', 0, 0), (.10, 'crouch', 10, 0), (.22, 'cover1', 28, 10), (.34, 'cover2', 30, 8), (1, 'cover2', 30, 8)], [(0, 'down1', R + 4, 0), (.22, 'down1', R + 4, 0), (.32, 'pinned1', R + 4, 0), (1, 'pinned1', R + 4, 0)])
clip('rollup', 1.7, [.6, .74, .88], 'count', .3, ('kneel', 'down'), [S0, (.14, 'lowB', 6, 0), (.30, 'rollA', 18, 0), (.44, 'rollA', 26, 0), (1, 'rollA', 26, 0)], [D0, (.16, 'fall1', R, 2), (.28, 'fall3', R + 2, 6), (.40, 'roll1', R + 4, 0), (.94, 'roll1', R + 4, 0), (1, 'down1', R + 6, 0)])
CLIPS['schoolboy'] = CLIPS['rollup']
clip('legsweep', 1.3, [.56], 'slam', .55, ('stand', 'down'), [S0, (.18, 'ddtA', 14, 0), (.36, 'lowB', 14, 0), (.60, 'kneel1', 14, 0), (1, 'idle1', 4, 0)], [D0, (.18, 'hitHi2', R - 4, 0), (.34, 'fall1', R, 6), (.44, 'fall3', R + 4, 10)] + flat(.56, R + 10))
clip('sunsetflip', 1.9, [.64, .77, .9], 'count', .4, ('sit', 'down'), [(0, 'run1', -30, 0), (.12, 'run3', -14, 0), (.24, 'fly1', 6, 50), (.34, 'toss1', 28, 70), (.44, 'toss2', 48, 34), (.54, 'figA', 58, 0, 1), (1, 'figA', 58, 0, 1)], [(0, 'dazed1', R, 0), (.40, 'dazed2', R, 0), (.50, 'fall1', R, 2), (.58, 'fall3', R, 4), (.64, 'roll1', R - 2, 0), (1, 'roll1', R - 2, 0)])
# ------------------------------------------------ everything else
clip('taunt', 1.9, [], None, 0, ('stand', 'down'), [(0, 'idle1', 0, 0), (.12, 'flex1', 0, 0), (.28, 'flex2', 0, 0), (.44, 'flex1', 0, 0), (.60, 'flex2', 0, 0), (.72, 'flex3', 0, 0), (.92, 'flex3', 0, 0), (1, 'idle1', 0, 0)], [(0, 'down1', R + 8, 0), (.5, 'down2', R + 8, 0), (1, 'down1', R + 8, 0)])
clip('tag', .9, [.45], 'punch', .1, ('stand', 'stand'), [S0, (.30, 'tag1', -2, 0), (.70, 'tag1', -2, 0), (1, 'idle1', 0, 0)], [D0, (.30, 'tag1', R + 4, 0), (.70, 'tag1', R + 4, 0), (1, 'idle1', R, 0)])
clip('bladejob', 2.4, [.22], 'punch', .3, ('stand', 'hurt'), [S0, (.12, 'jabA', -3, 0), (.21, 'jabB', 7, 0), (.34, 'jabB', 7, 0), (.46, 'idle1', 2, 0), (.70, 'point1', 0, 0), (.86, 'point2', 0, 0), (1, 'idle1', 0, 0)], [D0, (.21, 'idle2', R, 0), (.24, 'hitHi', R + 3, 0), (.36, 'kneeb', R + 6, 0), (.46, 'blade1', R + 6, 0), (.56, 'blade2', R + 6, 0), (.66, 'blade1', R + 6, 0), (.78, 'kneel1', R + 6, 0), (.90, 'dazed1', R + 5, 0), (1, 'dazed2', R + 4, 0)])
CLIPS['bladejob']['blood'] = [(.56, 1), (.66, 2), (.90, 3)]
clip('refbump', 1.2, [.46], 'bodyslam_big', .6, ('stand', 'down'), [(0, 'run1', -40, 0), (.20, 'run4', -20, 0), (.42, 'shoulderB', 8, 0), (.70, 'shoulderB', 10, 0), (1, 'idle1', 6, 0)], [D0, (.44, 'idle1', R, 0)] + bumpback(.48, .92, R, 26, 14) + [(1, 'down2', R + 28, 0)])
clip('cageclimb', 2.0, [], 'cage', 0, ('stand', 'down'), [(0, 'idle1', 0, 0), (.14, 'climb1', -6, 6), (.32, 'climb2', -6, 16), (.50, 'climb1', -6, 26), (.68, 'climb2', -6, 36), (.84, 'climb1', -6, 40), (1, 'climb2', -6, 44)], [(0, 'down1', R + 12, 0), (.5, 'down2', R + 12, 0), (1, 'kneeb', R + 6, 0)])
clip('cageescape', 2.4, [], 'cage', 0, ('stand', 'down'), [(0, 'climb1', -6, 20), (.16, 'climb2', -6, 36), (.32, 'climb1', -6, 52), (.48, 'climb2', -6, 68), (.62, 'climb1', -6, 84), (.76, 'climb2', -6, 98), (.90, 'cheer1', -6, 108), (1, 'cheer2', -6, 108)], [(0, 'down1', R + 12, 0), (.5, 'down2', R + 12, 0), (1, 'kneeb', R + 6, 0)])
# ------------------------------------------------ version 6: corner work, limb work and counters, built only from drawings already on the sheets
LATE = len(CLIPS)
CD = R + 6   # his back on the pads
def corner(name, dur, hits, a, d, sfx='punch', shake=.35, end=('stand', 'hurt')): clip(name, dur, hits, sfx, shake, end, a, [(0, 'cornD', CD, 0)] + d)
def flurry(name, wind, hit, at, ts, sfx, react='hitHi2', step=.2, back=6, dur=1.3):   # the same blow again and again to a man propped in the corner
    a = [(0, 'idle1', at - back, 0)]; d = []
    for t in ts: a += [(t - step * .55, wind, at - back, 0), (t - .02, hit, at, 0), (t + step * .25, hit, at, 0)]; d += [(t - .01, 'cornD', CD, 0), (t + .02, react, CD + 3, 0), (t + step * .3, 'cornD', CD, 0)]
    corner(name, dur, ts, a + [(1, 'idle1', at - back, 0)], d + [(1, 'dazed1', CD, 0)], sfx)
flurry('cornerchop', 'chopA', 'chopB', -4, [.28, .68], 'chop', step=.3)
flurry('cornerforearm', 'foreA', 'foreB', 2, [.28, .68], 'punch', 'hitHi', step=.3)
flurry('cornershoulder', 'crouch', 'shoulderB', 9, [.22, .48, .74], 'slam', 'hitLo', back=14, dur=1.7)
corner('cornerclothes', 1.3, [.46], [(0, 'run1', -62, 0), (.12, 'run3', -46, 0), (.24, 'run5', -28, 0), (.34, 'lariatA', -16, 0), (.44, 'lariatB', -4, 0), (.66, 'lariatB', -2, 0), (1, 'idle1', -8, 0)], [(.45, 'cornD', CD, 0), (.49, 'ropeD', CD + 3, 0), (.64, 'dazed1', CD, 0), (.80, 'kneeb', CD - 2, 0), (1, 'sit1', CD - 2, 0)], 'slam', .8, ('stand', 'sit'))
corner('cornerknee', 1.2, [.46], [(0, 'run1', -62, 0), (.12, 'run3', -42, 0), (.24, 'run5', -22, 0), (.36, 'kdrop', -2, 16), (.46, 'kdrop', 12, 24), (.58, 'crouch', 4, 0), (1, 'idle1', -6, 0)], [(.45, 'cornD', CD, 0), (.49, 'hitHi', CD + 3, 0), (.66, 'dazed1', CD, 0), (.80, 'kneeb', CD - 2, 0), (1, 'sit1', CD - 2, 0)], 'kick', .7, ('stand', 'sit'))
_st = [.24, .42, .60, .78]
corner('cornerstomp', 1.7, _st, [(0, 'idle1', 0, 0)] + [k for t in _st for k in ((t - .07, 'stompA', 2, 0), (t, 'stompB', 6, 0), (t + .06, 'stompB', 6, 0))] + [(1, 'idle1', 0, 0)], [(.10, 'kneeb', CD, 0), (.18, 'sit1', CD, 0)] + [k for t in _st for k in ((t + .01, 'sit1', CD + 2, 2), (t + .05, 'sit1', CD, 0))] + [(1, 'sit1', CD, 0)], 'thud', .35, ('stand', 'sit'))
corner('cornerchoke', 1.6, [.35, .6, .85], [(0, 'idle1', -12, 0), (.14, 'choke2', -11, 0), (.34, 'choke2b', -10, 0), (.52, 'choke2', -11, 0), (.70, 'choke2b', -10, 0), (.88, 'choke2', -11, 0), (1, 'idle1', -12, 0)], [(.16, 'slpD', CD, 0), (.36, 'hitHi2', CD + 2, 0), (.54, 'slpD', CD, 0), (.72, 'hitHi2', CD + 2, 0), (1, 'dazed1', CD, 0)], 'thud', .15)
# ---- legs
def lowdown(name, dur, hits, a, dx, sfx='thud', shake=.5, end=('stand', 'down')): clip(name, dur, hits, sfx, shake, end, a, [(0, 'down1', dx, 0)] + [k for t in hits for k in ((t - .01, 'down1', dx, 0), (t + .03, 'downhurt', dx, 3), (t + .14, 'downhurt', dx, 0))] + [(1, 'down2', dx, 0)])
lowdown('legstomp', 1.1, [.34, .74], [(0, 'idle1', 2, 0), (.16, 'stompA', 6, 0), (.28, 'stompA', 6, 0), (.34, 'stompB', 10, 0), (.46, 'stompB', 10, 0), (.58, 'stompA', 6, 0), (.68, 'stompA', 6, 0), (.74, 'stompB', 10, 0), (.88, 'stompB', 10, 0), (1, 'idle1', 4, 0)], R + 24)
lowdown('legknee', 1.25, [.62], [(0, 'idle1', -16, 0), (.20, 'crouch', -14, 0), (.38, 'kdrop', 0, 26), (.52, 'kdrop', 12, 20), (.62, 'kneel1', 16, 5), (.84, 'kneel1', 14, 2), (1, 'idle1', 4, 0)], R + 14)
lowdown('legelbow', 1.25, [.62], [(0, 'idle1', -18, 0), (.18, 'swingA', -18, 0), (.34, 'elb1', -10, 22), (.48, 'elb2', 2, 28), (.62, 'elb3', 12, 7), (.80, 'elb3', 12, 6), (1, 'kneel1', 6, 0)], R + 16, end=('kneel', 'down'))
clip('toehold', 2.4, [.36, .60, .84], 'thud', .2, ('stand', 'down'), [(0, 'idle1', 2, 0), (.12, 'crouch', 8, 0), (.22, 'crabA', 14, 0), (.30, 'crabA', 14, 0, 1), (.38, 'crabA', 14, 0), (.54, 'crabA', 14, 0, 1), (.62, 'crabA', 14, 0), (.78, 'crabA', 14, 0, 1), (.86, 'crabA', 14, 0), (1, 'idle1', 2, 0)], [(0, 'down1', R + 20, 0)] + [k for t in (.36, .60, .84) for k in ((t, 'downhurt', R + 20, 0), (t + .12, 'down1', R + 20, 0))] + [(1, 'down2', R + 20, 0)])
clip('anklelock', 2.6, [.42, .74], 'thud', .15, ('stand', 'downfront'), [(0, 'idle1', 2, 0), (.12, 'crouch', 4, 0), (.24, 'surfA', 8, 0), (.90, 'surfA', 8, 0), (1, 'idle1', 0, 0)], [(0, 'front1', R + 12, 0, 1), (.30, 'front1', R + 12, 0, 1), (.42, 'getA', R + 12, 0, 1), (.56, 'front2', R + 12, 0, 1), (.74, 'getA', R + 12, 0, 1), (.88, 'front1', R + 12, 0, 1), (1, 'front1', R + 12, 0, 1)])
clip('shinkick', .8, [.46], 'kick', .35, ('stand', 'hurt'), [S0, (.18, 'stompA', 8, 0), (.36, 'stompA', 12, 0), (.44, 'stompB', 24, 0), (.70, 'stompB', 24, 0), (1, 'idle1', 6, 0)], [D0, (.44, 'idle2', N, 0), (.48, 'hitLo', N + 1, 0), (.74, 'bentL', N + 3, 0), (1, 'stag1', N + 4, 0)])
clip('kneebreaker', 1.8, [.66], 'slam', .7, ('stand', 'kneel'), [S0, (.14, 'waistA', 6, 0), (.26, 'squat', 8, 0), (.38, 'hugA', 8, 0), (.54, 'hugA2', 8, 0), (.65, 'kneeK', 10, 0), (.84, 'kneeK', 10, 0), (1, 'idle1', 0, 0)], [D0, (.14, 'grabbed', R - 4, 0), (.26, 'hitLo', R - 8, 0), (.40, 'neckup', R - 6, 24), (.54, 'neckup', R - 6, 28), (.66, 'sit1', R + 2, 14), (.76, 'stag1', R + 8, 0), (.90, 'kneeb', R + 12, 0), (1, 'kneeb', R + 12, 0)])
clip('dragonscrew', 1.5, [.66], 'slam', .7, ('stand', 'downfront'), [S0, (.20, 'lock1', 2, 0), (.34, 'waistA', 4, 0), (.48, 'waistA', 4, 0), (.58, 'tossA', 10, 0), (.68, 'throw', 14, 0), (.84, 'throw', 14, 0), (1, 'idle1', 6, 0)], [D0, (.14, 'kickA', N, 0), (.26, 'kickB', N - 4, 0), (.48, 'kickB', N - 4, 0), (.56, 'toss1', N - 2, 14), (.62, 'inv4', N + 4, 14), (.67, 'front1', N + 8, 0), (.74, 'front1', N + 9, 4), (1, 'front2', N + 9, 0)])
# ---- arms
clip('hammerlock', 2.0, [.4, .7], 'thud', .2, ('stand', 'hurt'), [S0, (.14, 'lock1', 6, 0), (.28, 'wristA', 10, 0), (.44, 'wristA2', 11, 0), (.60, 'wristA', 10, 0), (.76, 'wristA2', 11, 0), (.90, 'wristA', 10, 0), (1, 'idle1', 0, 0)], [(0, 'idle1', R, 0, 1), (.14, 'grabbed', R - 2, 0, 1), (.28, 'wristD', R - 2, 0, 1), (.44, 'wristD2', R, 0, 1), (.60, 'wristD', R - 2, 0, 1), (.76, 'wristD2', R, 0, 1), (.90, 'wristD', R - 2, 0, 1), (1, 'dazed2', R + 8, 0, 1)])
clip('armbreaker', 1.7, [.62], 'slam', .6, ('stand', 'kneel'), [S0, (.14, 'wristA', 0, 0), (.30, 'wristA2', -2, 0), (.46, 'wristA', 2, 0), (.60, 'kneeK', 6, 0), (.82, 'kneeK', 6, 0), (1, 'idle1', 0, 0)], [D0, (.14, 'wristD', R - 1, 0), (.30, 'wristD2', R - 3, 0), (.46, 'wristD', R - 1, 0), (.60, 'bentL', R, 0), (.66, 'hitLo', R + 2, 4), (.78, 'kneeb', R + 8, 0), (1, 'kneeb', R + 10, 0)])
clip('shoulderbreaker', 2.0, [.68], 'bodyslam_big', .9, ('stand', 'down'), [S0, (.10, 'kickB', 2, 0), (.18, 'kickB', 2, 0), (.26, 'squat', 8, 0), (.38, 'pileA', 8, 0), (.58, 'pileA', 8, 0), (.68, 'kneeK', 6, 0), (.86, 'kneeK', 6, 0), (1, 'idle1', 2, 0)], [D0, (.10, 'hitLo', R - 2, 0), (.24, 'bentL', R - 10, 0), (.32, 'inv1', R - 16, 26), (.40, 'inv2', R - 18, 34), (.58, 'inv2', R - 18, 38), (.68, 'inv2', R - 14, 18), (.76, 'inv3', R - 6, 12), (.84, 'inv4', R + 4, 4), (.90, 'bump', R + 12, 0), (1, 'down1', R + 14, 0)])
# ---- the head
clip('facesmash', 1.7, [.34, .58, .82], 'thud', .4, ('kneel', 'downfront'), [(0, 'idle1', 2, 0), (.12, 'crouch', 8, 0), (.22, 'camA', 14, 0), (.90, 'camA', 14, 0), (1, 'kneel1', 10, 0)], [(0, 'front1', R - 6, 0, 1), (.20, 'front1', R - 6, 0, 1)] + [k for t in (.34, .58, .82) for k in ((t - .08, 'camD', R - 6, 0, 1), (t, 'front1', R - 6, 0, 1))] + [(1, 'front2', R - 6, 0, 1)])
# ---- over the top, and from the top onto a man who is standing
clip('backdrop', 1.6, [.70], 'bodyslam_big', .9, ('stand', 'down'), [S0, (.14, 'crouch', 0, 0), (.24, 'bentL', 0, 0), (.38, 'bentL', 0, 0), (.48, 'throw', 0, 0), (.56, 'cheer1', -2, 0), (.84, 'cheer1', -2, 0), (1, 'idle1', 0, 0)], [(0, 'run1', R + 70, 0), (.10, 'run3', R + 50, 0), (.20, 'run5', R + 28, 0), (.32, 'bow', R - 2, 4), (.42, 'toss1', 16, 40), (.52, 'inv2', -10, 62), (.62, 'inv4', -36, 30), (.70, 'bump', -50, 0, 1), (.76, 'bump', -51, 7, 1), (.84, 'down1', -52, 0, 1), (1, 'down2', -52, 0, 1)])
PERCH = [(0, 'climb1', -50, 14), (.10, 'climb2', -50, 22), (.18, 'climb1', -50, 32), (.27, 'perch', -50, 42), (.36, 'perch2', -50, 42), (.43, 'perch', -50, 42)]
def dive(name, seq, end, hit, dist=24, h=10): clip(name, 2.0, [hit], 'bodyslam_big', .9, (end, 'down'), PERCH + seq, [(0, 'dazed1', R, 0), (.30, 'dazed2', R, 0), (hit - .01, 'dazed1', R, 0)] + bumpback(hit + .02, min(.95, hit + .28), R, dist, h) + [(1, 'down2', R + dist + 2, 0)])
dive('topcross', [(.50, 'fly1', -28, 66), (.58, 'cross', 6, 50), (.66, 'cross', 26, 26), (.76, 'cross', 42, 8), (.88, 'cover1', 48, 6), (1, 'cover2', 44, 4)], 'cover', .62)
dive('topaxe', [(.50, 'axeA', -28, 64), (.58, 'axeA', -4, 36), (.64, 'axeB', 14, 8), (.72, 'axeB', 16, 0), (.86, 'crouch', 14, 0), (1, 'idle1', 10, 0)], 'stand', .62)
ALIAS = {'topelbowdrop': 'topelbow', 'fallawayslam': 'bellytobelly', 'northernlights': 'suplex', 'bite': 'headbutt', 'uppercut': 'punch'}
import poses
poses.P('splashG', turn=-22, pitch=86, sp=(-4, 0, 0), hd=(-26, 14, 0), ar=poses.arm(.20, .40, .72, .2), al=poses.arm(.20, .40, .72, .2), lr=poses.lg(-.05, -.95, .22, fp=60), ll=poses.lg(-.10, -.93, .18, fp=60), gnd=1)
_seen = lambda c: [k[1] for k in c['a'] + c['d']]
for n, c in CLIPS.items():
    for p in _seen(c):
        if p not in poses.POSES: raise SystemExit(f'{n}: no pose {p}')
    for tr in (c['a'], c['d']):
        if any(x[0] >= y[0] for x, y in zip(tr, tr[1:])): raise SystemExit(f'{n}: times out of order {[k[0] for k in tr]}')

def tween(a, b, f):
    """Blend two poses. Planted legs stay planted; when one key plants and the other does not, the airborne legs win."""
    A, B = poses.POSES[a], poses.POSES[b]; o = {}
    def lp(x, y):
        if isinstance(x, dict): return {k: (lp(x.get(k, y.get(k)), y.get(k, x.get(k)))) for k in set(x) | set(y)}
        if isinstance(x, (tuple, list)): return tuple(p + (q - p) * f for p, q in zip(x, y))
        return x + (y - x) * f
    for k in set(A) | set(B):
        if k in ('lr', 'll'):
            u, v = A[k], B[k]
            if ('g' in u) != ('g' in v): o[k] = u if ('t' in u) else v
            else: o[k] = lp(u, v)
        elif k == 'gnd': o[k] = 1
        elif k in ('pos', 'sp', 'hd'): o[k] = lp(A.get(k, (0, 0, 0)), B.get(k, (0, 0, 0)))
        elif k in ('pitch', 'roll', 'yaw'): o[k] = lp(A.get(k, 0), B.get(k, 0))
        else: o[k] = lp(A[k], B[k]) if k in A and k in B else A.get(k, B.get(k))
    return o
def move(a, b):
    """Rough size of the change between two poses, so in-betweens are only drawn where they show."""
    A, B = poses.POSES[a], poses.POSES[b]; m = abs(A.get('pitch', 0) - B.get('pitch', 0)) / 60 + abs(A.get('sp', (0,))[0] - B.get('sp', (0,))[0]) / 60 + abs(A.get('turn', 38) - B.get('turn', 38)) / 90
    for k in ('ar', 'al'):
        if k in A and k in B: m = max(m, sum(abs(p - q) for p, q in zip(A[k]['t'], B[k]['t'])) * .55)
    for k in ('lr', 'll'):
        if ('g' in A[k]) == ('g' in B[k]): q = 'g' if 'g' in A[k] else 't'; m = max(m, sum(abs(x - y) for x, y in zip(A[k][q], B[k][q])) * .6)
        else: m = max(m, .4)
    return m + abs(A.get('pos', (0, 0, 0))[1] - B.get('pos', (0, 0, 0))[1])
SKIP = {('down1', 'down2'), ('idle1', 'idle2'), ('front1', 'front2'), ('climb1', 'climb2'), ('crabA', 'crabA2')}
DRAWN = None   # once set: the drawings on the finished sheets, and later clips make do with them
def frames_for(track, dur):
    """Adds in-between drawings wherever two different poses are far enough apart in time."""
    out = []
    for k, n in zip(track, track[1:]):
        out.append((k[0], k[1], k[2], k[3], k[4])); gap = (n[0] - k[0]) * dur
        a, b = k[1], n[1]
        if a == b or k[4] != n[4] or tuple(sorted((a, b))) in SKIP or a[:3] == b[:3] == 'run' or a[:4] == b[:4] == 'walk': continue
        pa, pb = poses.POSES[a].get('pitch', 0), poses.POSES[b].get('pitch', 0)
        if abs(pa - pb) > 140 or gap < .10: continue
        if move(a, b) < .80: continue
        lo, hi = sorted((a, b))
        if DRAWN and f'{lo}~{hi}' not in DRAWN: continue
        out.append((k[0] + (n[0] - k[0]) * .5, f'{lo}~{hi}', None, None, k[4]))
    out.append(track[-1]); return out
def posedef(fid):
    if '~' in fid: a, b = fid.split('~'); return tween(a, b, .5)
    return poses.POSES[fid]
_early = list(CLIPS.values())[:LATE]
DRAWN = {k[1] for c in _early for w in 'ad' for k in frames_for(c[w], c['dur'])} | {f for fs, _ in poses.LOOPS.values() for f in fs}
for _n, _c in list(CLIPS.items())[LATE:]:
    _miss = {k[1] for w in 'ad' for k in _c[w]} - DRAWN
    if _miss: raise SystemExit(f'{_n}: not on the sheets {_miss}')
def all_frames():
    s = set()
    for c in CLIPS.values():
        for tr in (c['a'], c['d']): s |= {k[1] for k in frames_for(tr, c['dur'])}
    for l, _ in poses.LOOPS.values(): s |= set(l)
    return sorted(s)
if __name__ == '__main__':
    f = all_frames(); print(len(CLIPS), 'clips', len(f), 'frames', sum('~' in x for x in f), 'in-betweens')
