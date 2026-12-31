"""Single-threaded SOCP master for seven-mark fractional grid mixtures."""
from __future__ import annotations

import os
for _library in ("OPENBLAS", "OMP", "MKL", "NUMEXPR", "BLIS", "RAYON"):
    os.environ[_library + "_NUM_THREADS"] = "1"
os.environ["VECLIB_MAXIMUM_THREADS"] = "1"

import json
from pathlib import Path

import clarabel
import numpy as np
import scipy.sparse as sp

from audit import evaluate, read

LEFT, RIGHT = np.triu_indices(7, 1)


def load(path):
    doc = read(path)
    evaluate(doc)
    rows = doc["patterns"]
    points = np.array([r["pattern"] for r in rows], np.int32)
    mass = np.array([r["weight"] for r in rows], np.float64)
    return doc["span"], points, mass


def save(path, n, points, weights):
    """Keep the best exact fraction, even if two scores have the same floor."""
    rows = []
    for p, w in zip(points, weights, strict=True):
        wi = round(float(w) * 10**16)
        if wi > 0:
            rows.append({"pattern": p.tolist(), "weight": wi})
    doc = {"marks": 7, "span": int(n), "patterns": rows}
    score = evaluate(doc)[0]
    if path.exists() and evaluate(read(path))[0] > score:
        return score
    data = (json.dumps(doc, separators=(",", ":")) + "\n").encode("ascii")
    if len(data) > 1 << 20:
        raise ValueError("witness exceeds one MiB")
    tmp = Path(str(path) + ".tmp")
    tmp.write_bytes(data)
    tmp.replace(path)
    return score


def incidence(n, points):
    """Columns give knot loads (with boundary doubling) and full-row links."""
    m = len(points)
    gaps = (points[:, RIGHT] - points[:, LEFT]).ravel()
    knots = sp.csc_matrix(
        (1.0 + ((gaps == 0) | (gaps == n)), gaps, np.arange(0, 21 * m + 1, 21)),
        shape=(n + 1, m),
    )
    idx = np.flatnonzero(points[:, -1] == n)
    links = points[idx, 1:-1].ravel()
    links = np.r_[links, n - links]
    endpoints = sp.csc_matrix(
        (np.ones(len(links)), (links, np.tile(np.repeat(idx, 5), 2))),
        shape=(n + 1, m),
    )
    knots.sum_duplicates()
    return knots, endpoints


def master(n, points):
    """Solve the restricted master, returning masses and two sets of dual prices."""
    m, r = len(points), n + 1
    knots, endpoint = incidence(n, points)
    difference = (endpoint[1:] - endpoint[:-1]).tocsc()
    active = np.unique(difference.nonzero()[0])
    d = len(active)

    # Variables are nonnegative row masses, nonnegative knot slacks and free z.
    # For q_i = A_{i+1} - A_i, impose q_i <= s_i + s_{i+1} + z_i,
    # then (s_i + s_{i+1}, s_i - s_{i+1}, z_i) in the Lorentz cone.
    eye = sp.eye(r, format="csr")
    left, right = eye[active], eye[active + 1]
    aux = sp.eye(d)
    linear = sp.bmat(
        [
            [knots, eye, None],
            [-sp.eye(m), None, None],
            [None, -eye, None],
            [difference[active], -left - right, -aux],
        ],
        format="csc",
    )
    triples = sp.bmat(
        [[None, -left - right, None], [None, -left + right, None], [None, None, -aux]],
        format="csr",
    )
    triples = triples[np.arange(3 * d).reshape(3, d).T.ravel()]
    matrix = sp.vstack(
        [linear, sp.hstack([sp.csc_matrix((3 * d, m)), triples])], format="csc"
    )
    rhs = np.r_[np.ones(r), np.zeros(m + r + 4 * d)]
    objective = np.r_[-np.ones(m), np.zeros(r + d)]
    cones = [clarabel.ZeroConeT(r), clarabel.NonnegativeConeT(m + r + d)]
    cones.extend([clarabel.SecondOrderConeT(3)] * d)
    opt = clarabel.DefaultSettings()
    opt.max_threads = 1
    opt.max_iter = 180
    opt.verbose = False
    opt.tol_gap_abs = opt.tol_gap_rel = opt.tol_feas = 1e-10
    zero = sp.csc_matrix((m + r + d, m + r + d))
    sol = clarabel.DefaultSolver(zero, objective, matrix, rhs, cones, opt).solve()
    if str(sol.status) not in ("Solved", "AlmostSolved"):
        raise RuntimeError(f"Clarabel stopped with {sol.status}")
    w = np.asarray(sol.x)[:m]
    dual = np.asarray(sol.z)
    gap_prices = dual[:r].copy()
    gap_prices[[0, n]] *= 2
    u = np.zeros(n)
    u[active] = dual[2 * r + m : 2 * r + m + d]
    link_prices = np.r_[0.0, u] - np.r_[u, 0.0]
    return w, gap_prices, link_prices


def cost(n, points, p, link):
    value = p[points[:, RIGHT] - points[:, LEFT]].sum(1)
    full = points[:, -1] == n
    interior = points[full, 1:-1]
    value[full] += (link[interior] + link[n - interior]).sum(axis=1)
    return value


def peak(n, points, weights):
    """Floating-point peak for initializing a refined grid only."""
    knots, endpoint = incidence(n, points)
    load = knots @ weights
    difference = np.diff(endpoint @ weights)
    slopes = np.diff(load) + difference
    use = (slopes > 0) & (slopes < 2 * difference)
    return np.max(np.r_[load, load[:-1][use] + slopes[use] ** 2 / (4 * difference[use])])
