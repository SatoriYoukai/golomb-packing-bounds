# Independent price-grid checker

This program recomputes the global minimum of the total pair price of an ordered ruler on an integer grid. It accepts repeated marks. A positive minimum gives an upper bound for the asymptotic fraction of distances covered by a packing of rulers with mutually disjoint distances. It takes the price vector as input and generates its own feasible starting tuple.

## Build and run

Requirements are a C++17 compiler and Python 3.8 or later. From this directory, using GCC on Linux or Clang on macOS:

```sh
c++ -std=c++17 -O3 minimum_independent.cpp -o minimum_independent
python3 test_small.py ./minimum_independent
python3 check_prices.py ./minimum_independent /path/to/upper.json
```

From a Visual Studio x64 Native Tools command prompt on Windows:

```bat
cl /nologo /std:c++17 /O2 /EHsc minimum_independent.cpp /Fe:minimum_independent.exe
py -3 test_small.py .\minimum_independent.exe
py -3 check_prices.py .\minimum_independent.exe C:\path\to\upper.json
```

The JSON object contains exactly three keys: `marks`, `grid`, and `prices`. For grid width n there must be n+1 nonnegative integer prices; the entry at index zero is the charge for two coincident marks. The driver prints one JSON record per file with its SHA-256, least total price, attaining marks, number of visited boxes, and, if the minimum is positive, the reduced rational coverage bound and its upward-rounded value in parts per billion. A zero minimum yields no ratio. Example input:

```json
{"marks": 6, "grid": 3, "prices": [1, 1, 1, 1]}
```

Each of the fifteen pairs costs one. The minimum and the final coverage bound must be 15 and 1, respectively. The driver recomputes the witness price, checks the tree-count range, and uses arbitrary-precision rational arithmetic. Global minimality follows from running the native source above. A reported witness on its own gives only an upper bound on the minimum.

## Search and proof

Let E(x) be the sum of w[x_j-x_i] over i<j. The root contains all ordered tuples 0=x_0<=...<=x_(t-1)<=n. Split a widest coordinate of an integer box at its midpoint. In the left child, propagate its new upper bound to earlier coordinates. In the right child, propagate its new lower bound to later coordinates. Each feasible parent tuple is in exactly one child; both children contain a feasible tuple because their lower and upper endpoint vectors are nondecreasing. Both orientations of every ruler are included.

If coordinates i and j lie in [lo_i, hi_i] and [lo_j, hi_j], their difference lies in [a,b]=[max(0,lo_j-hi_i),hi_j-lo_i]. Select an integer slope s (the truncated secant, or zero on a singleton) and put c=min_{a<=d<=b}(w[d]-s*d). Then w[x_j-x_i]>=c+s*(x_j-x_i). After summing over all pairs, minimize this affine expression over the box by choosing an endpoint of each coordinate according to its coefficient. Dropping the order restrictions at this step gives a valid lower bound. The search prunes a box when that bound is at least the price of an attained tuple. Any unpruned singleton has its exact price evaluated.

For each fixed a, extending b incrementally yields the lower convex hull of (d,w[d]) on [a,b]. A point on or above the chord of two neighboring points cannot lower w[d]-s*d below both neighboring values. After removing such middle points, successive edge slopes increase. The first hull edge whose slope is at least s (or the last hull vertex when no such edge exists) locates a minimizer, by binary search. All slope comparisons are integer products. This verifier and the primary verifier both use affine lower bounds. They use different partitions, different line calculations, and different relaxations of the order constraints.

The program accepts 2<=t<=7, 1<=n<=4096, and 128(n+1)W<=2^63-1, where W=max(w). All hull product magnitudes are at most nW. Each line intercept has magnitude at most (n+1)W. The sum of absolute mark coefficients is at most 42W for at most 21 pairs, so 21(n+1)W+42nW bounds the magnitude of every objective partial sum. Every binary split yields two nonempty children; with at most binom(n+t-1,t-1) singleton leaves, its unsigned 64-bit counter fits even at n=4096,t=7. Line storage uses (n+1)(n+2)/2 entries, each containing two signed 64-bit integers (about 50 MiB at n=2560).

For positive minimum B, put C=t(t-1)/2; the certificate gives C*(2*sum(w)-w[0]-w[n])/(2*n*B). Indeed, with the same uniform r in [0,1) for each mark, rounding a real mark x in [0,1] to floor(nx+r) gives each pair the linearly interpolated expected price. Thus the piecewise-linear price w/B charges any ruler at least one. On a packing with distinct integer distances in [1,U], its total charge is at most the sum of that price on the U uniformly spaced distances. The Riemann limit gives the trapezoidal integral and the displayed bound. See [the public baseline](https://github.com/beatarxiv/beatarxiv/pull/189).

## Tests

`test_small.py` constructs 144 exact reference minima by Python enumeration on small grids, from two through seven marks. Cases include zero prices, prices at the 64-bit guard, randomized prices, ties, and monotone price arrays. No third-party libraries or network access are required.
