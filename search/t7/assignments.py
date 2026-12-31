"""Compress the endpoint loads into a small mixture of full-span rows."""
from __future__ import annotations

from optimizer import incidence, np
from patterns import canonical
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter1d
from scipy.optimize import linear_sum_assignment


def populations(n, links, count, sigma):
    """Round the folded link profile to exactly 4 * count side and count central sites."""
    old = len(links) - 1
    d = np.arange(1, n // 2 + 1)
    scaled = np.interp(d * old / n, np.arange(old + 1), links)
    u = gaussian_filter1d(scaled, sigma)
    if n % 2 == 0:
        u[-1] /= 2  # a mark at n/2 was counted twice
    groups = []
    for group, total in ((d < 0.39 * n, 4 * count), (d >= 0.39 * n, count)):
        values = u[group].copy()
        values = values / values.sum() * total
        # Selecting the largest marginal gains minimizes squared rounding error.
        cap = int(np.ceil(values.max())) + 2
        score = values[:, None] - np.arange(cap)[None, :]
        idx = np.argsort(-score.ravel())[:total] // cap
        groups.append(np.sort(d[group][idx]))
    return groups


def initial(n, points, w, p, count, seed, sigma):
    """Sample full-span parents and remap the two groups by their folded ranks."""
    old = len(p) - 1
    use = (
        (points[:, -1] == old)
        & (w > 1e-8)
        & (points[:, 3] > 0.4 * old)
        & (points[:, 3] < 0.6 * old)
    )
    rows = points[use]
    weights = w[use]
    weights = weights / weights.sum() * 0.5
    _, b = incidence(old, rows)
    side, center = populations(n, b @ weights, count, sigma)
    rng = np.random.default_rng(seed)
    order = np.lexsort((rows[:, 3], rows[:, 2], rows[:, 1]))
    cdf = np.cumsum(weights[order] * 2)
    pick = np.searchsorted(cdf, (np.arange(count) + rng.random()) / count)
    parent = rows[order[pick]]
    result = parent.copy()
    result[:, 6] = n
    for columns, target in (([1, 2, 4, 5], side), ([3], center)):
        pos = parent[:, columns].ravel()
        rank = np.argsort(np.minimum(pos, old - pos), kind="stable")
        mapped = np.empty_like(pos)
        mapped[rank] = target
        mapped[pos > old // 2] = n - mapped[pos > old // 2]
        result[:, columns] = mapped.reshape(len(parent), -1)
    result.sort(axis=1)
    return result, rng


def match(n, points, column, price):
    """Reassign one folded site per row with minimum total pair price."""
    count = len(points)
    ids = np.arange(count)
    old = points[ids, column]
    sites = np.minimum(old, n - old)
    others = points[np.arange(7)[None, :] != column[:, None]].reshape(count, 6)

    def energy(x):
        values = np.zeros((count, count))
        for k in range(6):
            values += price[abs(others[:, k, None] - x[None, :])]
        return values

    direct, reflected = energy(sites), energy(n - sites)
    _, chosen = linear_sum_assignment(np.minimum(direct, reflected))
    points[ids, column] = np.where(
        direct[ids, chosen] <= reflected[ids, chosen], sites[chosen], n - sites[chosen]
    )


def split(n, rows, w, p, radius):
    """Replace an isolated step by a short linear ramp, preserving total mass."""
    mid = n // 2
    folded = np.minimum(rows[:, 1:6], n - rows[:, 1:6])
    count = np.bincount(folded.ravel(), minlength=mid + 1)
    if n % 2 == 0:
        count[-1] *= 2
    edges = np.flatnonzero(np.diff(count))
    jobs, used = [], set()
    for i, at in enumerate(edges):
        jump = count[at + 1] - count[at]
        width = min(radius, at - 1, mid - at - 1)
        if i:
            width = min(width, (at - edges[i - 1] - 1) // 2)
        if i + 1 < len(edges):
            width = min(width, (edges[i + 1] - at - 1) // 2)
        for j in range(1, width + 1):
            left, right = at + 1 - j, at + j
            src, dst = (right, left) if jump > 0 else (left, right)
            rr, cc = np.where(folded == src)
            options = []
            for a, b in zip(rr, cc, strict=True):
                alt = rows[a].copy()
                alt[b + 1] = dst if alt[b + 1] <= mid else n - dst
                delta = p[abs(alt[b + 1] - alt)].sum() - p[abs(rows[a, b + 1] - rows[a])].sum()
                options.append((a in used, delta, int(a), alt))
            options.sort(key=lambda item: item[:3])
            probability = (width + 1 - j) / (2 * width + 1)
            taken = 0
            for _, _, a, alt in options:
                jobs.append((a, alt, probability))
                taken += 1
                used.add(a)
                if taken == abs(jump):
                    break
    groups = {}
    for row, alt, t in jobs:
        groups.setdefault(row, []).append((alt, t))
    data, masses = rows.tolist(), w.tolist()
    for row, changes in groups.items():
        # One shared uniform variate decides all changes in this row. Splitting
        # at its distinct thresholds realizes every requested marginal.
        last = 0.0
        for t in sorted({v for _, v in changes}):
            moved = rows[row].copy()
            for alt, threshold in changes:
                if threshold >= t:
                    different = alt != rows[row]
                    moved[different] = alt[different]
            masses.append(w[row] * (t - last))
            data.append(moved.tolist())
            last = t
        masses[row] *= 1.0 - last
    result = canonical(n, np.asarray(data))
    if len(result) != len(masses) or np.any(result[:, -1] != n):
        raise ValueError("invalid full-span split")
    return result, np.asarray(masses)


def full_rows(n, points, weights, prices, count, seed, sigma, sweeps, radius):
    """Optimize orientations and permutations while retaining prescribed counts."""
    old = len(prices) - 1
    guide = PchipInterpolator(np.arange(old + 1), prices)
    p = np.maximum(guide(np.arange(n + 1) * old / n), 0.0)
    rows, rng = initial(n, points, weights, prices, count, seed, sigma)
    from bands import Bands
    search = Bands(n, count, p, radius)
    e = (n - 1 - count) // 2 - max(2 * radius, round(0.003 * n))
    v = np.array([round(0.0387 * n), round(0.0678 * n), round(0.1076 * n), e], dtype=int)
    rows, v = search.optimize(rows, v)
    for _ in range(sweeps):
        order = np.array([1, 2, 4, 5])[np.argsort(rng.random((count, 4)), axis=1)]
        for site in rng.permutation(5):
            column = order[:, site] if site < 4 else np.full(count, 3)
            match(n, rows, column, p)
        rows.sort(axis=1)
        rows, v = search.optimize(rows, v)
    return split(n, rows, np.full(count, 0.5 / count), p, radius)
