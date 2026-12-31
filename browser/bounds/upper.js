// SPDX-License-Identifier: Apache-2.0
// Browser wrapper for verifying exact expanded Golomb upper-bound price certificates
// via the audited WebAssembly box-search module. No imports, DOM, or JSON.parse.

async function upper(text, wasmBytes, progress) {
  "use strict";

  const MAX_BYTES = 1048576; // 1 MiB ASCII cap (matches check.py)
  const MAX_GRID = 4096;
  const MAX_PRICES = MAX_GRID + 1; // 4097 static int64_t entries in Wasm
  const MAX_LAYER = 13; // ceil(log2(4096 + 1)) = 13
  const INT64_MAX = 9223372036854775807n; // 2^63 - 1
  const PPB_SCALE = 1000000000n; // 10^9

  function fail(message) {
    throw new Error(message);
  }

  function gcd(a, b) {
    let x = a < 0n ? -a : a;
    let y = b < 0n ? -b : b;
    while (y !== 0n) {
      const rem = x % y;
      x = y;
      y = rem;
    }
    return x;
  }

  function comb(n, k) {
    if (k < 0n || k > n) return 0n;
    const m = k < n - k ? k : n - k;
    let r = 1n;
    for (let i = 1n; i <= m; i++) {
      r = (r * (n - m + i)) / i;
    }
    return r;
  }

  // Strict canonical ASCII parser for:
  //   {"marks":<6|7>,"grid":<1..4096>,"prices":[<uint>,...]}[\n]
  // Rejects whitespace, non-ASCII, duplicate/extra/reordered keys, leading zeros,
  // signs, floats, exponents, and prices violating 128*(n+1)*W <= 2^63-1.
  function parseCanonical(src) {
    if (typeof src !== "string") {
      fail("certificate text must be a string");
    }
    const len = src.length;
    if (len === 0 || len > MAX_BYTES) {
      fail("certificate length out of range");
    }

    let pos = 0;

    function expect(lit) {
      if (!src.startsWith(lit, pos)) {
        fail(`malformed canonical ASCII at offset ${pos}`);
      }
      pos += lit.length;
    }

    function readUint(maxDigits) {
      if (pos >= len) {
        fail(`unexpected end of input at offset ${pos}`);
      }
      const first = src.charCodeAt(pos);
      if (first === 48) {
        pos++;
        if (pos < len) {
          const next = src.charCodeAt(pos);
          if (next >= 48 && next <= 57) {
            fail(`leading zero in integer at offset ${pos - 1}`);
          }
        }
        return 0n;
      }
      if (first < 49 || first > 57) {
        fail(`expected unsigned ASCII integer at offset ${pos}`);
      }
      const start = pos;
      pos++;
      while (pos < len) {
        const ch = src.charCodeAt(pos);
        if (ch < 48 || ch > 57) break;
        pos++;
        if (pos - start > maxDigits) {
          fail(`integer exceeds ${maxDigits} digits at offset ${start}`);
        }
      }
      return BigInt(src.slice(start, pos));
    }

    expect('{"marks":');
    const marksBig = readUint(19);
    if (marksBig !== 6n && marksBig !== 7n) {
      fail("marks must be 6 or 7");
    }
    const marks = Number(marksBig);

    expect(',"grid":');
    const gridBig = readUint(19);
    if (gridBig < 1n || gridBig > BigInt(MAX_GRID)) {
      fail("grid must be between 1 and 4096");
    }
    const grid = Number(gridBig);

    expect(',"prices":[');
    const count = grid + 1;
    const maxAllowed = INT64_MAX / (128n * BigInt(count));
    const prices = new Array(count);
    let priceSum = 0n;
    let maxPrice = 0n;

    for (let i = 0; i < count; i++) {
      if (i > 0) {
        if (pos >= len || src.charCodeAt(pos) !== 44) {
          fail(`expected ',' before price ${i} at offset ${pos}`);
        }
        pos++;
      }
      const v = readUint(19);
      if (v > maxAllowed) {
        fail(`price[${i}] exceeds safe int64 bound 128*(n+1)*W <= 2^63-1`);
      }
      prices[i] = v;
      priceSum += v;
      if (v > maxPrice) maxPrice = v;
    }

    expect("]}");
    if (pos < len && src.charCodeAt(pos) === 10) {
      pos++;
    }
    if (pos !== len) {
      fail(`unexpected trailing character at offset ${pos}`);
    }

    if (128n * BigInt(count) * maxPrice > INT64_MAX) {
      fail("price overflow check failed");
    }

    return { marks, grid, prices, priceSum, maxPrice };
  }

  // 1. Validate optional progress callback before any work.
  if (progress !== undefined && progress !== null && typeof progress !== "function") {
    fail("progress must be a function when provided");
  }
  const onProgress = progress == null ? () => {} : progress;

  // 2. Parse and validate certificate strictly before touching WebAssembly.
  const { marks, grid, prices, priceSum, maxPrice } = parseCanonical(text);

  // 3. Validate Wasm input and instantiate with { env: { progress } }.
  if (typeof WebAssembly === "undefined" || typeof WebAssembly.instantiate !== "function") {
    fail("WebAssembly.instantiate is unavailable");
  }
  const wasmTag = Object.prototype.toString.call(wasmBytes);
  const isBytes =
    wasmBytes instanceof ArrayBuffer ||
    wasmTag === "[object ArrayBuffer]" ||
    ArrayBuffer.isView(wasmBytes);
  const isModule =
    (typeof WebAssembly.Module === "function" &&
      wasmBytes instanceof WebAssembly.Module) ||
    wasmTag === "[object WebAssembly.Module]";
  if (!isBytes && !isModule) {
    fail("wasmBytes must be an ArrayBuffer, ArrayBufferView, or WebAssembly.Module");
  }
  if (isBytes && wasmBytes.byteLength === 0) {
    fail("wasmBytes is empty");
  }

  const instantiated = await WebAssembly.instantiate(wasmBytes, {
    env: { progress: onProgress },
  });
  const instance =
    instantiated instanceof WebAssembly.Instance
      ? instantiated
      : instantiated && instantiated.instance;
  if (!instance || !instance.exports) {
    fail("WebAssembly instantiation returned no exports");
  }

  const { memory, prices: getPricesPtr, solve, arg: getArg, nodes: getNodes } =
    instance.exports;
  if (!(memory instanceof WebAssembly.Memory)) {
    fail("Wasm module must export memory");
  }
  if (
    typeof getPricesPtr !== "function" ||
    typeof solve !== "function" ||
    typeof getArg !== "function" ||
    typeof getNodes !== "function"
  ) {
    fail("Wasm module missing required exports: prices, solve, arg, nodes");
  }

  // 4. Write prices into the static aligned 4097-entry int64_t buffer.
  const rawPtr = getPricesPtr();
  if (typeof rawPtr !== "number" || !Number.isInteger(rawPtr)) {
    fail("Wasm prices() did not return an integer pointer");
  }
  const ptr = rawPtr >>> 0;
  const bufferBytes = MAX_PRICES * 8;
  if (ptr % 8 !== 0 || ptr + bufferBytes > memory.buffer.byteLength) {
    fail("Wasm prices() pointer is unaligned or out of memory bounds");
  }

  const priceView = new DataView(memory.buffer, ptr, bufferBytes);
  for (let i = 0; i <= grid; i++) {
    priceView.setBigInt64(i * 8, prices[i], true);
  }
  for (let i = grid + 1; i < MAX_PRICES; i++) {
    priceView.setBigInt64(i * 8, 0n, true);
  }

  // 5. Run exact dyadic box search with reversal pruning enabled.
  const minimum = solve(marks, grid, 1);
  if (typeof minimum !== "bigint") {
    fail("Wasm solve() did not return a BigInt");
  }
  if (minimum < 0n) {
    fail(`Wasm solve() rejected input with code ${minimum}`);
  }
  if (minimum === 0n) {
    fail("zero minimum yields no upper bound");
  }

  // 6. Retrieve and independently verify the minimizing row and its direct charge.
  const attained = new Array(marks);
  for (let i = 0; i < marks; i++) {
    const mark = getArg(i);
    if (typeof mark !== "number" || !Number.isInteger(mark) || mark < 0 || mark > grid) {
      fail(`invalid minimizer mark at index ${i}`);
    }
    if (i === 0 && mark !== 0) {
      fail("minimizer must start at 0");
    }
    if (i > 0 && mark < attained[i - 1]) {
      fail("minimizer marks must be nondecreasing");
    }
    attained[i] = mark;
  }

  let directCharge = 0n;
  for (let i = 0; i < marks; i++) {
    for (let j = i + 1; j < marks; j++) {
      directCharge += prices[attained[j] - attained[i]];
    }
  }
  if (directCharge !== minimum) {
    fail("Wasm minimum does not match direct charge of attained pattern");
  }

  const pairs = BigInt((marks * (marks - 1)) / 2);
  if (minimum > pairs * prices[0]) {
    fail("Wasm minimum exceeds charge of the all-zero pattern");
  }

  // 7. Verify per-layer box counts, root count, branching limits, and sentinels.
  let height = 0;
  while (1 << height <= grid) {
    height++;
  }

  const levels = new Array(height + 1);
  const marksMinusOne = BigInt(marks - 1);
  let boxes = 0n;
  for (let layer = 0; layer <= height; layer++) {
    const count = getNodes(layer);
    if (typeof count !== "bigint" || count < 0n) {
      fail(`invalid box count at layer ${layer}`);
    }
    const maxAtLayer = comb(BigInt((grid >> layer) + marks - 1), marksMinusOne);
    if (count > maxAtLayer) {
      fail(`box count at layer ${layer} exceeds combinatorial maximum`);
    }
    levels[layer] = count;
    boxes += count;
  }

  if (levels[height] !== 1n) {
    fail(`root box count at layer ${height} must be 1`);
  }
  const maxBranch = 1n << marksMinusOne;
  for (let layer = 0; layer < height; layer++) {
    if (levels[layer] > levels[layer + 1] * maxBranch) {
      fail(`box count at layer ${layer} exceeds branching limit`);
    }
  }
  for (let layer = height + 1; layer <= MAX_LAYER; layer++) {
    const extra = getNodes(layer);
    if (typeof extra !== "bigint" || extra !== 0n) {
      fail(`unexpected non-zero box count above root at layer ${layer}`);
    }
  }
  if (getNodes(-1) !== -1n || getNodes(MAX_LAYER + 1) !== -1n) {
    fail("Wasm nodes() did not return -1 for out-of-range layers");
  }

  // 8. Compute exact combinatorial pattern count and reduced rational coverage bound.
  const allPatterns = comb(BigInt(grid + marks - 1), marksMinusOne);
  const twiceWeightedSum = 2n * priceSum - prices[0] - prices[grid];
  const rawNum = pairs * twiceWeightedSum;
  const rawDen = 2n * BigInt(grid) * minimum;
  if (rawNum <= 0n || rawDen <= 0n) {
    fail("coverage fraction must be strictly positive");
  }

  const divisor = gcd(rawNum, rawDen);
  const num = rawNum / divisor;
  const den = rawDen / divisor;
  const coverage = den === 1n ? num.toString() : `${num}/${den}`;

  const scaled = PPB_SCALE * num;
  const floorPpb = scaled / den;
  const ceilPpb = (scaled + den - 1n) / den;

  return {
    marks,
    grid,
    minimum,
    attained,
    boxes,
    levels,
    all_patterns: allPatterns,
    coverage,
    floor_ppb: floorPpb,
    ceil_ppb: ceilPpb,
    price_sum: priceSum,
    twice_weighted_sum: twiceWeightedSum,
    max_price: maxPrice,
  };
}
