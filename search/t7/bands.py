"""Tune nested bands of folded link counts during the assignment search."""
from __future__ import annotations

from optimizer import LEFT, RIGHT, np


class Bands:
    """Use one baseline and one extra band on each side of the folded domain."""

    def __init__(self, n, rows, price, radius):
        if n % 2:
            raise ValueError("this search uses an even span")
        self.n = n
        self.rows = rows
        self.price = price
        self.radius = radius
        self.sites = np.arange(n // 2 + 1)
        self.mass = 0.5 / rows
        weights = np.maximum(price.copy(), 1e-12)
        weights[[0, -1]] *= 0.5
        self.weights = weights
        ratio = weights[1:] / (weights[:-1] + weights[1:])
        self.left = ratio * ratio
        self.right = (1 - ratio) ** 2
        self.cache = {}

    def jump(self, i):
        """Price a smoothed unit jump at an isolated edge."""
        if i in self.cache:
            return self.cache[i]
        h = self.radius
        indices = np.arange(i - h, i + h + 1)
        slack = np.maximum(np.r_[self.left[indices], 0.0], np.r_[0.0, self.right[indices]])
        value = self.mass / (2 * h + 1) * np.dot(self.weights[i - h : i + h + 2], slack)
        self.cache[i] = value
        return value

    def evaluate(self, variables, return_rows=False):
        a, b, c, e = variables
        n, r, mid = self.n, self.rows, self.n // 2
        # Side sites are (a, d] together with (b, c]. Central sites are
        # (e, mid] together with (f, mid), so the midpoint occurs once.
        d = 4 * r + a + b - c
        f = n - 1 - r - e
        if not (self.radius + 1 < a <= b <= c <= d < 0.39 * n < e <= f < mid - self.radius - 1):
            return 1e10
        for x, y in ((a, b), (b, c), (c, d), (e, f)):
            if 0 < y - x < 2 * self.radius + 1:
                return 1e10
        x = self.sites
        side = np.sort(np.concatenate((x[a + 1 : d + 1], x[b + 1 : c + 1])))
        center = np.sort(np.concatenate((x[e + 1 : mid + 1], x[f + 1 : mid])))
        trial = self.points.copy()
        for values, (subset, inverse, flip) in zip((side, center), self.groups, strict=True):
            moved = values[inverse]
            moved[flip] = n - moved[flip]
            trial[:, subset] = moved.reshape(r, -1)
        if return_rows:
            return trial
        energy = self.mass * (self.price[trial[:, RIGHT] - trial[:, LEFT]].sum() - r)
        curvature = self.jump(a) + self.jump(e) + self.jump(f) + self.jump(n - 1 - d)
        if b != c:
            curvature += self.jump(b) + self.jump(n - 1 - c)
        return 21e9 / n * (energy + curvature)

    def optimize(self, points, v):
        self.points = points.copy()
        self.groups = []
        for subset in ([1, 2, 4, 5], [3]):
            x = points[:, subset].ravel()
            order = np.argsort(np.minimum(x, self.n - x), kind="stable")
            self.groups.append((subset, np.argsort(order), x > self.n // 2))
        current = self.evaluate(v)
        if current >= 1e9:
            raise ValueError("invalid band initialization")
        directions = np.array([
            [1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1],
            [1, -1, 0, 0], [1, 0, 1, 0], [0, 1, 1, 0],
        ])
        for step in (32, 16, 8, 4, 2, 1):
            for _ in range(8):
                changed = False
                for direction in directions:
                    for sign in (-1, 1):
                        u = v + sign * step * direction
                        value = self.evaluate(u)
                        if value < current - 1e-6:
                            v, current, changed = u, value, True
                if not changed:
                    break
        return self.evaluate(v, True), v
