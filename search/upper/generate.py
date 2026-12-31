# SPDX-License-Identifier: Apache-2.0
"""Improve piecewise linear dual prices by adding low-cost pattern constraints."""

import os, time, json, math, argparse
from pathlib import Path

for k in (
    "OMP_NUM_THREADS",
    "OPENBLAS_NUM_THREADS",
    "MKL_NUM_THREADS",
    "NUMEXPR_NUM_THREADS",
):
    os.environ[k] = "1"

import highspy as hs
from oracle import minimum, sample
import numpy as np
from scipy.sparse import csr_matrix
from scipy.interpolate import PchipInterpolator
from fractions import Fraction

B = 10**13
S = 10**6


def fit(
    t,
    n,
    out,
    cycles=120,
    src=None,
    trust=100.0,
    cap=400000,
    dual="simplex",
    eps=None,
    pool=0,
):
    if t not in (6, 7) or not 1 <= n <= 4096 or not 0 < cycles or not 1 <= cap <= 10**7:
        raise ValueError("invalid search dimensions")
    if not 0 <= pool <= 64:
        raise ValueError("expected a block count between 0 and 64")
    if Path(out).exists():
        raise FileExistsError("use a new destination")
    top = math.comb(t, 2)
    start = time.perf_counter()

    def note(*a):
        print("%.2f" % (time.perf_counter() - start), *a, flush=True)

    if src is None:
        p0 = sample(t)
    else:
        info = json.loads(Path(src).read_text())
        if info["marks"] != t or info["grid"] + 1 != len(info["prices"]):
            raise ValueError("inconsistent source")
        p0 = np.array(info["prices"])
        p0 = p0 * (B / minimum(t, p0)[0])
    n0 = len(p0) - 1
    base = np.maximum(
        np.round(PchipInterpolator(np.arange(n0 + 1), p0)(np.linspace(0, n0, n + 1))), 0
    ).astype(np.int64)
    i, j = np.triu_indices(t, 1)
    capacity = np.ones(n + 1)
    capacity[[0, n]] = 0.5
    h = hs.Highs()
    h.setOptionValue("output_flag", False)
    h.setOptionValue("threads", 1)
    h.setOptionValue("solver", dual)
    h.setOptionValue("presolve", "off")
    if dual == "ipm":
        h.setOptionValue("run_crossover", "off")
        h.setOptionValue("ipm_optimality_tolerance", 1e-9)
    h.setOptionValue("primal_feasibility_tolerance", 1e-8)
    h.setOptionValue("dual_feasibility_tolerance", 1e-8)
    # Prices are base + S*x, with box constraints on x for stability.
    lb = np.maximum(-base / S, -trust)
    ub = np.full(n + 1, trust)
    h.addCols(n + 1, capacity, lb, ub, 0, [], [], [])

    def add(rows):
        if not len(rows):
            return

        g = rows[:, j] - rows[:, i]
        rhs = (B - base[g].sum(1)) / S
        m = len(rows)
        A = csr_matrix(
            (np.ones(g.size), g.ravel(), np.arange(0, g.size + 1, top)),
            shape=(m, n + 1),
        )
        A.sum_duplicates()
        status = h.addRows(
            m, rhs, np.full(m, hs.kHighsInf), A.nnz, A.indptr, A.indices, A.data
        )
        if status != hs.HighsStatus.kOk:
            raise RuntimeError(status)

    if eps is None:
        eps = (700 / n) ** 2 * 2e-6
    rng = np.random.default_rng(729)
    arg = None
    p = base.copy()
    best = Fraction(2)
    cut = B + round(B * eps)

    for iteration in range(cycles):
        m, arg, rows, cost, stats = minimum(t, p, cut, cap, arg=arg)
        # This is the sole ranking statistic. Even an incomplete relaxation
        # yields a valid upper bound after division by the true integer minimum.
        if m <= 0:
            raise ValueError("zero price minimum")
        ratio = Fraction(
            top * (2 * sum(map(int, p)) - int(p[0]) - int(p[-1])), 2 * n * m
        )
        if ratio < best:
            best = ratio
            doc = {"marks": t, "grid": n, "prices": list(map(int, p))}
            tmp = Path(out + ".tmp")
            tmp.write_bytes((json.dumps(doc, separators=(",", ":")) + "\n").encode())
            tmp.replace(out)
            np.savez(out + ".npz", arg=arg, m=m, ratio=float(ratio))
        note(
            iteration,
            "min",
            m,
            "ub",
            round(float(ratio) * 1e9, 5),
            "best",
            round(float(best) * 1e9, 5),
            "cuts",
            stats[0],
            "size",
            h.getNumRow(),
            "returned",
            len(rows),
            "bound",
            round(h.getObjectiveValue(), 5),
        )
        if (m >= B - 30 and iteration > 0) or len(rows) == 0:
            if iteration > 0:
                break
            cut = B + round(B * eps * 5)
            continue
        # The native routine always proves the minimum. It also returns a
        # bounded batch of cheap rows, useful for generating cuts.
        batch = 5 * (n + 1) if iteration == 0 else n + 1
        if len(rows) > batch and iteration == 0 and pool:
            # Price constraints with scarce distances must be represented too.
            # Split the pool into blocks to cover different parts of the search tree.
            fields = np.zeros((pool, n + 1), dtype=np.int32)
            for r, indices in enumerate(np.array_split(np.arange(len(rows)), pool)):
                # For each distance keep the cheapest row in this block.
                ordered = indices[np.argsort(cost[indices], kind="stable")]
                fields[r, :] = -1
                gaps = rows[ordered][:, j] - rows[ordered][:, i]
                # Choose first occurrence via unique, no unspecified repeated index writes.
                vals, first = np.unique(gaps.ravel(), return_index=True)
                fields[r, vals] = ordered[first // top]
            idx = np.unique(fields.ravel())
            idx = idx[idx >= 0]
            idx = np.unique(np.r_[idx, np.argpartition(cost, batch // 3)[: batch // 3]])
            if len(idx) < batch:
                idx = np.unique(
                    np.r_[idx, rng.choice(len(rows), batch - len(idx), replace=False)]
                )
            rows = rows[idx]
            note("selected pilot", len(rows), "out of", len(cost))
        elif len(rows) > batch:
            idx = np.argpartition(cost, batch)[:batch]
            rows = rows[idx]
        if stats[0] > cap:
            rows = np.vstack([rows, arg])
        note("adding", len(rows), "rows")
        add(rows)
        status = h.run()
        if h.getModelStatus() != hs.HighsModelStatus.kOptimal:
            note("solver status", str(h.getModelStatus()), str(status))
            break
        x = np.array(h.getSolution().col_value)
        p = np.maximum(base + np.rint(x * S).astype(np.int64), 0)
        cut = B - 30
        if iteration % 10 == 0:
            note(
                "nonzero trust",
                sum(abs(x) >= trust - 1e-6),
                "delta",
                min(x),
                max(x),
                "predicted",
                top * np.dot(p, capacity) * 1e9 / (n * B),
                "lp iters",
                h.getInfo().simplex_iteration_count,
            )
    note("done", t, n, "best", float(best) * 1e9, "exact", str(best))


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("t", type=int)
    a.add_argument("n", type=int)
    a.add_argument("out")
    a.add_argument("--cycles", type=int, default=120)
    a.add_argument("--trust", type=float, default=100)
    a.add_argument("--src")
    a.add_argument("--cap", type=int, default=400000)
    a.add_argument("--eps", type=float)
    a.add_argument("--pool", type=int, default=0)
    a.add_argument("--dual", default="simplex", choices=["simplex", "ipm"])
    fit(**vars(a.parse_args()))
