// SPDX-License-Identifier: Apache-2.0
// Ordered dyadic boxes for prices on integer ruler distances.
// This is shared by the standalone checker and the optional search tool.
#pragma once
#include <algorithm>
#include <array>
#include <cstdint>
#include <cstring>
#include <limits>
#include <stdexcept>
#include <vector>
namespace price_search {
using namespace std;
inline void guard(int t, int n, const int64_t *p) {
  if ((t != 6 && t != 7) || n < 1 || n > 4096)
    throw invalid_argument("supported sizes are t=6,7 and 1 <= n <= 4096");
  for (int k = 0; k <= n; ++k)
    if (p[k] < 0 || p[k] > numeric_limits<int64_t>::max() / (128LL * (n + 1)))
      throw invalid_argument("price out of nonnegative safe range");
}

using ll = int64_t;
struct Line {
  ll b, s;
};
struct Level {
  int side;
  vector<Line> pair, origin;
};
template <int T> struct Search {
  using Cell = array<int, T>;
  ll best = INT64_MAX, threshold = 0;
  Cell bestargs{};
  const ll *price;
  int n;
  Level levels[22];
  uint64_t nodes[22] = {}, expanded[22] = {};
  int *out = nullptr;
  ll *costs = nullptr;
  int maxout = 0;
  bool reversal = true;
  long long count = 0;
  int size = 0;
  // Anchor d0. Any integer slope works. Scan the entire range to shift
  // the line down to the price vector before using it for pruning.
  Line support(int d0, int rminus, int rplus) const {
    int low = max(0, d0 - rminus), high = min(n, d0 + rplus);
    ll slope = high == low ? 0 : (price[high] - price[low]) / (high - low);
    ll b = price[d0];
    for (int j = low; j <= high; j++)
      b = min(b, price[j] - slope * (j - d0));
    return {b, slope};
  }
  int prepare() {
    int h = 0;
    while ((1 << h) <= n)
      h++;
    for (int j = 0; j <= h; j++) {
      Level &z = levels[j];
      int side = 1 << j;
      z.side = side;
      for (int i = 0; i <= n / side; i++) {
        int d = i * side;
        z.origin.push_back(support(d, 0, side - 1));
        z.pair.push_back(support(d, side - 1, side - 1));
      }
    }
    return h;
  }
  // The sorted coordinates sharing one box have ordered offsets.
  // A linear form on that simplex attains its minimum at a suffix of
  // upper endpoints. Summing these block minima retains order exactly.
  ll lower(const Cell &b, const Level &lev) const {
    ll value = 0;
    ll g[T] = {};
    for (int j = 1; j < T; j++) {
      const Line edge = lev.origin[b[j]];
      value += edge.b;
      g[j] = edge.s;
      for (int i = 1; i < j; i++) {
        const Line pair = lev.pair[b[j] - b[i]];
        value += pair.b;
        g[i] -= pair.s;
        g[j] += pair.s;
      }
    }
    ll sum = 0, least = 0;
    const int radius = lev.side - 1;
    for (int j = T - 1; j >= 1; j--) {
      sum += g[j];
      least = min(least, sum);
      if (j == 1 || b[j - 1] < b[j]) {
        value += least * min(radius, n - b[j] * lev.side);
        sum = least = 0;
      }
    }
    return value;
  }
  void leaf(const Cell &x) {
    ll value = 0;
    for (int j = 1; j < T; j++)
      for (int i = 0; i < j; i++)
        value += price[x[j] - x[i]];
    if (value < best) {
      best = value;
      bestargs = x;
    }
    if (value <= threshold) {
      count++;
      if (size < maxout) {
        costs[size] = value;
        memcpy(out + size * T, x.data(), T * sizeof(int));
        size++;
      }
    }
  }
  void descend(const Cell &b, int layer) {
    nodes[layer]++;
    int side = 1 << layer;
    // For every word there is a reversal with first gap <= last gap.
    if (reversal &&
        (b[1] + b[T - 2]) * side > min(n, (b[T - 1] + 1) * side - 1))
      return;
    if (layer == 0) {
      leaf(b);
      return;
    }
    if (lower(b, levels[layer]) > max(best - 1, threshold))
      return;
    expanded[layer]++;
    Cell child;
    child[0] = 0;
    children<1>(b, child, layer - 1);
  }
  template <int J> void children(const Cell &b, Cell &x, int layer) {
    int start = max(2 * b[J], x[J - 1]);
    int top = min(2 * b[J] + 1, n >> layer);
    for (int i = start; i <= top; i++) {
      x[J] = i;
      if constexpr (J == T - 1)
        descend(x, layer);
      else
        children<J + 1>(b, x, layer);
    }
  }
  ll run(int grid, const ll *p, ll cut, int maxrows, int *patterns, ll *values,
         ll *stats, int *arg, int rev) {
    guard(T, grid, p);
    n = grid;
    price = p;
    threshold = cut;
    maxout = maxrows;
    out = patterns;
    costs = values;
    reversal = rev != 0;
    int h = prepare();
    if (arg[0] == 0 && arg[T - 1] <= n && is_sorted(arg, arg + T)) {
      Cell init;
      copy(arg, arg + T, init.begin());
      ll value = 0;
      for (int j = 1; j < T; j++)
        for (int i = 0; i < j; i++)
          value += price[init[j] - init[i]];
      best = value;
      bestargs = init;
    }
    descend(Cell{}, h);
    fill(stats, stats + 48, 0LL);
    stats[0] = count;
    stats[1] = size;
    stats[2] = h;
    for (int i = 0; i <= h; i++) {
      stats[4 + i] = nodes[i];
      stats[26 + i] = expanded[i];
    }
    copy(bestargs.begin(), bestargs.end(), arg);
    return best;
  }
};
} // namespace price_search
