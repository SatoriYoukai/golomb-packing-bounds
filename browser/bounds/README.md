# Recompute the expanded intervals in a browser

[Open the checker](https://satoriyoukai.github.io/golomb-packing-bounds/bounds.html) · [中文](https://satoriyoukai.github.io/golomb-packing-bounds/bounds.html?lang=zh)

For offline use, save the raw [bounds.html](../../docs/bounds.html) file and open it in a recent browser. Click **Check both intervals**. No server, compiler, numerical solver or installation is needed. The file includes all inputs and code. Only following a link to another page requires a connection.

The initial display quotes the [appendix](../../extensions/README.md). **Verified** appears only after both ends of both intervals have been recomputed and checked against the [manifest](../../extensions/manifest.json). Stop terminates the worker and clears its results. A new run starts from the beginning. The page uses a single worker, has no analytics or storage, and requires JavaScript, BigInt, WebAssembly, blob workers, SHA-256 via Web Crypto and gzip via `DecompressionStream`. Browser policies can disable these features for local files.

Save the JSON results after verification for the exact fractions, peak locations, minimizing rows, search counts at each depth and file hashes. Each input also has a separate download button. The downloads preserve the bytes in the repository. If a browser blocks a download after the worker checks its bytes, the same files are linked below.

| Marks | Expanded mixture | Price vector | Lower, upper (outward ppb) | Width at most (ppb) |
| ---: | --- | --- | --- | ---: |
| 6 | [38,796 rows](../../extensions/t6/6912.json) | [4,096 steps](../../extensions/upper/t6-4096.json) | 977569627, 977570200 | 572.381 |
| 7 | [79,605 rows](../../extensions/t7/12288.json) | [4,096 steps](../../extensions/upper/t7-4096.json) | 936782100, 936782630 | 528.929 |

One ppb is $10^{-9}$ in covered fraction. Each plot shows a window of 1,000 ppb with its own origin. The width and its ratio to the lower bound use exact fractions, with upward rounding only at the end. For example the rounded six-mark endpoints differ by 573 ppb, while the actual gap is at most 572.381 ppb.

These bounds concern the limiting density. The [mathematical notes](../../notes/refinement.md) explain the passage from finite certificates to that limit. The browser checks the finite arithmetic. The exact optimum and a concrete threshold for finite lengths do not follow. The larger mixtures exceed the benchmark file and row limits. The [smaller checker](../README.md) handles the submission-sized lower witnesses and accepts other inputs.

## How the checker works

1. [controller.js](controller.js) creates a new worker for each run and ignores messages from terminated jobs. [worker.js](worker.js) checks the WebAssembly and the decompressed certificate bytes against pinned SHA-256 hashes. It accepts just the four files above, with a limit of 8 MiB per decompressed file, and compares every reported manifest field after calculation. A file download verifies that file's bytes separately. [app.js](app.js) handles display and language switching.
2. [lower.js](lower.js) reads the canonical ASCII JSON directly, including weights too large for JavaScript numbers. Write $P=\binom{t}{2}$, $n$ for the span and $W$ for total weight. Accumulate the weighted pair counts $L_k$, doubled at the two boundary knots, and the weight $A_k$ of endpoint-to-interior pairs at gap $k$ on full-span rows. On $[k,k+1]$ the load at $k+u$ is
   $$(1-u)L_k+uL_{k+1}+(A_{k+1}-A_k)u(1-u).$$
   Check all occupied knots and all interior quadratic maxima by integer cross multiplication. The area must equal $PW$. If the peak is $M$, the lower bound is $PW/(nM)$. The six-mark maximum occurs inside a cell, the seven-mark maximum at knot 16.
3. [expanded.cpp](expanded.cpp) is a freestanding C++17 port of [the native price search](../../verify/price_search.hpp) specialized to proving a minimum. It covers all sorted rows starting at zero, including repeated marks. A box can be eliminated by reflection or an affine lower bound on its total price. The [search proof](../../notes/price-search.md) explains the split, the ordered block minima and the signed arithmetic guard $128(n+1)\max_d w_d\le 2^{63}-1$. Both the module and [upper.js](upper.js) enforce this guard. JavaScript checks the returned row's charge and level counts. With minimum $B>0$, the upper bound is $P(2\sum w_d-w_0-w_n)/(2nB)$. The proof that no row is cheaper depends on the full search.
4. The calculations use BigInt and guarded signed 64-bit integers. Counts, indices and coordinates kept as JavaScript numbers stay within the safe integer range. Plot positions and elapsed times have no role in acceptance.

## Audit or rebuild

Run the following from the repository root. The first command needs only Python 3.10 or later and the standard library. The second uses built-in Node.js 20+ modules.

~~~sh
python -I -B browser/bounds/build.py --check-page
node browser/bounds/tests.cjs
~~~

The page check compares the HTML shell, scripts, decompressed files, metadata and module digest with the checkout. The tests execute the embedded worker, check all four results, reconstruct sample loads using a separate polynomial calculation, and compare small price grids against exhaustive enumeration with and without reflection. They also test malformed input, damaged files, invalid metadata, boundary arithmetic and downloads.

To build the module from source, put Zig 0.13.0 on the path or pass `--zig PATH`. The build uses the C++ driver targeting `wasm32-freestanding`. The only import is a progress callback every $2^{20}$ visited boxes.

~~~sh
python -I -B browser/bounds/build.py --check
python -I -B browser/bounds/build.py
~~~

The first command rebuilds in a temporary directory and compares every byte. The second writes `docs/bounds.html`. The checked-in build used CPython 3.10.11 and zlib 1.2.13. Other compressors may produce different bytes for the same data. The source pins fix the four input digests and the WebAssembly digest. Review changes before updating those pins. A digest inside an HTML file cannot authenticate the entire file. Use a trusted checkout to check the page and rebuild the module.

For independent verification see the [Python load reconstruction](../../extensions/README.md#a-second-way-to-compute-the-loads) and [second C++ price checker](../../independent/README.md). That search partitions rows differently, so its box counts can differ.

## Credits and licenses

See the [project notice](../../NOTICE.md) for the research roles, Alexander Richard Towell's original constructions and Xiao Cui's mixtures. AI agents using OpenAI Codex and Gemini prepared and tested this browser implementation. These checks are internal. External peer review remains open. Code is licensed under [Apache 2.0](../../LICENSE), data and text under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
