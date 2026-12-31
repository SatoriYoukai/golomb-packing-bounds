"""Dual-guided column selection and low-support grid refinements."""
from __future__ import annotations

from optimizer import cost, np, peak


def canonical(n, points):
    """Translate, discard invalid endpoints, and choose between mirror images."""
    points = np.sort(np.asarray(points, dtype=np.int32), axis=1)
    points -= points[:, :1].copy()
    good = (points[:, -1] < n) | (
        (points[:, -1] == n) & (points[:, 1] > 0) & (points[:, -2] < n)
    )
    points = points[good]
    reverse = points[:, -1:] - points[:, ::-1]
    idx = np.argmax(points != reverse, axis=1)
    j = np.arange(len(points))
    flip = points[j, idx] > reverse[j, idx]
    points[flip] = reverse[flip]
    return points


def neighbors(n, points, rng):
    for j in range(7):
        for k in range(1, 4):
            for sign in (-1, 1):
                altered = points.copy()
                altered[:, j] += k * sign
                yield canonical(n, altered)
    for i in range(1, 63):
        mask = (i >> np.arange(7)) & 1
        if sum(mask) == 1:
            continue
        for sign in (-1, 1):
            yield canonical(n, points + mask * sign)
    for _ in range(40):
        r = rng.choice([1, 1, 2, 3, 5, 10])
        mask = rng.integers(-r, r + 1, size=points.shape, dtype=np.int32)
        mask *= rng.random(points.shape) < 0.5
        yield canonical(n, points + mask)


def price(n, points, weights, p, link, rng, batch, stratified):
    """Choose promising columns. This is a heuristic pricing oracle."""
    active = points[weights >= max(1e-11, weights.max() * 1e-8)]
    pool = []
    for cand in neighbors(n, active, rng):
        good = np.flatnonzero(cost(n, cand, p, link) < 1 - 1e-8)
        if good.size:
            pool.append(cand[good])
    if not pool:
        return np.empty((0, 7), np.int32)
    new = np.unique(np.vstack(pool), axis=0)
    if len(new) <= batch:
        return new
    c = cost(n, new, p, link)
    if stratified:
        # Large dual jumps on rare links need not survive the next solve.
        gain = 1.0 - c
        full = new[:, -1] == n
        min_link = np.min((link + link[::-1])[new[:, 1:-1]], axis=1)
        gain[full] *= np.minimum(1.0, 0.00012 / (1e-6 + np.maximum(0.0, -min_link[full])))
        order = np.argsort(-gain)
        short, long = order[~full[order]], order[full[order]]
        mid = batch // 2
        order = np.r_[short[:mid], long[:mid], short[mid:], long[mid:]]
        width = 5
    else:
        order = np.argsort(c)
        width = 2
    already = {tuple(r) for r in points}
    chosen, extra, seen = [], [], set()
    for j in order:
        if tuple(new[j]) in already:
            continue
        region = tuple(new[j] // width)
        if region in seen:
            extra.append(j)
        else:
            seen.add(region)
            chosen.append(j)
        if len(chosen) >= batch:
            break
    idx = np.array((chosen + extra)[:batch], np.int64)
    return new[idx]


def _binary_offsets(full, rng):
    if full:
        forms = [1] + rng.permutation(np.arange(4, 16))[:5].tolist() + [2]
    else:
        forms = rng.permutation(np.arange(1, 8)).tolist()
    rows = range(16 if full else 8)
    bits = np.array([[(i & f).bit_count() % 2 for f in forms] for i in rows], np.int32)
    if full:
        bits[:, [0, 6]] = np.sort(bits[:, [0, 6]], axis=1)[:, ::-1]
    bits[:, 1:-1] ^= rng.integers(2, size=(1, 5), dtype=np.int32)
    return bits


def _profiles(n, rows, masses):
    """Integer knot and link totals, including multiplicities and both boundary factors."""
    load, links = [0] * (n + 1), [0] * (n + 1)
    for row, mass in zip(rows, masses, strict=True):
        row = list(map(int, row))
        for i in range(7):
            for j in range(i):
                load[row[i] - row[j]] += mass
        if row[-1] == n:
            for a in row[1:6]:
                links[a] += mass
                links[n - a] += mass
    load[0] *= 2
    load[-1] *= 2
    return load, links


def _verify_refinement(n, base, factor, parents, old_mass, children, new_mass):
    """Compare every knot and quadratic coefficient after clearing denominators."""
    old, a = _profiles(n, parents, old_mass)
    new, b = _profiles(n * base, children, new_mass)
    if sum(new_mass) != factor * base * sum(old_mass) or new[-1] != factor * old[-1]:
        raise ValueError("inconsistent mass or endpoint in refined mixture")
    for j in range(n * base):
        i, r = divmod(j, base)
        q = a[i + 1] - a[i]
        target = base * ((base - r) * old[i] + r * old[i + 1]) + r * (base - r) * q
        if base**2 * new[j] != factor * target:
            raise ValueError(f"inconsistent refined load at knot {j}")
        if base**2 * (b[j + 1] - b[j]) != factor * q:
            raise ValueError(f"inconsistent refined curvature on interval {j}")



def refine(n, points, weights, base, seed, target, integer_weights):
    """Preserve the entire load curve of the selected parents under rescaling."""
    offsets = {2: _binary_offsets}[base]
    rng = np.random.default_rng(seed)
    weights = weights / peak(n, points, weights)
    idx = np.argsort(-weights)[:target]
    candidates, masses, integer_lift = [], [], []
    factor = 16 if base == 2 else 27
    for j in idx:
        b = points[j]
        digits = offsets(b[-1] == n, rng)
        lifted = canonical(base * n, b * base + digits)
        if len(lifted) != len(digits):
            raise ValueError("invalid refined row")
        candidates.extend(lifted)
        integer_lift.extend([integer_weights[j] * base * (factor // len(lifted))] * len(lifted))
        masses.extend([base * weights[j] / len(lifted)] * len(lifted))
    _verify_refinement(
        n, base, factor, points[idx], [integer_weights[j] for j in idx],
        candidates, integer_lift,
    )
    cols, ind = np.unique(candidates, axis=0, return_inverse=True)
    lifted_weights = np.bincount(ind.ravel(), weights=masses)
    before = peak(n, points[idx], weights[idx])
    after = peak(base * n, cols, lifted_weights)
    if abs(before - after) > 1e-9:
        raise ValueError("refined peak disagrees with original peak")
    return cols
