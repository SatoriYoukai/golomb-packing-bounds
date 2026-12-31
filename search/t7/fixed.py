"""Optimize ordinary rows after fixing the full-span endpoint distribution."""
from __future__ import annotations

from assignments import full_rows
from audit import audit, read
from optimizer import clarabel, incidence, load, master, np, save, sp
from patterns import canonical, refine


def ordinary(n, source, parent_seed, retained):
    """Refine then rescale with an independent common shift per row."""
    m, rows, w = load(source)
    integers = [r["weight"] for r in read(source)["patterns"]]
    lifted = refine(m, rows, w, 2, parent_seed, retained, integers)
    m *= 2
    rng = np.random.default_rng(parent_seed + 1)
    batches = []
    for _ in range(2):
        shift = rng.integers(0, m, size=(len(lifted), 1), dtype=np.int64)
        new = (n * lifted.astype(np.int64) + shift) // m
        batches.append(canonical(n, new))
    rows = np.unique(np.vstack(batches), axis=0)
    return rows[rows[:, -1] < n]


def capacities(n, rows, mass, price):
    """Reserve slack for every positive difference of the full-row link profile."""
    knots, links = incidence(n, rows)
    rising = np.maximum(0.0, np.diff(links @ mass))
    price = np.maximum(price.copy(), 1e-12)
    price[[0, n]] *= 0.5
    ratio = price[1:] / (price[:-1] + price[1:])
    left = rising * ratio * ratio
    right = rising * (1 - ratio) ** 2
    slack = np.maximum(np.r_[left, 0.0], np.r_[0.0, right])
    return 1.0 - slack - knots @ mass


def linear(n, rows, limits):
    """Maximize ordinary mass with the residual capacity at each knot."""
    knots, _ = incidence(n, rows)
    m = len(rows)
    matrix = sp.vstack((knots, -sp.eye(m)), format="csc")
    rhs = np.r_[limits, np.zeros(m)]
    cones = [clarabel.NonnegativeConeT(m + n + 1)]
    settings = clarabel.DefaultSettings()
    settings.max_threads = 1
    settings.max_iter = 110
    settings.verbose = False
    settings.tol_gap_abs = settings.tol_gap_rel = settings.tol_feas = 1e-11
    empty = sp.csc_matrix((m, m))
    sol = clarabel.DefaultSolver(empty, -np.ones(m), matrix, rhs, cones, settings).solve()
    print("LP columns", m, "status", sol.status, flush=True)
    if str(sol.status) not in ("Solved", "AlmostSolved"):
        raise RuntimeError(f"Clarabel stopped with {sol.status}")
    return np.maximum(np.asarray(sol.x), 0.0)


def run(source, output):
    old, parent, w = load(source)
    if old != 3072:
        raise ValueError("the final search starts at span 3072")
    integers = [r["weight"] for r in read(source)["patterns"]]
    points = refine(old, parent, w, 2, 1771, 4950, integers)
    print("reference grid", 2 * old, "columns", len(points), flush=True)
    weights, price, _ = master(2 * old, points)
    n = 8128
    full, mass = full_rows(n, points, weights, price, 650, 481, 10.0, 5, 9)
    linear_price = np.interp(np.arange(n + 1) * 6144 / n, np.arange(6145), price)
    limits = capacities(n, full, mass, linear_price)
    rows = ordinary(n, source, 8827, 4980)
    budget = 8192 - len(full)
    if budget < 1:
        raise ValueError("too many full-span rows")
    print("fixed rows", len(full), "ordinary budget", budget, flush=True)
    for _ in range(2):
        w = linear(n, rows, limits)
        idx = np.argsort(-w)[:budget]
        score = save(output, n, np.vstack((rows[idx], full)), np.r_[w[idx], mass])
        print("certified ppb", int(score * 10**9), flush=True)
        if len(rows) <= budget or w.sum() - w[idx].sum() < 1e-8:
            break
        rows = rows[np.sort(idx)]
    print("final", audit(output), flush=True)
