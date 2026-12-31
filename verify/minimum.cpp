// SPDX-License-Identifier: Apache-2.0
// Read t, n, then n+1 integer prices. Emit the true minimum, a minimizer,
// and the number of boxes examined at every level, starting at singletons.
#include "price_search.hpp"
#include <iostream>
#include <string>
int main(int argc, char **argv) {
  try {
    bool reversal = true;
    if (argc == 2 && std::string(argv[1]) == "--no-reversal")
      reversal = false;
    else if (argc != 1)
      throw std::invalid_argument("unknown arguments");
    int t, n;
    if (!(std::cin >> t >> n) || (t != 6 && t != 7) || n < 1 || n > 4096)
      throw std::invalid_argument("bad dimensions");
    std::vector<int64_t> p(n + 1);
    for (auto &v : p)
      if (!(std::cin >> v))
        throw std::invalid_argument("missing price");
    std::string extra;
    if (std::cin >> extra)
      throw std::invalid_argument("trailing input");
    int arg[7] = {};
    int64_t stats[48] = {};
    auto run = [&](auto search) {
      return search.run(n, p.data(), -1, 0, nullptr, nullptr, stats, arg,
                        reversal);
    };
    auto value = t == 6 ? run(price_search::Search<6>())
                        : run(price_search::Search<7>());
    std::cout << value << '\n';
    for (int i = 0; i < t; i++)
      std::cout << (i ? " " : "") << arg[i];
    std::cout << '\n';
    for (int i = 0; i <= stats[2]; i++)
      std::cout << (i ? " " : "") << stats[4 + i];
    std::cout << '\n';
  } catch (const std::exception &e) {
    std::cerr << e.what() << '\n';
    return 2;
  }
}
