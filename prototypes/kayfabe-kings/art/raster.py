# PROTOTYPE - NOT FOR PRODUCTION
# Small z-buffer rasteriser: interpolates any vertex attributes into an image.
import numpy as np, numba as nb
@nb.njit(cache=True, fastmath=True)
def raster(P, T, A, TI, w, h, zb, ab, ib):
    k = A.shape[1]
    for t in range(T.shape[0]):
        a, b, c = T[t, 0], T[t, 1], T[t, 2]
        x0, y0, x1, y1, x2, y2 = P[a, 0], P[a, 1], P[b, 0], P[b, 1], P[c, 0], P[c, 1]
        ar = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        if abs(ar) < 1e-9: continue
        ia = 1.0 / ar
        mx = max(0, int(np.floor(min(x0, x1, x2)))); Mx = min(w - 1, int(np.ceil(max(x0, x1, x2))))
        my = max(0, int(np.floor(min(y0, y1, y2)))); My = min(h - 1, int(np.ceil(max(y0, y1, y2))))
        for y in range(my, My + 1):
            for x in range(mx, Mx + 1):
                px, py = x + .5, y + .5
                w1 = ((px - x0) * (y2 - y0) - (x2 - x0) * (py - y0)) * ia
                w2 = ((x1 - x0) * (py - y0) - (px - x0) * (y1 - y0)) * ia
                w0 = 1 - w1 - w2
                if w0 < -1e-6 or w1 < -1e-6 or w2 < -1e-6: continue
                z = w0 * P[a, 2] + w1 * P[b, 2] + w2 * P[c, 2]
                if z < zb[y, x]:
                    zb[y, x] = z; ib[y, x] = TI[t]
                    for q in range(k): ab[y, x, q] = w0 * A[a, q] + w1 * A[b, q] + w2 * A[c, q]
def buffers(w, h, k): return np.full((h, w), 1e9, np.float32), np.zeros((h, w, k), np.float32), np.full((h, w), -1, np.int32)
@nb.njit(cache=True, fastmath=True)
def vnormals(V, T):
    N = np.zeros_like(V)
    for t in range(T.shape[0]):
        a, b, c = T[t, 0], T[t, 1], T[t, 2]
        u = V[b] - V[a]; v = V[c] - V[a]
        n0 = u[1] * v[2] - u[2] * v[1]; n1 = u[2] * v[0] - u[0] * v[2]; n2 = u[0] * v[1] - u[1] * v[0]
        for q in (a, b, c): N[q, 0] += n0; N[q, 1] += n1; N[q, 2] += n2
    for i in range(N.shape[0]):
        l = np.sqrt(N[i, 0] ** 2 + N[i, 1] ** 2 + N[i, 2] ** 2) + 1e-12
        N[i] /= l
    return N
