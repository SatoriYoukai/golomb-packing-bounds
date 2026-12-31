// SPDX-License-Identifier: Apache-2.0
// Concise freestanding C++17 WebAssembly port of verify/price_search.hpp.
// Compile: zig c++ -target wasm32-freestanding -O3 -std=c++17 -nostdlib
//   -nostdinc++ -fno-builtin -fno-exceptions -fno-rtti
//   -Wl,--no-entry -Wl,--export-memory -Wl,--strip-all expanded.cpp -o expanded.wasm

namespace {

using i32 = int;
using u32 = unsigned int;
using i64 = signed long long;
using u64 = unsigned long long;
using usize = __SIZE_TYPE__;
using uptr = __UINTPTR_TYPE__;

static_assert(sizeof(i32) == 4 && sizeof(i64) == 8 && alignof(i64) == 8);

constexpr int MAX_GRID = 4096;
constexpr int MAX_MARKS = 7;
constexpr int MAX_LAYER = 13;           // 2^13 = 8192 > 4096
constexpr int POOL_CAP = 8205;          // sum_{j=0..13} ((4096 >> j) + 1)
constexpr u32 PROGRESS_STEP = 1u << 20; // 1,048,576 boxes per tick
constexpr i64 I64_MAX = 9223372036854775807LL;
constexpr u64 I32_MAX_U64 = 2147483647ULL;

struct Line {
  i64 b, s;
};
struct Level {
  int side;
  Line *origin, *pair;
};

// Static .bss buffers avoid dynamic allocation and keep tables off the stack.
alignas(8) i64 g_prices[MAX_GRID + 1];
alignas(8) Line g_origin_pool[POOL_CAP];
alignas(8) Line g_pair_pool[POOL_CAP];
Level g_levels[MAX_LAYER + 1];
i64 g_nodes[MAX_LAYER + 1];
int g_arg[MAX_MARKS];
int g_last_marks = 0;

inline int min_i32(int a, int b) { return a < b ? a : b; }
inline int max_i32(int a, int b) { return a > b ? a : b; }

// Anchor d0; scan [low, high] to shift the support line below the price vector.
Line support(int n, int d0, int rminus, int rplus) {
  const int low = d0 > rminus ? d0 - rminus : 0;
  const int high = (d0 + rplus) < n ? (d0 + rplus) : n;
  const i64 slope =
      high == low ? 0 : (g_prices[high] - g_prices[low]) / (high - low);
  i64 b = g_prices[d0];
  for (int j = low; j <= high; ++j) {
    const i64 cand = g_prices[j] - slope * (j - d0);
    if (cand < b) b = cand;
  }
  return Line{b, slope};
}

int prepare(int n) {
  int h = 0;
  while ((1 << h) <= n) ++h;
  int offset = 0;
  for (int j = 0; j <= h; ++j) {
    const int side = 1 << j;
    const int count = (n >> j) + 1;
    g_levels[j] = Level{side, g_origin_pool + offset, g_pair_pool + offset};
    for (int i = 0; i < count; ++i) {
      const int d = i * side;
      g_levels[j].origin[i] = support(n, d, 0, side - 1);
      g_levels[j].pair[i] = support(n, d, side - 1, side - 1);
    }
    offset += count;
  }
  return h;
}

} // namespace

// Sole Wasm import: reports complete multiples of 2^20 visited boxes.
extern "C" __attribute__((import_module("env"), import_name("progress")))
void env_progress(int million);

// Hidden weak fallbacks prevent unresolved memory imports.
extern "C" __attribute__((weak, visibility("hidden"))) void *
memset(void *dst, int val, usize n) {
  auto *out = static_cast<volatile unsigned char *>(dst);
  const auto byte = static_cast<unsigned char>(val);
  for (usize i = 0; i < n; ++i) out[i] = byte;
  return dst;
}

extern "C" __attribute__((weak, visibility("hidden"))) void *
memcpy(void *dst, const void *src, usize n) {
  auto *out = static_cast<volatile unsigned char *>(dst);
  const auto *in = static_cast<const unsigned char *>(src);
  for (usize i = 0; i < n; ++i) out[i] = in[i];
  return dst;
}

extern "C" __attribute__((weak, visibility("hidden"))) void *
memmove(void *dst, const void *src, usize n) {
  auto *out = static_cast<volatile unsigned char *>(dst);
  const auto *in = static_cast<const unsigned char *>(src);
  if (reinterpret_cast<uptr>(dst) < reinterpret_cast<uptr>(src)) {
    for (usize i = 0; i < n; ++i) out[i] = in[i];
  } else if (reinterpret_cast<uptr>(dst) > reinterpret_cast<uptr>(src)) {
    for (usize i = n; i > 0; --i) out[i - 1] = in[i - 1];
  }
  return dst;
}

namespace {

template <int T> struct Search {
  static_assert(T == 6 || T == 7);
  struct Cell {
    int v[T];
  };

  int n = 0;
  bool reversal = true;
  u32 prog_rem = PROGRESS_STEP;
  i64 best = I64_MAX;
  u64 prog_millions = 0;
  Cell bestargs;

  inline void tick_progress() {
    if (--prog_rem == 0u) {
      prog_rem = PROGRESS_STEP;
      ++prog_millions;
      if (prog_millions <= I32_MAX_U64)
        env_progress(static_cast<int>(prog_millions));
    }
  }

  // Exact dyadic box lower bound using ordered simplex block minima.
  i64 lower(const Cell &b, const Level &lev) const {
    i64 value = 0, g[T];
    for (int j = 1; j < T; ++j) {
      const Line edge = lev.origin[b.v[j]];
      value += edge.b;
      g[j] = edge.s;
      for (int i = 1; i < j; ++i) {
        const Line ln = lev.pair[b.v[j] - b.v[i]];
        value += ln.b;
        g[i] -= ln.s;
        g[j] += ln.s;
      }
    }
    i64 sum = 0, least = 0;
    const int radius = lev.side - 1;
    for (int j = T - 1; j >= 1; --j) {
      sum += g[j];
      if (sum < least) least = sum;
      if (j == 1 || b.v[j - 1] < b.v[j]) {
        value += least * min_i32(radius, n - b.v[j] * lev.side);
        sum = least = 0;
      }
    }
    return value;
  }

  void leaf(const Cell &x) {
    i64 value = 0;
    for (int j = 1; j < T; ++j)
      for (int i = 0; i < j; ++i)
        value += g_prices[x.v[j] - x.v[i]];
    if (value < best) {
      best = value;
      for (int i = 0; i < T; ++i) bestargs.v[i] = x.v[i];
    }
  }

  void descend(const Cell &b, int layer) {
    ++g_nodes[layer];
    tick_progress();
    const int side = 1 << layer;
    // For every word there is a reversal with first gap <= last gap.
    if (reversal &&
        (b.v[1] + b.v[T - 2]) * side > min_i32(n, (b.v[T - 1] + 1) * side - 1))
      return;
    if (layer == 0) {
      leaf(b);
      return;
    }
    // Cutoff is -1 and best >= 0, so lower > max(best - 1, -1) iff lower >= best.
    if (lower(b, g_levels[layer]) >= best) return;
    Cell child;
    child.v[0] = 0;
    children<1>(b, child, layer - 1);
  }

  template <int J> void children(const Cell &b, Cell &x, int layer) {
    const int start = max_i32(2 * b.v[J], x.v[J - 1]);
    const int top = min_i32(2 * b.v[J] + 1, n >> layer);
    for (int i = start; i <= top; ++i) {
      x.v[J] = i;
      if constexpr (J == T - 1)
        descend(x, layer);
      else
        children<J + 1>(b, x, layer);
    }
  }

  i64 run(int grid, bool rev) {
    n = grid;
    reversal = rev;
    prog_rem = PROGRESS_STEP;
    prog_millions = 0;
    const int h = prepare(grid);

    // Initialize incumbent to the all-zero row {0, ..., 0}, matching minimum.cpp.
    Cell zero;
    for (int i = 0; i < T; ++i) zero.v[i] = 0;
    best = I64_MAX;
    leaf(zero);
    descend(zero, h);

    // Publish minimizing row only after full search completion.
    for (int i = 0; i < T; ++i) g_arg[i] = bestargs.v[i];
    g_last_marks = T;
    return best;
  }
};

} // namespace

extern "C" __attribute__((export_name("prices"))) int prices() {
  return static_cast<int>(reinterpret_cast<uptr>(g_prices));
}

extern "C" __attribute__((export_name("arg"))) int arg(int index) {
  return (index < 0 || index >= g_last_marks) ? -1 : g_arg[index];
}

extern "C" __attribute__((export_name("nodes"))) long long nodes(int layer) {
  return (layer < 0 || layer > MAX_LAYER) ? -1 : g_nodes[layer];
}

extern "C" __attribute__((export_name("solve")))
signed long long solve(int marks, int grid, int reversal) {
  // Clear prior outputs first so invalid or interrupted runs leave no stale data.
  g_last_marks = 0;
  for (int i = 0; i < MAX_MARKS; ++i) g_arg[i] = 0;
  for (int i = 0; i <= MAX_LAYER; ++i) g_nodes[i] = 0;

  if (marks != 6 && marks != 7) return -1;
  if (grid < 1 || grid > MAX_GRID) return -2;

  // Explicit signed int64 safety guard matching verify/price_search.hpp.
  const i64 max_price = I64_MAX / (128LL * (static_cast<i64>(grid) + 1));
  for (int k = 0; k <= grid; ++k)
    if (g_prices[k] < 0 || g_prices[k] > max_price) return -3;

  const bool rev = reversal != 0;
  if (marks == 6) {
    Search<6> s;
    return s.run(grid, rev);
  }
  Search<7> s;
  return s.run(grid, rev);
}
