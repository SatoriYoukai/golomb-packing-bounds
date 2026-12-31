"""Single-threaded column generation for asymptotic Golomb ruler packings."""

import os

for name in [
    "OPENBLAS_NUM_THREADS",
    "OMP_NUM_THREADS",
    "NUMEXPR_NUM_THREADS",
    "VECLIB_MAXIMUM_THREADS",
    "MKL_NUM_THREADS",
    "BLIS_NUM_THREADS",
    "RAYON_NUM_THREADS",
]:
    os.environ[name] = "1"
import sys
import time
import json
from pathlib import Path

import numpy as np
import scipy.sparse as sp
import clarabel

upstream_paper = (
    Path(os.environ["BEATARXIV_ROOT"]).resolve()
    / "papers"
    / "golomb-ruler-packing-density-t6"
)
sys.path.insert(0, str(upstream_paper))
import verify

T0 = time.perf_counter()


def tell(*args):
    print("%.1f" % (time.perf_counter() - T0), *args, flush=True)


def load(fn):
    f = json.load(open(fn))
    return (
        f["span"],
        np.array([r["pattern"] for r in f["patterns"]], np.int32),
        np.array([r["weight"] for r in f["patterns"]], np.float64),
    )


def save(fn, n, pts, w, scale=10**16):
    doc = {
        "marks": 6,
        "span": int(n),
        "patterns": [
            {"pattern": p.tolist(), "weight": round(float(v) * scale)}
            for p, v in zip(pts, w)
            if round(float(v) * scale) > 0
        ],
    }
    if len(doc["patterns"]) > 8192:
        return None
    m = verify.Mixture.parse(doc)
    c = m.coverage()
    tell(
        "exact",
        float(c) * 1e9,
        len(doc["patterns"]),
        "peak",
        sum(x["weight"] for x in doc["patterns"]) * 15 / n / float(c) / scale,
    )
    prev = Path(fn)
    if prev.exists() and verify.read(prev).coverage() > c:
        return c
    tmp = Path(fn + ".tmp")
    tmp.write_text(json.dumps(doc, separators=(",", ":")) + "\n")
    tmp.replace(fn)
    return c


I, J = np.triu_indices(6, 1)


def maps(n, pts):
    m = len(pts)
    gaps = (pts[:, J] - pts[:, I]).ravel()
    A = sp.csc_matrix(
        (1.0 + ((gaps == 0) | (gaps == n)), gaps, np.arange(0, 15 * m + 1, 15)),
        shape=(n + 1, m),
    )
    idx = np.flatnonzero(pts[:, -1] == n)
    links = pts[idx, 1:-1].ravel()
    links = np.r_[links, n - links]
    B = sp.csc_matrix(
        (np.ones(len(links)), (links, np.tile(np.repeat(idx, 4), 2))), shape=(n + 1, m)
    )
    A.sum_duplicates()
    return A, B


def cone(n, pts, tol=1e-10, verbose=False):
    """Minimize -sum weights. Slack s_i=1-L_i. Need q_i<=s_i+s_{i+1}+z_i,
    |z_i|<=2 sqrt(s_i s_{i+1}), via the 3D second-order cone."""
    m = len(pts)
    r = n + 1
    A, B = maps(n, pts)
    C = (B[1:] - B[:-1]).tocsc()
    active = np.unique(C.nonzero()[0])
    d = len(active)
    E = sp.eye(r, format="csr")
    F = sp.eye(d)
    G = sp.eye(m)
    R = E[active]
    S = E[active + 1]
    W = sp.bmat(
        [[A, E, None], [-G, None, None], [None, -E, None], [C[active], -R - S, -F]],
        format="csc",
    )
    Y = sp.bmat(
        [[None, -R - S, None], [None, -R + S, None], [None, None, -F]], format="csr"
    )
    Y = Y[np.arange(3 * d).reshape(3, d).T.ravel()]
    Z = sp.vstack([W, sp.hstack([sp.csc_matrix((3 * d, m)), Y])], format="csc")
    b = np.r_[np.ones(r), np.zeros(m + r + 4 * d)]
    q = np.r_[-np.ones(m), np.zeros(r + d)]
    cones = [clarabel.ZeroConeT(r), clarabel.NonnegativeConeT(m + r + d)] + [
        clarabel.SecondOrderConeT(3)
    ] * d
    settings = clarabel.DefaultSettings()
    settings.verbose = verbose
    settings.max_threads = 1
    settings.max_iter = 180
    settings.tol_gap_abs = settings.tol_gap_rel = settings.tol_feas = tol
    P = sp.csc_matrix((m + r + d, m + r + d))
    tell("cone", m, r, d, Z.nnz)
    solver = clarabel.DefaultSolver(P, q, Z, b, cones, settings)
    sol = solver.solve()
    x = np.asarray(sol.x)
    w = x[:m]
    dual = np.asarray(sol.z)
    p = dual[:r].copy()
    u = np.zeros(n)
    u[active] = dual[2 * r + m : 2 * r + m + d]
    l = np.r_[0.0, u] - np.r_[u, 0.0]
    tell(
        "solution",
        sol.status,
        sol.iterations,
        "est",
        sum(w) * 15 / n * 1e9,
        "primal",
        sol.r_prim,
        "dual",
        sol.r_dual,
        "gap",
        sol.obj_val_dual - sol.obj_val,
        "p",
        np.min(p),
        np.max(p),
        "u",
        np.max(u),
    )
    prices = p.copy()
    prices[[0, n]] *= 2
    return w, prices, l


def cost(n, pts, p, l):
    values = p[pts[:, J] - pts[:, I]].sum(1)
    isfull = pts[:, -1] == n
    links = pts[isfull, 1:-1]
    values[isfull] += (l[links] + l[n - links]).sum(axis=1)
    return values
