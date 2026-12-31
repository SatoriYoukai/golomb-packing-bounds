"""Price paired mark exchanges; full-span endpoint-link loads cancel in each move."""

import argparse
from search import np, cone, load, save, tell
from refine import canonical


def circuit_pool(n, pts, w, p, rng, full, budget, samples):
    use = (pts[:, -1] == n) if full else (pts[:, -1] < n)
    use &= w > 1e-10 * w.max()
    base = pts[use]
    ww = np.maximum(w[use], 0.0)
    if len(base) < 2:
        return np.empty((0, 6), np.int32)
    prob = np.sqrt(ww)
    prob = 0.4 / len(ww) + 0.6 * prob / prob.sum()
    left = rng.choice(len(base), samples, p=prob)
    right = rng.choice(len(base), samples, p=prob)
    a = rng.integers(1, 5 if full else 6, samples)
    b = rng.integers(1, 5 if full else 6, samples)
    x = base[left]
    i = np.arange(samples)
    xa = x[i, a]
    # Half the trials exchange nearby mark values across distant whole patterns.
    slots = 4 if full else 5
    positions = base[:, 1 : slots + 1].ravel()
    order = np.argsort(positions)
    values = positions[order]
    near = samples // 2
    radius = rng.choice([2, 8, 32, 128], near)
    low = np.searchsorted(values, xa[:near] - radius)
    high = np.searchsorted(values, xa[:near] + radius, side="right")
    choice = order[rng.integers(low, high)]
    right[:near] = choice // slots
    b[:near] = 1 + choice % slots
    y = base[right]
    yb = y[i, b]
    dx = p[np.abs(x - yb[:, None])] - p[np.abs(x - xa[:, None])]
    dy = p[np.abs(y - xa[:, None])] - p[np.abs(y - yb[:, None])]
    dx[i, a] = 0.0
    dy[i, b] = 0.0
    gain = -dx.sum(1) - dy.sum(1)
    gain[left == right] = 0.0
    feasible = np.flatnonzero(gain > 2e-10)
    if not len(feasible):
        return np.empty((0, 6), np.int32)
    rank = feasible[
        np.argsort(
            -(
                gain[feasible]
                * np.sqrt(np.minimum(ww[left[feasible]], ww[right[feasible]]))
            )
        )
    ]
    take = []
    seen = set()
    old = {tuple(row) for row in base}
    for h in rank:
        u = x[h].copy()
        v = y[h].copy()
        u[a[h]] = yb[h]
        v[b[h]] = xa[h]
        pair = canonical(n, np.vstack([u, v]))
        for row in pair:
            key = tuple(row)
            if key in seen or key in old:
                continue
            seen.add(key)
            take.append(row)
        if len(take) >= budget:
            break
    tell(
        "exchanges",
        full,
        len(base),
        len(feasible),
        len(take),
        gain[rank[0]] if len(rank) else 0.0,
    )
    return np.array(take, np.int32)[:budget].reshape(-1, 6)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("source")
    ap.add_argument("name")
    ap.add_argument("--iters", type=int, default=12)
    ap.add_argument("--retain", type=int, default=6850)
    ap.add_argument("--batch", type=int, default=1260)
    ap.add_argument("--samples", type=int, default=360000)
    args = ap.parse_args()
    n, pts, _ = load(args.source)
    rng = np.random.default_rng(941)
    for i in range(args.iters):
        tell("exchange stage", i)
        w, p, l = cone(n, pts)
        save(args.name + ".json", n, pts, w)
        a = circuit_pool(n, pts, w, p, rng, True, args.batch // 3, args.samples)
        b = circuit_pool(n, pts, w, p, rng, False, args.batch - len(a), args.samples)
        if not len(a) and not len(b):
            break
        pts = np.unique(np.vstack([pts[np.argsort(-w)[: args.retain]], a, b]), axis=0)


if __name__ == "__main__":
    main()
