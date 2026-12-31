from search import cone, cost, load, np, save, tell
import argparse


def canonical(n, pts):
    pts = np.asarray(pts, dtype=np.int32)
    pts = np.sort(pts, axis=1)
    pts -= pts[:, :1].copy()
    keep = (pts[:, -1] < n) | ((pts[:, -1] == n) & (pts[:, 1] > 0) & (pts[:, -2] < n))
    pts = pts[keep]
    rev = pts[:, -1:] - pts[:, ::-1]
    diff = pts != rev
    idx = np.argmax(diff, axis=1)
    j = np.arange(len(pts))
    flip = pts[j, idx] > rev[j, idx]
    pts[flip] = rev[flip]
    return pts


def axis(n, pts, p, l, radius, step=1):
    for a in range(6):
        for k in range(1, radius + 1):
            for sign in [-1, 1]:
                cand = pts.copy()
                cand[:, a] += k * sign * step
                yield canonical(n, cand)


def bundles(n, pts, p, l):
    for i in range(1, 32):
        mask = (i >> np.arange(6)) & 1
        if sum(mask) == 1:
            continue
        for sign in [-1, 1]:
            yield canonical(n, pts + mask * sign)


def random_moves(n, pts, p, l, rng, reps=30):
    for _ in range(reps):
        radius = rng.choice([1, 1, 2, 3, 5, 10])
        mask = rng.integers(-radius, radius + 1, size=pts.shape, dtype=np.int32)
        mask *= rng.random(pts.shape) < 0.5
        yield canonical(n, pts + mask)


def price(n, pts, w, p, l, rng, batch, style=0):
    sel = w >= max(1e-11, w.max() * 1e-8)
    base = pts[sel]
    candidates = []
    generators = [
        axis(n, base, p, l, 3),
        bundles(n, base, p, l),
        random_moves(n, base, p, l, rng, 40),
    ]
    for generator in generators:
        for cand in generator:
            c = cost(n, cand, p, l)
            idx = np.flatnonzero(c < 1 - 1e-8)
            if idx.size:
                candidates.append(cand[idx])
    if not candidates:
        return np.empty((0, 6), np.int32)
    new = np.unique(np.vstack(candidates), axis=0)
    already = {tuple(r) for r in pts}
    c = cost(n, new, p, l)
    rank = np.argsort(c)
    tell("pricing", len(new), np.quantile(c, [0, 0.01, 0.1, 0.5, 0.9, 1]))
    if len(new) <= batch:
        return new
    # Diversify across coarse neighborhoods, without excluding nearby valuable columns.
    taken = []
    used = set()
    extra = []
    for j in rank:
        row = new[j]
        t = tuple(row)
        if t in already:
            continue
        region = tuple(row // 2)
        if region in used:
            extra.append(j)
        else:
            used.add(region)
            taken.append(j)
        if len(taken) >= batch:
            break
    idx = np.array((taken + extra)[:batch], np.int64)
    return new[idx]


def run(src, filename, iters, batch, retain, seed=731):
    rng = np.random.default_rng(seed)
    n, pts, w0 = load(src)
    pts = np.unique(canonical(n, pts), axis=0)
    for i in range(iters):
        tell("iteration", i)
        w, p, l = cone(n, pts)
        if sum(w) * 15 / n < 0.90:
            break
        save(filename + ".json", n, pts, w)
        np.savez(filename + "-last.npz", pts=pts, w=w, p=p, l=l)
        cols = price(n, pts, w, p, l, rng, batch)
        if len(cols) == 0:
            break
        if len(pts) > retain:
            keep = np.argsort(-w)[:retain]
            pts = pts[keep]
        pts = np.unique(np.vstack([pts, cols]), axis=0)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", default="cone-base.json")
    ap.add_argument("--name", default="seriesA")
    ap.add_argument("--iters", type=int, default=12)
    ap.add_argument("--batch", type=int, default=420)
    ap.add_argument("--retain", type=int, default=1800)
    args = ap.parse_args()
    run(args.src, args.name, args.iters, args.batch, args.retain)
