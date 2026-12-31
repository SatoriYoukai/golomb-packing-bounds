// SPDX-License-Identifier: Apache-2.0
// Exact streaming verifier for expanded 6- and 7-mark Golomb lower-bound
// certificates in canonical ASCII JSON syntax. Accumulates exact knot loads L
// and full-span endpoint link weights A, reconstructs every occupied unit
// interval's quadratic independently of check_extended.py, maximizes knots and
// interior vertices including all ties, and checks the exact area integral.

function lower(text, progress) {
  "use strict";

  const MAX_BYTES = 64 * 1024 * 1024; // 64 MiB canonical ASCII cap
  const MAX_ROWS = 500000;
  const MAX_SPAN = 1000000;
  const MAX_WEIGHT = 10n ** 40n;
  const PPB_SCALE = 1000000000n;

  if (typeof text !== "string") throw new TypeError("Input must be a string");
  if (progress != null && typeof progress !== "function") {
    throw new TypeError("Progress callback must be a function");
  }
  const onProgress = typeof progress === "function" ? progress : null;
  if (text.length === 0 || text.length > MAX_BYTES) {
    throw new Error(`Input length out of range 1..${MAX_BYTES}`);
  }

  function gcd(a, b) {
    let x = a < 0n ? -a : a, y = b < 0n ? -b : b;
    while (y !== 0n) { const t = x % y; x = y; y = t; }
    return x;
  }

  function reduce(n, d) {
    if (d <= 0n) throw new Error("Non-positive denominator");
    if (n === 0n) return [0n, 1n];
    const g = gcd(n, d);
    return [n / g, d / g];
  }

  const fmt = ([n, d]) => (d === 1n ? String(n) : `${n}/${d}`);
  const add = (m, k, w) => m.set(k, (m.get(k) || 0n) + w);

  // Canonical header: {"marks":6|7,"span":1..1000000,"patterns":[
  const hdrRe = /\{"marks":(6|7),"span":([1-9][0-9]{0,6}),"patterns":\[/y;
  const hm = hdrRe.exec(text);
  if (!hm) throw new Error("Malformed canonical header");
  const marks = hm[1] === "6" ? 6 : 7;
  const span = Number(hm[2]);
  if (!Number.isSafeInteger(span) || span < 1 || span > MAX_SPAN) {
    throw new Error("Grid span out of range");
  }

  // Sticky canonical row matchers (exact key order, no whitespace, trailing LF).
  const rowRe = marks === 6
    ? /\{"pattern":\[(0,(0|[1-9][0-9]{0,6}),(0|[1-9][0-9]{0,6}),(0|[1-9][0-9]{0,6}),(0|[1-9][0-9]{0,6}),(0|[1-9][0-9]{0,6}))\],"weight":([1-9][0-9]{0,40})\}(,|\]\}\n)/y
    : /\{"pattern":\[(0,(0|[1-9][0-9]{0,6}),(0|[1-9][0-9]{0,6}),(0|[1-9][0-9]{0,6}),(0|[1-9][0-9]{0,6}),(0|[1-9][0-9]{0,6}),(0|[1-9][0-9]{0,6}))\],"weight":([1-9][0-9]{0,40})\}(,|\]\}\n)/y;
  rowRe.lastIndex = hdrRe.lastIndex;

  // Sparse exact knot loads L[d] and full-span interior endpoint links A[d].
  const L = new Map(), A = new Map(), uniqueKeys = new Set();
  const pat = new Array(marks);
  pat[0] = 0;

  let rows = 0, totalWeight = 0n;
  while (true) {
    const offset = rowRe.lastIndex;
    const m = rowRe.exec(text);
    if (!m) throw new Error(`Malformed row ${rows + 1} at offset ${offset}`);
    if (++rows > MAX_ROWS) throw new Error("Row count exceeds 500000");

    for (let i = 1; i < marks; i++) {
      const v = Number(m[i + 1]);
      if (!Number.isSafeInteger(v) || v < pat[i - 1] || v > span) {
        throw new Error(`Invalid coordinates at row ${rows}`);
      }
      pat[i] = v;
    }
    const full = pat[marks - 1] === span;
    if (full && (pat[1] === 0 || pat[marks - 2] === span)) {
      throw new Error(`Full-span row ${rows} has a repeated endpoint`);
    }

    const w = BigInt(m[marks + 1]); // Exact BigInt weight from ASCII digits
    if (w < 1n || w > MAX_WEIGHT) throw new Error(`Invalid weight at row ${rows}`);

    uniqueKeys.add(m[1]);
    totalWeight += w;

    for (let i = 0; i < marks - 1; i++) {
      const bi = pat[i];
      for (let j = i + 1; j < marks; j++) add(L, pat[j] - bi, w);
    }
    if (full) {
      for (let i = 1; i < marks - 1; i++) {
        add(A, pat[i], w);
        add(A, span - pat[i], w);
      }
    }

    if (onProgress && (rows & 4095) === 0) onProgress(rows);
    if (m[marks + 2] !== ",") {
      if (rowRe.lastIndex !== text.length) throw new Error("Unexpected trailing content");
      break;
    }
  }

  // One-sided boundary hats at d = 0 and d = span have double knot height.
  if (L.has(0)) L.set(0, L.get(0) * 2n);
  if (L.has(span)) L.set(span, L.get(span) * 2n);

  // Maximize over all occupied integer knots.
  const knots = Array.from(L.keys()).sort((a, b) => a - b);
  let maxKnot = 0n, peakN = 0n, peakD = 1n, peakLocs = [];
  for (let i = 0; i < knots.length; i++) {
    const j = knots[i], v = L.get(j);
    if (v > maxKnot) maxKnot = v;
    if (v > peakN) { peakN = v; peakD = 1n; peakLocs = [[BigInt(j), 1n]]; }
    else if (v === peakN) peakLocs.push([BigInt(j), 1n]);
  }

  // Visit every occupied interval [k, k+1] once (supp(A) subset supp(L)).
  // Q_k(u) = c0 + c1*u + c2*u^2 with q = A[k+1] - A[k], c0 = L[k],
  // c1 = L[k+1] - L[k] + q, c2 = -q. Integral is (6*c0 + 3*c1 + 2*c2) / 6.
  let area6 = 0n, prevK = -1;
  function inspectInterval(k) {
    const lk = L.get(k) || 0n, lr = L.get(k + 1) || 0n;
    const q = (A.get(k + 1) || 0n) - (A.get(k) || 0n);
    const c0 = lk, c1 = lr - lk + q, c2 = -q;
    area6 += 6n * c0 + 3n * c1 + 2n * c2;

    if (q > 0n && c1 > 0n) {
      const twoQ = 2n * q;
      if (c1 < twoQ) {
        const candD = 4n * q, candN = candD * c0 + c1 * c1;
        const lhs = candN * peakD, rhs = peakN * candD;
        if (lhs > rhs) {
          [peakN, peakD] = reduce(candN, candD);
          peakLocs = [[BigInt(k) * twoQ + c1, twoQ]];
        } else if (lhs === rhs) {
          peakLocs.push([BigInt(k) * twoQ + c1, twoQ]);
        }
      }
    }
  }

  for (let i = 0; i < knots.length; i++) {
    const j = knots[i];
    if (j > 0 && j - 1 !== prevK) inspectInterval((prevK = j - 1));
    if (j < span) inspectInterval((prevK = j));
  }

  // Cross-check exact area integral against C(marks, 2) * totalWeight.
  const pairs = (marks * (marks - 1)) / 2;
  if (area6 !== 6n * BigInt(pairs) * totalWeight) throw new Error("Area integral mismatch");
  if (peakN <= 0n || peakD <= 0n || maxKnot <= 0n) throw new Error("Non-positive peak");

  peakLocs.sort((x, y) => {
    const diff = x[0] * y[1] - y[0] * x[1];
    return diff < 0n ? -1 : diff > 0n ? 1 : 0;
  });

  const peakFrac = reduce(peakN, peakD);
  const covFrac = reduce(BigInt(pairs) * totalWeight * peakFrac[1], BigInt(span) * peakFrac[0]);
  if (covFrac[0] <= 0n || covFrac[0] > covFrac[1]) throw new Error("Coverage out of range");

  return {
    marks,
    span,
    rows,
    unique_rows: uniqueKeys.size,
    total_weight: totalWeight,
    peak: fmt(peakFrac),
    peak_locations: peakLocs.map(([n, d]) => fmt(reduce(n, d))),
    max_knot: String(maxKnot),
    coverage: fmt(covFrac),
    ppb: (PPB_SCALE * covFrac[0]) / covFrac[1],
  };
}
