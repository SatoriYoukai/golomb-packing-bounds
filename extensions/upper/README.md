# Additional certified prices

All files here use the same schema, integer limits and proof as the [main price certificates](../../notes/price-search.md). Each search starts at the 2048-grid checkpoint for the corresponding mark count. The six-mark checkpoint lies on the main search path. The seven-mark checkpoint is an alternate continuation from grid 1536.

## Search replay

Use the [numerical search environment](../../search/upper/README.md) and compile the shared library used by the price generator as described there. Standalone certificate verification only needs one of the two executable checkers. From the repository root, choose a fresh working directory and run

~~~sh
python -B search/upper/reproduce.py 6 --work expanded-prices --through 2048
python -B search/upper/reproduce.py 7 --work expanded-prices --through 1536
python -B search/upper/generate.py 7 2048 expanded-prices/t7-2048.json --src expanded-prices/t7-1536.json --trust 3 --cycles 36 --dual ipm
~~~

The reference checkpoint hashes are

~~~text
233f765d1fe8ade7901eb3420524e22bf40e5229fd2c56928d5ebc0d20f9f829  t6-2048.json
c8ee244dba128e4d05322d28bcfdab828cb6743fb1171987bdbd011b4315f9f2  t7-2048.json
~~~

Starting separately from those two files, run

~~~sh
python -B search/upper/generate.py 6 3072 expanded-prices/t6-3072.json --src expanded-prices/t6-2048.json --trust 2 --cycles 30 --dual ipm
python -B search/upper/generate.py 7 3072 expanded-prices/t7-3072.json --src expanded-prices/t7-2048.json --trust 1.7 --cycles 25 --dual ipm --pool 8 --cap 1800000
python -B search/upper/generate.py 6 4096 expanded-prices/t6-4096.json --src expanded-prices/t6-2048.json --trust 1.3 --cycles 11 --dual ipm --pool 10 --cap 1800000
python -B search/upper/generate.py 7 4096 expanded-prices/t7-4096.json --src expanded-prices/t7-2048.json --trust 1.2 --cycles 12 --dual ipm --pool 10 --cap 1800000
~~~

The two seven-mark runs and the 4096-grid six-mark run use blocks of low-cost rows to cover distances that occur less often among the cheapest rows. The branch-and-bound proof covers all nondecreasing rows, including repeated marks. A lower bound for a box can rule out all the rows in it at once. The LP's working set only affects which integer vector is proposed. Different floating-point builds can change that proposal.

## Reference computations

The last column is wall time to the indicated price file, starting at the specified checkpoint on a shared Google Colab CPU. Each solve used one thread. The times exclude previous stages and verification. A price vector can be saved before the solver finishes the next LP.

| Marks | Price grid | Proved minimum | Upper bound (ppb, nearest 0.00001) | Seconds |
| ---: | ---: | ---: | ---: | ---: |
| 6 | 3072 | 9999999999997 | 977570215.40954 | 2419.7 |
| 7 | 3072 | 9999999999996 | 936782655.76604 | 2137.8 |
| 6 | 4096 | 9999999999996 | 977570199.80208 | 4216.4 |
| 7 | 4096 | 9999999999995 | 936782629.55656 | 5589.3 |

The exact rational upper bounds are in the [manifest](../manifest.json). To verify them with the main checker alone and then with the independent checker, compile the [two programs](../../benchmarks/README.md#replay) and run

~~~sh
python -I -B check.py extensions/upper/*.json --json
python -I -B independent/check_prices.py independent/minimum_independent extensions/upper/*.json
~~~

The shell commands use Bash wildcard expansion.

## Verification on the 4096 grid

The original searches allowed 20 rounds for six marks and 25 for seven. They stopped after 11 and 12 rounds respectively. The replay commands use these observed counts. An exact global minimum certifies each price vector regardless of why a numerical search stopped.

These times are separate from the search times above. They include Python startup, file parsing and one single-threaded C++ search per file on a shared Google Colab CPU. The primary checker splits all coordinates at once. The independent checker splits just one interval at a time. Their box counts measure different operations.

| Marks | Check | Boxes | Seconds |
| ---: | --- | ---: | ---: |
| 6 | Primary | 98,024,291 | 2.22 |
| 6 | Primary, both orientations | 203,344,740 | 4.38 |
| 6 | Independent | 84,380,689 | 4.23 |
| 7 | Primary | 262,950,927 | 7.50 |
| 7 | Primary, both orientations | 582,049,980 | 16.20 |
| 7 | Independent | 184,600,557 | 10.77 |

For the [arithmetic guard](../../notes/price-search.md#termination-and-arithmetic), the values of 128 times the number of prices times the largest price are 880533459777233408 and 680560524048901248. Both are below the signed 64-bit limit. The seven-mark grid contains 6592537698782475265 ordered rows including repetitions. The primary checker counts boxes at each level separately. The [independent checker](../../independent/README.md#search-and-proof) can visit at most twice that many boxes minus one across all levels, within its unsigned 64-bit counter.

Both checkers agreed on each minimum. Turning off the primary checker's reversal test gave the same minima. To repeat the two-orientation check in Bash, run

~~~sh
python -I -B check.py extensions/upper/t?-4096.json --no-reversal --json
~~~
