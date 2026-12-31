// SPDX-License-Identifier: Apache-2.0
// Interface used only for finding new prices. The checker does not load this.
#include "../../verify/price_search.hpp"

#ifdef _WIN32
#define API extern "C" __declspec(dllexport)
#else
#define API extern "C"
#endif

API int64_t find_min(int t, int grid, const int64_t *prices, int64_t cutoff,
                     int max_rows, int *rows, int64_t *values, int64_t *stats,
                     int *arg, int reverse) {
  try {
    if (max_rows < 0 || max_rows > 10000000 || (t != 6 && t != 7))
      return -1;
    auto run = [&](auto search) {
      return search.run(grid, prices, cutoff, max_rows, rows, values, stats,
                        arg, reverse);
    };
    return t == 6 ? run(price_search::Search<6>())
                  : run(price_search::Search<7>());
  } catch (const std::exception &) {
    return -1;
  }
}
