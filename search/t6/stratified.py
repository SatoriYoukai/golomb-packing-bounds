"""Stratified column generation: distinguish endpoint-link terms from ordinary gaps."""

import argparse
from refine import canonical, axis, bundles, random_moves
from search import cone, load, save, cost, tell, np


def coordinate_sweep(n, pts, p, rng, radius):
    """Minimize the independent gap price with all other marks fixed."""
    if not len(pts):
        return pts
    pts = pts.copy()
    for a in rng.permutation(6):
        original = pts[:, a].copy()
        others = np.delete(pts, a, axis=1)
        best = np.full(len(pts), np.inf)
        for delta in range(-radius, radius + 1):
            moved = original + delta
            spans = np.maximum(others.max(axis=1), moved) - np.minimum(
                others.min(axis=1), moved
            )
            valid = spans < n
            idx = np.flatnonzero(valid)
            vals = p[np.abs(others[idx] - moved[idx, None])].sum(axis=1)
            changed = vals < best[idx]
            sel = idx[changed]
            best[sel] = vals[changed]
            pts[sel, a] = moved[sel]
    return canonical(n, pts)


def stratified(n, pts, w, p, l, rng, batch):
    base = pts[w > 1e-9 * w.max()]
    pools = []
    for generator in (
        axis(n, base, p, l, 3),
        bundles(n, base, p, l),
        random_moves(n, base, p, l, rng, 45),
    ):
        for cand in generator:
            cv = cost(n, cand, p, l)
            good = cv < 1 - 1e-9
            pools.append(cand[good])
    for radius in [8, 24, 64]:
        start = pts[
            rng.choice(len(pts), size=1800, p=np.maximum(w, 0) / np.maximum(w, 0).sum())
        ]
        start += rng.integers(-radius, radius + 1, size=start.shape, dtype=np.int32)
        start = canonical(n, start)
        for i in range(2):
            start = coordinate_sweep(n, start, p, rng, radius)
            cv = cost(n, start, p, l)
            pools.append(start[cv < 1 - 1e-9])
    pool = np.unique(np.vstack(pools), axis=0)
    old = {tuple(row) for row in pts}
    pool = pool[[tuple(row) not in old for row in pool]]
    costs = cost(n, pool, p, l)
    full = pool[:, -1] == n
    out = []
    for mask, fraction in [(full, 0.25), (~full, 0.75)]:
        ids = np.flatnonzero(mask)
        ids = ids[np.argsort(costs[ids], kind="stable")]
        nmax = int(batch * fraction)
        taken = 0
        cells = set()
        for i in ids:
            key = tuple(pool[i] // 3)
            if key in cells:
                continue
            cells.add(key)
            out.append(i)
            taken += 1
            if taken == nmax:
                break
        tell(
            "pool",
            len(ids),
            "best",
            costs[ids[0]] if len(ids) else None,
            "taken",
            taken,
        )
    return pool[out]


def run():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source")
    parser.add_argument("name")
    parser.add_argument("--iters", type=int, default=40)
    parser.add_argument("--batch", type=int, default=750)
    parser.add_argument("--retain", type=int, default=2300)
    parser.add_argument("--seed", type=int, default=634)
    args = parser.parse_args()
    rng = np.random.default_rng(args.seed)
    n, pts, _ = load(args.source)
    for i in range(args.iters):
        tell("stage", i)
        w, p, l = cone(n, pts)
        save(args.name + ".json", n, pts, w)
        cols = stratified(n, pts, w, p, l, rng, args.batch)
        if not len(cols):
            break
        if len(pts) > args.retain:
            pts = pts[np.argsort(-w)[: args.retain]]
        pts = np.unique(np.vstack([pts, cols]), axis=0)


if __name__ == "__main__":
    run()
