// SPDX-License-Identifier: Apache-2.0
#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <cstdlib>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <vector>

// Input: t n followed by n+1 integer prices. All arithmetic affecting the
// answer is signed 64-bit, with a conservative input-dependent guard below.
using Integer = std::int64_t;
using Marks = std::array<int, 7>;
struct Line {
  Integer slope, intercept;
};
struct Audit {
  int t, n;
  std::vector<Integer> w;
  std::vector<Line> table;
  std::vector<std::size_t> rowStart;
  Integer best = std::numeric_limits<Integer>::max();
  Marks witness{};
  std::uint64_t nodes = 0;
  Line &entry(int l, int r) { return table[rowStart[l] + (r - l)]; }
  void prepare() {
    // Lower hull on [l,r], updated as r increases. Min of w[d]-s*d
    // over [l,r] occurs on the lower hull. Truncated secant slope is
    // an efficiency choice; any integer slope would give a valid line.
    for (int l = 0; l <= n; ++l) {
      std::vector<int> hull;
      for (int r = l; r <= n; ++r) {
        while (hull.size() >= 2) {
          int a = hull[hull.size() - 2], b = hull.back();
          if ((w[b] - w[a]) * (r - b) < (w[r] - w[b]) * (b - a))
            break;
          hull.pop_back();
        }
        hull.push_back(r);
        Integer s = r == l ? 0 : (w[r] - w[l]) / (r - l);
        int a = 0, b = static_cast<int>(hull.size()) - 1;
        while (a < b) {
          int k = (a + b) / 2, u = hull[k], v = hull[k + 1];
          if (w[v] - w[u] < s * (v - u))
            a = k + 1;
          else
            b = k;
        }
        int u = hull[a];
        entry(l, r) = {s, w[u] - s * u};
      }
    }
  }
  Integer value(const Marks &x) const {
    Integer sum = 0;
    for (int j = 1; j < t; ++j)
      for (int i = 0; i < j; ++i)
        sum += w[x[j] - x[i]];
    return sum;
  }
  void track(const Marks &x) {
    Integer s = value(x);
    if (s < best) {
      best = s;
      witness = x;
    }
  }
  // Start from a feasible equally spaced tuple; exactness only requires
  // that the incumbent be attained.
  void seed() {
    Marks spaced{};
    for (int i = 0; i < t; ++i)
      spaced[i] = i * n / (t - 1);
    track(spaced);
  }
  // Add one affine minorant for each pair, then minimize the combined
  // linear function coordinatewise on this box (dropping order).
  Integer lower(const Marks &lo, const Marks &hi) {
    std::array<Integer, 7> coeff{};
    Integer base = 0;
    for (int j = 1; j < t; ++j)
      for (int i = 0; i < j; ++i) {
        int a = std::max(0, lo[j] - hi[i]), b = hi[j] - lo[i];
        Line z = entry(a, b);
        base += z.intercept;
        coeff[j] += z.slope;
        coeff[i] -= z.slope;
      }
    for (int i = 1; i < t; ++i)
      base += coeff[i] * (coeff[i] >= 0 ? lo[i] : hi[i]);
    return base;
  }
  void visit(Marks lo, Marks hi) {
    // The children partition the ordered tuples; endpoint propagation
    // only removes points excluded by their specified ordering.
    ++nodes;
    if (lower(lo, hi) >= best)
      return;
    int k = 0;
    for (int i = 1; i < t; ++i)
      if (hi[i] - lo[i] > hi[k] - lo[k])
        k = i;
    if (hi[k] == lo[k]) {
      track(lo);
      return;
    }
    int mid = (lo[k] + hi[k]) / 2;
    Marks leftHi = hi, rightLo = lo;
    for (int j = 0; j <= k; ++j)
      leftHi[j] = std::min(leftHi[j], mid);
    for (int j = k; j < t; ++j)
      rightLo[j] = std::max(rightLo[j], mid + 1);
    visit(lo, leftHi);
    visit(rightLo, hi);
  }
  void run() {
    if (!(std::cin >> t >> n) || t < 2 || t > 7 || n < 1 || n > 4096)
      throw std::runtime_error("marks or n outside supported range");
    w.resize(n + 1);
    for (Integer &v : w)
      if (!(std::cin >> v) || v < 0 ||
          v > std::numeric_limits<Integer>::max() / (128LL * (n + 1)))
        throw std::runtime_error("invalid price or insufficient integer range");
    std::string trailing;
    if (std::cin >> trailing)
      throw std::runtime_error("unexpected trailing input");
    // Row l stores [l,l], [l,l+1], ..., [l,n].
    rowStart.assign(n + 2, 0);
    for (int l = 0; l <= n; ++l)
      rowStart[l + 1] = rowStart[l] + (n - l + 1);
    table.resize(rowStart.back());
    prepare();
    seed();
    Marks lo{}, hi{};
    hi.fill(n);
    hi[0] = 0;
    visit(lo, hi);

    std::cout << "minimum " << best << "\nwitness";
    for (int j = 0; j < t; ++j)
      std::cout << ' ' << witness[j];
    std::cout << "\nboxes " << nodes << '\n';
  }
};
int main() {
  try {
    Audit a;
    a.run();
  } catch (const std::exception &e) {
    std::cerr << e.what() << '\n';
    return 2;
  }
}
