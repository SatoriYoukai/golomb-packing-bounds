#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Public regression test for the offline expanded Golomb bounds browser bundle.
// Run from repo root: node browser/bounds/tests.cjs (Node 20+ built-ins only).
"use strict";

const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const zlib = require("node:zlib");

const I64_MIN = -(1n << 63n), I64_MAX = (1n << 63n) - 1n, PPB = 1000000000n;
const MAX_W = (n) => I64_MAX / (128n * BigInt(n + 1));
const CERTS = ["t6/6912.json", "upper/t6-4096.json", "t7/12288.json", "upper/t7-4096.json"];
const sha256 = (b) => crypto.createHash("sha256").update(b).digest("hex");

function gcd(a, b) {
  let x = a < 0n ? -a : a, y = b < 0n ? -b : b;
  while (y !== 0n) [x, y] = [y, x % y];
  return x;
}
function frac(n, d) {
  if (n === 0n) return "0";
  const g = gcd(n, d), rn = n / g, rd = d / g;
  return rd === 1n ? String(rn) : `${rn}/${rd}`;
}
function comb(n, k) {
  let r = 1n, m = Math.min(k, n - k);
  for (let i = 1; i <= m; i++) r = (r * BigInt(n - m + i)) / BigInt(i);
  return r;
}

// Extract <script> matching id and type regardless of attribute order or whitespace.
function extractScript(html, id, type) {
  let out = null;
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const im = /\bid\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(m[1]);
    const tm = /\btype\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(m[1]);
    if ((im && (im[1] ?? im[2] ?? im[3])) === id) {
      assert.strictEqual(tm && (tm[1] ?? tm[2] ?? tm[3]), type, `<script id="${id}"> type`);
      assert.strictEqual(out, null, `duplicate <script id="${id}">`);
      out = m[2];
    }
  }
  assert.ok(out !== null, `missing <script id="${id}" type="${type}">`);
  return out;
}

// Quote bare JSON integers before JSON.parse so >2^53 manifest ints stay exact strings.
const parseManifest = (t) =>
  JSON.parse(t.replace(/"(?:\\.|[^"\\])*"|-?\d+/g, (m) => (m[0] === '"' ? m : `"${m}"`)));

// Independent power-basis exact quadratic reference for lower() (matches check_extended.py).
function refLower(marks, span, rows) {
  const poly = new Map(), uniq = new Set();
  const add = (k, a, b, c, w) => {
    if (k < 0 || k >= span) return;
    let p = poly.get(k);
    if (!p) poly.set(k, (p = [0n, 0n, 0n]));
    p[0] += a * w; p[1] += b * w; p[2] += c * w;
  };
  let total = 0n;
  for (const { pattern: b, weight: w } of rows) {
    total += w; uniq.add(b.join(","));
    const full = b[marks - 1] === span;
    for (let i = 0; i < marks - 1; i++) for (let j = i + 1; j < marks; j++) {
      const d = b[j] - b[i];
      if (d === 0) add(0, 2n, -2n, 0n, w);
      else if (d === span) add(span - 1, 0n, 2n, 0n, w);
      else if (full && (i === 0 || j === marks - 1)) { add(d - 1, 0n, 2n, -1n, w); add(d, 1n, -2n, 1n, w); }
      else { add(d - 1, 0n, 1n, 0n, w); add(d, 1n, -1n, 0n, w); }
    }
  }
  let pN = 0n, pD = 1n, maxK = 0n, locs = [];
  const hit = (n, d, ln, ld) => {
    const g = gcd(n, d); n /= g; d /= g;
    const cmp = n * pD - pN * d;
    if (cmp > 0n) { pN = n; pD = d; locs = [[ln, ld]]; }
    else if (cmp === 0n) locs.push([ln, ld]);
  };
  for (const [k, [a, b, c]] of poly) {
    const kb = BigInt(k), r = a + b + c;
    if (a > maxK) maxK = a; if (r > maxK) maxK = r;
    hit(a, 1n, kb, 1n); hit(r, 1n, kb + 1n, 1n);
    if (c < 0n && b > 0n && b < -2n * c) {
      const d4 = -4n * c;
      hit(a * d4 + b * b, d4, kb * (-2n * c) + b, -2n * c);
    }
  }
  const seen = new Set(), sorted = [];
  for (const [n, d] of locs) { const s = frac(n, d); if (!seen.has(s)) { seen.add(s); sorted.push([n, d, s]); } }
  sorted.sort((u, v) => (u[0] * v[1] < v[0] * u[1] ? -1 : u[0] * v[1] > v[0] * u[1] ? 1 : 0));
  const cN = BigInt((marks * (marks - 1)) / 2) * total * pD, cD = BigInt(span) * pN, g = gcd(cN, cD);
  return {
    marks, span, rows: rows.length, unique_rows: uniq.size, total_weight: total,
    peak: frac(pN, pD), peak_locations: sorted.map((x) => x[2]),
    max_knot: String(maxK), coverage: frac(cN / g, cD / g), ppb: (PPB * (cN / g)) / (cD / g),
  };
}

function evalRow(prices, row, marks, grid) {
  assert.strictEqual(row.length, marks);
  assert.strictEqual(row[0], 0);
  for (let i = 1; i < marks; i++) assert.ok(Number.isInteger(row[i]) && row[i] >= row[i - 1]);
  assert.ok(row[marks - 1] <= grid);
  let e = 0n;
  for (let j = 1; j < marks; j++) for (let i = 0; i < j; i++) e += prices[row[j] - row[i]];
  return e;
}

function enumMin(marks, grid, prices) {
  const row = new Int32Array(marks);
  let min = null;
  (function dfs(pos, low) {
    if (pos === marks) {
      let e = 0n;
      for (let j = 1; j < marks; j++) for (let i = 0; i < j; i++) e += prices[row[j] - row[i]];
      if (min === null || e < min) min = e;
      return;
    }
    for (let v = low; v <= grid; v++) { row[pos] = v; dfs(pos + 1, v); }
  })(1, 0);
  return min;
}

async function main() {
  const repo = path.resolve(__dirname, "../.."), ext = path.join(repo, "extensions");
  const html = fs.readFileSync(path.join(repo, "docs", "bounds.html"), "utf8");
  const bundle = JSON.parse(extractScript(html, "bundle", "application/json"));
  const kernel = extractScript(html, "kernel", "text/plain");
  const manifest = parseManifest(fs.readFileSync(path.join(ext, "manifest.json"), "utf8"));

  // 1. Verify embedded Wasm and gzip-base64 certificates against disk and manifest.
  assert.match(bundle.wasm.sha256, /^[0-9a-f]{64}$/);
  const wasmBuf = Buffer.from(bundle.wasm.body, "base64");
  assert.strictEqual(wasmBuf.toString("base64"), bundle.wasm.body);
  assert.ok(wasmBuf.subarray(0, 4).equals(Buffer.from([0, 97, 115, 109])));
  assert.strictEqual(sha256(wasmBuf), bundle.wasm.sha256);

  assert.deepStrictEqual(bundle.certificates.map((c) => c.path), CERTS);
  const textByPath = new Map();
  for (const c of bundle.certificates) {
    const gz = Buffer.from(c.body, "base64");
    assert.strictEqual(gz.toString("base64"), c.body);
    const raw = zlib.gunzipSync(gz);
    assert.strictEqual(raw.length, c.bytes);
    assert.ok(raw.equals(fs.readFileSync(path.join(ext, c.path))));
    assert.strictEqual(sha256(raw), manifest[c.path].sha256);
    assert.deepStrictEqual(c.meta, manifest[c.path]);
    textByPath.set(c.path, raw.toString("utf8"));
  }

  // 2. Run embedded worker in Node VM and verify full bundle receipt & exact intervals.
  const records = [];
  const box = {
    crypto: crypto.webcrypto, performance, Blob, atob, btoa,
    DecompressionStream, TextDecoder, TextEncoder, Response, ReadableStream,
    postMessage: (r) => records.push(r),
  };
  box.self = box;
  const api = vm.runInContext(
    `${kernel}\n;({ verifyBundle, lower, upper, interval, compareEntry });`,
    vm.createContext(box),
    { filename: "kernel.js" }
  );
  for (const k of ["verifyBundle", "lower", "upper", "interval"]) assert.strictEqual(typeof api[k], "function");

  await api.verifyBundle(bundle, null);
  const done = records.pop();
  assert.equal(done?.type, "done");
  const receipt = structuredClone(done.receipt);
  assert.strictEqual(receipt.wasm_sha256, bundle.wasm.sha256);
  let stage = -1, count = 0n;
  const totals = [];
  for (const event of records) {
    assert.equal(event.type, "progress");
    if (event.index !== stage) {
      assert.equal(event.index, ++stage);
      assert.equal(event.count, "0");
      count = 0n;
    }
    assert.ok(BigInt(event.count) >= count);
    count = BigInt(event.count);
    totals[stage] = count;
  }
  const results = [receipt.six.lower, receipt.six.upper, receipt.seven.lower, receipt.seven.upper];
  assert.deepStrictEqual(totals, results.map((x) => BigInt(x.rows ?? x.boxes)));
  for (const [i,p] of CERTS.entries()) {
    records.length = 0;
    await api.verifyBundle(bundle, p);
    assert.equal(records.length, 1);
    assert.equal(records[0].type, "file");
    assert.equal(records[0].path, p);
    assert.deepStrictEqual(Buffer.from(records[0].raw), fs.readFileSync(path.join(ext,p)));
    // A one-element array is not interchangeable with a string.
    const meta = manifest[p];
    for (const change of [{kind:""}, {coverage:"0"}, {extra:"0"}, {peak_locations:"16"}]) {
      assert.throws(() => api.compareEntry(results[i], {...meta, ...change}, i));
    }
  }
  await assert.rejects(() => api.verifyBundle(bundle, "missing"));

  // 3. Assert exact intervals, 4096 prices & attained rows, and sampled lower rows reference.
  const specs = [
    [6, "six", "t6/6912.json", "upper/t6-4096.json", "977569627", "977570200", "572.381", "0.585515"],
    [7, "seven", "t7/12288.json", "upper/t7-4096.json", "936782100", "936782630", "528.929", "0.564624"],
  ];
  for (const [m, key, loP, upP, fl, ce, wid, rel] of specs) {
    const r = receipt[key], mLo = manifest[loP], mUp = manifest[upP];
    assert.strictEqual(r.marks, m);
    assert.strictEqual(r.floor, fl); assert.strictEqual(r.ceil, ce);
    assert.strictEqual(r.width_ppb, wid); assert.strictEqual(r.relative_ppm, rel);
    for (const k of ["rows", "span", "coverage", "peak", "total_weight"]) assert.strictEqual(String(r.lower[k]), mLo[k]);
    assert.deepStrictEqual(r.lower.peak_locations, mLo.peak_locations);
    for (const k of ["grid", "coverage", "minimum", "all_patterns"]) assert.strictEqual(String(r.upper[k]), mUp[k]);
    assert.ok(BigInt(r.upper.boxes) > 0n);

    // Independent 4096 prices formula & attained row check.
    const pm = /^\{"marks":(6|7),"grid":4096,"prices":\[([0-9,]+)\]\}\n?$/.exec(textByPath.get(upP));
    assert.ok(pm && Number(pm[1]) === m);
    const prices = pm[2].split(",").map(BigInt), lim = MAX_W(4096);
    assert.strictEqual(prices.length, 4097);
    let sum = 0n;
    for (const w of prices) { assert.ok(w >= 0n && w <= lim); sum += w; }
    const min = BigInt(mUp.minimum);
    assert.strictEqual(evalRow(prices, r.upper.attained, m, 4096), min);
    const num = BigInt((m * (m - 1)) / 2) * (2n * sum - prices[0] - prices[4096]), den = 8192n * min;
    assert.equal(BigInt(r.upper.twice_weighted_sum), 2n * sum - prices[0] - prices[4096]);
    assert.strictEqual(frac(num, den), mUp.coverage);

    // Independent lower reference on 24 real rows (first 12 + last 12).
    const txt = textByPath.get(loP), a = txt.indexOf("[") + 1, b = txt.lastIndexOf("]");
    const re = /\{"pattern":\[([0-9,]+)\],"weight":([0-9]+)\}/g;
    const pick = [...[...txt.slice(a, a + 4096).matchAll(re)].slice(0, 12),
                  ...[...txt.slice(Math.max(a, b - 4096), b).matchAll(re)].slice(-12)];
    assert.strictEqual(pick.length, 24);
    const sample = `{"marks":${m},"span":${mLo.span},"patterns":[${pick.map((x) => x[0]).join(",")}]}\n`;
    const rows = pick.map((x) => ({ pattern: x[1].split(",").map(Number), weight: BigInt(x[2]) }));
    assert.deepStrictEqual(structuredClone(api.lower(sample)), refLower(m, Number(mLo.span), rows));
  }

  // Lower BigInt & corner checks: interior peak, 10^40 weight, duplicates/ties, 4096 progress.
  for (const [m, s, rows] of [
    [6, 1, [{ pattern: [0, 0, 0, 0, 0, 0], weight: 1n }]],
    [7, 1000000, [{ pattern: [0, 1, 4, 7, 11, 22, 1000000], weight: 1n }]],
    [6, 4, [{ pattern: [0, 1, 2, 2, 3, 4], weight: 5n }]],
    [6, 5, [{ pattern: [0, 1, 2, 3, 4, 5], weight: 10n ** 40n }]],
    [7, 6, [{ pattern: [0, 0, 1, 2, 3, 4, 5], weight: 10n ** 39n },
            { pattern: [0, 0, 1, 2, 3, 4, 5], weight: 7n },
            { pattern: [0, 1, 2, 3, 4, 5, 6], weight: 10n ** 39n + 3n }]],
  ]) {
    const txt = `{"marks":${m},"span":${s},"patterns":[${rows.map((r) => `{"pattern":[${r.pattern}],"weight":${r.weight}}`).join(",")}]}\n`;
    assert.deepStrictEqual(structuredClone(api.lower(txt)), refLower(m, s, rows));
  }
  const prog = [];
  const r4k = api.lower(`{"marks":6,"span":6,"patterns":[${Array(4097).fill('{"pattern":[0,1,2,3,4,5],"weight":1}').join(",")}]}\n`, (n) => prog.push(n));
  assert.strictEqual(r4k.rows, 4097); assert.strictEqual(r4k.unique_rows, 1); assert.deepStrictEqual(prog, [4096]);

  // 4. Direct Wasm small-grid full enumeration (t=6,7, reversal on/off) & api.upper cross-check.
  const { instance } = await WebAssembly.instantiate(wasmBuf, { env: { progress() {} } });
  const ex = instance.exports, ptr = ex.prices() >>> 0;
  assert.strictEqual(ptr % 8, 0); assert.strictEqual(ex.nodes(-1), -1n); assert.strictEqual(ex.nodes(14), -1n);
  const view = new BigInt64Array(ex.memory.buffer, ptr, 4097);
  let rng = 0x20261231n;
  const rand = (mod) => (rng = (rng * 6364136223846793005n + 1442695040888963407n) & ((1n << 64n) - 1n)) % mod;
  for (const m of [6, 7]) {
    let revPruned = 0;
    const cases = [[8, [100n, 30n, 5n, 25n, 10n, 40n, 2n, 15n, 20n]]];
    for (let n = 1; n <= 5; n++) {
      const W = MAX_W(n);
      cases.push([n, Array(n + 1).fill(0n)], [n, Array.from({ length: n + 1 }, (_, d) => (d % 2 ? 0n : W))], [n, Array.from({ length: n + 1 }, () => rand(1000n))]);
    }
    for (const [n, p] of cases) {
      const exp = enumMin(m, n, p), h = 32 - Math.clz32(n), boxes = [];
      for (const rev of [1, 0]) {
        for (let i = 0; i <= n; i++) view[i] = p[i];
        const got = ex.solve(m, n, rev);
        assert.strictEqual(got, exp);
        assert.strictEqual(evalRow(p, Array.from({ length: m }, (_, i) => ex.arg(i)), m, n), got);
        assert.strictEqual(ex.nodes(h), 1n);
        for (let k = h + 1; k <= 13; k++) assert.strictEqual(ex.nodes(k), 0n);
        let s = 0n;
        for (let k = 0; k <= h; k++) { const c = ex.nodes(k); assert.ok(c >= 0n && c <= comb((n >> k) + m - 1, m - 1)); s += c; }
        boxes.push(s);
      }
      if (boxes[0] < boxes[1]) revPruned++;
    }
    assert.ok(revPruned > 0, `reversal=1 did not prune for t=${m}`);
    const up = await api.upper(`{"marks":${m},"grid":4,"prices":[10,5,2,7,3]}\n`, wasmBuf);
    assert.strictEqual(up.minimum, enumMin(m, 4, [10n, 5n, 2n, 7n, 3n]));
    assert.strictEqual(evalRow([10n, 5n, 2n, 7n, 3n], up.attained, m, 4), up.minimum);
  }

  // 5. Reject mutated bundles, malformed lower/upper inputs, and invalid Wasm guards.
  const expectFail = async (mut, msg) => {
    records.length = 0; let threw = false;
    try { await api.verifyBundle(mut, null); } catch { threw = true; }
    assert.ok(!records.some((r) => r && r.type === "done") && (threw || records.some((r) => r && r.type === "failure")), msg);
  };
  const m1 = JSON.parse(JSON.stringify(bundle)); m1.wasm.sha256 = (m1.wasm.sha256[0] === "0" ? "1" : "0") + m1.wasm.sha256.slice(1);
  await expectFail(m1, "mutated wasm hash");
  const m2 = JSON.parse(JSON.stringify(bundle));
  m2.certificates[0].body = zlib.gzipSync(Buffer.from(textByPath.get(CERTS[0]).replace('"weight":', '"weight":0'))).toString("base64");
  await expectFail(m2, "mutated lower cert");
  const m3 = JSON.parse(JSON.stringify(bundle)); m3.certificates[1].meta.sha256 = "0".repeat(64);
  await expectFail(m3, "mutated upper hash");
  for (const mutate of [
    b => b.certificates.pop(),
    b => b.certificates.reverse(),
    b => b.certificates[0].bytes++,
    b => b.certificates[0].bytes--,
    b => b.certificates[0].bytes = 8388609,
    b => b.certificates[0].body = b.certificates[0].body.slice(0,-12),
    b => b.certificates[0].meta.peak_locations = b.certificates[0].meta.peak_locations[0],
    b => { // Even a consistent substitute must fail the program pin.
      const changed = Buffer.from(wasmBuf);
      changed[7] ^= 1;
      b.wasm = {body:changed.toString("base64"),sha256:sha256(changed)};
    },
  ]) {
    const bad = structuredClone(bundle);
    mutate(bad);
    await expectFail(bad, "corrupt bundle accepted");
  }
  const half = {marks:6,coverage:"1/2",ppb:"500000000",ceil_ppb:"500000000"};
  assert.equal(api.interval(half,half).width_ppb, "0.000");
  assert.equal(api.interval(half,{...half,coverage:"1",ceil_ppb:"1000000000"}).relative_ppm, "1000000.000000");
  for (const change of [{coverage:"1/2/9"}, {coverage:"1/3"}, {marks:7}, {ceil_ppb:"0"}]) {
    assert.throws(() => api.interval(half, {...half,...change}));
  }

  for (const bad of [
    '{"marks":5,"span":4,"patterns":[{"pattern":[0,1,2,3,4],"weight":1}]}\n',
    '{"marks":6,"span":4,"patterns":[{"pattern":[0,0,1,2,3,4],"weight":1}]}\n',
    '{"marks":6,"span":4,"patterns":[{"pattern":[0,1,2,3,4,4],"weight":1}]}\n',
    '{"marks":6,"span":4,"patterns":[]}\n',
    '{"marks":6,"span":1000001,"patterns":[{"pattern":[0,1,1,2,3,4],"weight":1}]}\n',
    `{"marks":6,"span":4,"patterns":[{"pattern":[0,1,1,2,3,4],"weight":${10n**40n+1n}}]}\n`,
    '{"marks":6,"span":4,"patterns":[{"pattern":[0,2,1,2,3,4],"weight":1}]}\n',
    '{"marks":6,"span":4,"patterns":[{"pattern":[0,1,2,2,3,4],"weight":0}]}\n',
    '{"marks":6,"span":4,"patterns":[{"pattern":[0,1,2,2,3,4],"weight":1}]}',
  ]) assert.throws(() => api.lower(bad));
  for (const bad of [
    '{"marks":8,"grid":1,"prices":[1,1]}\n', '{"marks":6,"grid":1,"prices":[0,0]}\n',
    `{"marks":6,"grid":1,"prices":[${MAX_W(1) + 1n},1]}\n`, '{"marks":6,"grid":1,"prices":[01,1]}\n',
  ]) await assert.rejects(() => api.upper(bad, wasmBuf));
  assert.ok(ex.solve(5, 1, 1) < 0n && ex.solve(6, 0, 1) < 0n && ex.solve(7, 4097, 1) < 0n);
  view.fill(0n); view[4096] = -1n; assert.ok(ex.solve(6, 4096, 1) < 0n);
  view[4096] = I64_MIN; assert.ok(ex.solve(7, 4096, 1) < 0n);
  view[4096] = MAX_W(4096) + 1n; assert.ok(ex.solve(6, 4096, 1) < 0n);

  process.stdout.write(`PASS tests.cjs (wasm=${bundle.wasm.sha256.slice(0, 12)}, 4/4 certs verified)\n`);
}

main().catch((e) => { process.stderr.write(`FAIL: ${e && e.stack ? e.stack : e}\n`); process.exit(1); });
