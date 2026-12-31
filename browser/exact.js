/**
 * Exact verification of six- and seven-mark Golomb packing certificates.
 * The arithmetic is first. The parser below reads only the witness schema.
 * See README.md for the construction, credits and reproducible checks.
 */
(function (root) {
  "use strict";

  const MAX_BYTES = 1024 * 1024; // 1 MiB UTF-8
  const MAX_ROWS = 8192;
  const MAX_SPAN = 1000000;
  const MAX_WEIGHT = 10n ** 40n;
  const MAX_INT_CHARS = 42; // 10^40 has 41 digits; '-10^40' has 42 chars
  const SCORE_SCALE = 1000000000n;
  const KEY_RE = /"(?:[^"\\\x00-\x1F]|\\[\s\S])*"/y;
  const INT_RE = /-?(?:0|[1-9][0-9]*)/y;

  // ---------------------------------------------------------------------------
  // Mathematical kernel: exact sparse load & quadratic peak bound
  // ---------------------------------------------------------------------------

  function gcd(a, b) {
    let x = a < 0n ? -a : a, y = b < 0n ? -b : b;
    while (y !== 0n) [x, y] = [y, x % y];
    return x;
  }

  function reduce(n, d) {
    if (d < 0n) { n = -n; d = -d; }
    if (n === 0n) return { n: 0n, d: 1n };
    const g = gcd(n, d);
    return { n: n / g, d: d / g };
  }

  function computeBound(marks, span, patterns) {
    const pairs = (marks * (marks - 1)) / 2, rawL = new Map(), rawA = new Map();
    const add = (m, k, w) => m.set(k, (m.get(k) || 0n) + w);
    let mass = 0n;
    for (const { pattern: b, weight: w } of patterns) {
      mass += w;
      for (let i = 0; i < marks - 1; i++) for (let j = i + 1; j < marks; j++) add(rawL, b[j] - b[i], w);
      if (b[marks - 1] === span) for (let i = 1; i < marks - 1; i++) { add(rawA, b[i], w); add(rawA, span - b[i], w); }
    }
    if (rawL.has(0)) rawL.set(0, rawL.get(0) * 2n);
    if (rawL.has(span)) rawL.set(span, rawL.get(span) * 2n);

    const sortMap = (m) => new Map(Array.from(m.entries()).sort((a, b) => a[0] - b[0]));
    const L = sortMap(rawL), A = sortMap(rawA);

    // Maximum at occupied knots j in [0, span] (smallest gap on ties).
    let bestKnot = -1n, bestGap = 0;
    for (const [gap, val] of L) if (val > bestKnot) { bestKnot = val; bestGap = gap; }
    let peakN = bestKnot, peakD = 1n;
    let bestK = bestGap === span ? span - 1 : bestGap, bestXN = bestGap === span ? 1n : 0n, bestXD = 1n;

    // Only a positive A_{k+1} can give a strict interior peak.
    // Maximum on concave intervals [k, k+1]: Q_k(x) = L_k + s*x - q*x^2
    // where q = A_{k+1} - A_k > 0, s = L_{k+1} - L_k + q, and 0 < s < 2q.
    for (const [j, rightA] of A) {
      const k = j - 1, q = rightA - (A.get(k) || 0n);
      if (q <= 0n) continue;
      const lk = L.get(k) || 0n, lj = L.get(j) || 0n, s = lj - lk + q, twoQ = 2n * q;
      if (s <= 0n || s >= twoQ) continue;
      const candD = 4n * q, candN = candD * lk + s * s, lhs = candN * peakD, rhs = peakN * candD;
      if (lhs > rhs || (lhs === rhs && (k < bestK || (k === bestK && s * bestXD < bestXN * twoQ)))) {
        peakN = candN; peakD = candD; bestK = k; bestXN = s; bestXD = twoQ;
      }
    }

    const peak = reduce(peakN, peakD), x = reduce(bestXN, bestXD);
    const coverage = reduce(BigInt(pairs) * mass * peak.d, BigInt(span) * peak.n);
    const score = Number((SCORE_SCALE * coverage.n) / coverage.d);
    return { marks, span, patterns, mass, pairs, L, A, peak, k: bestK, x, coverage, score };
  }

  function verify(text, language = "en") {
    const zh = isZh(language);
    checkUtf8AndSize(text, zh);
    const { marks, span, patterns } = parseWitness(text, zh);
    return computeBound(marks, span, patterns);
  }

  const isZh = (lang) => typeof lang === "string" && lang.toLowerCase().startsWith("zh");
  const loc = (zh, l, c) => (zh ? `第 ${l} 行第 ${c} 列` : `line ${l}, col ${c}`);
  const fail = (zh, en, zhMsg) => { throw new Error(zh ? zhMsg : en); };
  const safeKey = (s) => {
    if (s.length <= 40) return JSON.stringify(s);
    const cut = s.charCodeAt(39) >= 0xD800 && s.charCodeAt(39) <= 0xDBFF ? 39 : 40;
    return JSON.stringify(s.slice(0, cut) + "...");
  };

  /** Validate string type, UTF-8 surrogates, and exact 1 MiB UTF-8 byte cap. */
  function checkUtf8AndSize(text, zh) {
    if (typeof text !== "string") {
      const t = text === null ? "null" : typeof text;
      fail(zh, `Input must be a JSON string (got ${t}).`, `输入必须是 JSON 字符串（实际收到 ${t}）。`);
    }
    const over = () => fail(zh, `Input exceeds ${MAX_BYTES} UTF-8 bytes (1 MiB).`, `输入超过 ${MAX_BYTES} 字节（1 MiB）的 UTF-8 大小限制。`);
    if (text.length > MAX_BYTES) over();
    let bytes = 0, line = 1, col = 1;
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      if (c <= 0x7F) {
        bytes++;
        if (c === 0x0A || c === 0x0D) { if (c === 0x0D && text.charCodeAt(i + 1) === 0x0A) { bytes++; i++; } line++; col = 1; }
        else col++;
      } else if (c <= 0x7FF) { bytes += 2; col++; }
      else if (c >= 0xD800 && c <= 0xDBFF) {
        const d = text.charCodeAt(i + 1);
        if (!(d >= 0xDC00 && d <= 0xDFFF)) fail(zh, `Invalid UTF-8: unpaired high surrogate at ${loc(zh, line, col)}.`, `无效 UTF-8：在${loc(zh, line, col)}发现未配对的高代理项。`);
        bytes += 4; i++; col++;
      } else if (c >= 0xDC00 && c <= 0xDFFF) fail(zh, `Invalid UTF-8: unpaired low surrogate at ${loc(zh, line, col)}.`, `无效 UTF-8：在${loc(zh, line, col)}发现未配对的低代理项。`);
      else { bytes += 3; col++; }
      if (bytes > MAX_BYTES) over();
    }
  }

  /** Focused, non-recursive schema parser for { marks, span, patterns }. */
  function parseWitness(text, zh) {
    const len = text.length;
    let pos = 0, line = 1, col = 1;
    if (text.charCodeAt(0) === 0xFEFF) fail(zh, `Unexpected UTF-8 BOM at ${loc(zh, 1, 1)}.`, `在${loc(zh, 1, 1)}发现不允许的 UTF-8 BOM。`);
    const rowCtx = (i) => (zh ? `第 ${i + 1} 条模式 (patterns[${i}])` : `Row ${i + 1} (patterns[${i}])`);

    function skipWs() {
      while (pos < len) {
        const c = text.charCodeAt(pos);
        if (c === 0x20 || c === 0x09) { pos++; col++; }
        else if (c === 0x0A || c === 0x0D) { pos++; if (c === 0x0D && text.charCodeAt(pos) === 0x0A) pos++; line++; col = 1; }
        else break;
      }
    }

    /** Scan an isolated JSON key token and decode escapes safely via JSON.parse. */
    function readKey(ctx) {
      skipWs();
      const sLine = line, sCol = col;
      if (text.charCodeAt(pos) !== 0x22) fail(zh, `${ctx}: expected string key at ${loc(zh, sLine, sCol)}.`, `${ctx}：在${loc(zh, sLine, sCol)}期望字符串键名。`);
      KEY_RE.lastIndex = pos;
      const m = KEY_RE.exec(text);
      if (!m) fail(zh, `${ctx}: invalid or unterminated string key at ${loc(zh, sLine, sCol)}.`, `${ctx}：在${loc(zh, sLine, sCol)}的键名字符串无效或未闭合。`);
      pos += m[0].length; col += m[0].length;
      try { return { key: JSON.parse(m[0]), line: sLine, col: sCol }; }
      catch (_) { fail(zh, `${ctx}: invalid escape sequence in key at ${loc(zh, sLine, sCol)}.`, `${ctx}：在${loc(zh, sLine, sCol)}的键名中存在无效转义序列。`); }
    }

    /** Parse an exact JSON integer via BigInt; reject floats, bools, etc. */
    function readInt(ctx) {
      skipWs();
      const sLine = line, sCol = col;
      if (pos >= len) fail(zh, `${ctx}: unexpected end of input at ${loc(zh, sLine, sCol)}.`, `${ctx}：输入在${loc(zh, sLine, sCol)}意外结束。`);
      INT_RE.lastIndex = pos;
      const m = INT_RE.exec(text);
      if (!m) {
        const c = text.charCodeAt(pos);
        const got =
          text.startsWith("true", pos) || text.startsWith("false", pos) ? (zh ? "布尔值" : "boolean") :
          text.startsWith("null", pos) ? "null" :
          c === 0x22 ? (zh ? "字符串" : "string") : c === 0x5B ? (zh ? "数组" : "array") : c === 0x7B ? (zh ? "对象" : "object") :
          text.startsWith("NaN", pos) || text.startsWith("Infinity", pos) || text.startsWith("-Infinity", pos) ? (zh ? "非有限常量" : "non-finite constant") :
          (zh ? `意外字符 ${safeKey(text[pos])}` : `unexpected token ${safeKey(text[pos])}`);
        fail(zh, `${ctx} (${loc(zh, sLine, sCol)}): expected integer, got ${got}.`, `${ctx}（${loc(zh, sLine, sCol)}）：期望整数，实际为${got}。`);
      }
      const raw = m[0];
      pos += raw.length; col += raw.length;
      const nx = text.charCodeAt(pos);
      if (nx >= 0x30 && nx <= 0x39) fail(zh, `${ctx} (${loc(zh, sLine, sCol)}): leading zeros are not allowed.`, `${ctx}（${loc(zh, sLine, sCol)}）：JSON 整数不允许前导零。`);
      if (nx === 0x2E || nx === 0x65 || nx === 0x45) fail(zh, `${ctx} (${loc(zh, sLine, sCol)}): only integer JSON numbers are allowed.`, `${ctx}（${loc(zh, sLine, sCol)}）：仅允许 JSON 整数（不允许小数点或指数）。`);
      if (raw.length > MAX_INT_CHARS) fail(zh, `${ctx} (${loc(zh, sLine, sCol)}): integer literal too large (${raw.length} chars; max ${MAX_INT_CHARS}).`, `${ctx}（${loc(zh, sLine, sCol)}）：整数字面量过长（${raw.length} 字符，上限 ${MAX_INT_CHARS}）。`);
      return { value: BigInt(raw), line: sLine, col: sCol };
    }

    /** Parse a JSON object with exact required keys (rejecting extra/duplicate keys). */
    function readObj(reqKeys, ctx, onField) {
      skipWs();
      const oLine = line, oCol = col;
      if (pos >= len) fail(zh, `${ctx}: unexpected end of input at ${loc(zh, oLine, oCol)}.`, `${ctx}：输入在${loc(zh, oLine, oCol)}意外结束。`);
      if (text.charCodeAt(pos) !== 0x7B) fail(zh, `${ctx} (${loc(zh, oLine, oCol)}): expected JSON object.`, `${ctx}（${loc(zh, oLine, oCol)}）：期望 JSON 对象。`);
      pos++; col++;
      const allowed = new Set(reqKeys), seen = new Set();
      skipWs();
      if (text.charCodeAt(pos) === 0x7D) { pos++; col++; }
      else {
        while (true) {
          const { key, line: kLine, col: kCol } = readKey(ctx);
          if (seen.has(key)) fail(zh, `${ctx}: duplicate key ${safeKey(key)} at ${loc(zh, kLine, kCol)}.`, `${ctx}：在${loc(zh, kLine, kCol)}发现重复键 ${safeKey(key)}。`);
          if (!allowed.has(key)) fail(zh, `${ctx}: unexpected field ${safeKey(key)} at ${loc(zh, kLine, kCol)}.`, `${ctx}：在${loc(zh, kLine, kCol)}发现不允许的字段 ${safeKey(key)}。`);
          seen.add(key);
          skipWs();
          if (text.charCodeAt(pos) !== 0x3A) fail(zh, `${ctx}: expected ':' after ${safeKey(key)} at ${loc(zh, line, col)}.`, `${ctx}：键 ${safeKey(key)} 后的${loc(zh, line, col)}期望 ':'。`);
          pos++; col++;
          onField(key);
          skipWs();
          const sep = text.charCodeAt(pos);
          if (sep === 0x2C) { pos++; col++; continue; }
          if (sep === 0x7D) { pos++; col++; break; }
          fail(zh, `${ctx}: expected ',' or '}' at ${loc(zh, line, col)}.`, `${ctx}：在${loc(zh, line, col)}期望 ',' 或 '}'。`);
        }
      }
      for (const req of reqKeys) if (!seen.has(req)) fail(zh, `${ctx}: missing required field "${req}" (${loc(zh, oLine, oCol)}).`, `${ctx}：缺少必需字段 "${req}"（${loc(zh, oLine, oCol)}）。`);
    }

    /** Parse a bounded JSON array invoking onItem(index) per element. */
    function readArr(minLen, maxLen, ctx, onItem) {
      skipWs();
      const aLine = line, aCol = col;
      if (text.charCodeAt(pos) !== 0x5B) fail(zh, `${ctx} (${loc(zh, aLine, aCol)}): expected JSON array.`, `${ctx}（${loc(zh, aLine, aCol)}）：期望 JSON 数组。`);
      pos++; col++;
      let count = 0;
      skipWs();
      if (text.charCodeAt(pos) === 0x5D) {
        pos++; col++;
        if (count < minLen) fail(zh, `${ctx} (${loc(zh, aLine, aCol)}): expected ${minLen}..${maxLen} entries, got 0.`, `${ctx}（${loc(zh, aLine, aCol)}）：条目数必须在 ${minLen}..${maxLen} 之间，实际为 0。`);
        return { line: aLine, col: aCol };
      }
      while (true) {
        if (count >= maxLen) fail(zh, `${ctx} (${loc(zh, line, col)}): exceeds maximum of ${maxLen} entries.`, `${ctx}（${loc(zh, line, col)}）：超过最大条目数上限 ${maxLen}。`);
        onItem(count++);
        skipWs();
        const sep = text.charCodeAt(pos);
        if (sep === 0x2C) { pos++; col++; continue; }
        if (sep === 0x5D) { pos++; col++; break; }
        fail(zh, `${ctx}: expected ',' or ']' at ${loc(zh, line, col)}.`, `${ctx}：在${loc(zh, line, col)}期望 ',' 或 ']'。`);
      }
      return { line: aLine, col: aCol };
    }

    // Parse root witness object { marks, span, patterns }.
    let marks = null, span = null, rawRows = null;
    readObj(["marks", "span", "patterns"], zh ? "根对象" : "Root object", (key) => {
      if (key === "marks") {
        const m = readInt(zh ? '字段 "marks"' : 'Field "marks"');
        if (m.value !== 6n && m.value !== 7n) fail(zh, `Field "marks" (${loc(zh, m.line, m.col)}): unsupported mark count ${m.value}; expected 6 or 7.`, `字段 "marks"（${loc(zh, m.line, m.col)}）：不支持的刻度数 ${m.value}；仅支持 6 或 7。`);
        marks = Number(m.value);
      } else if (key === "span") {
        const s = readInt(zh ? '字段 "span"' : 'Field "span"');
        if (s.value < 1n || s.value > BigInt(MAX_SPAN)) fail(zh, `Field "span" (${loc(zh, s.line, s.col)}): ${s.value} out of range [1, ${MAX_SPAN}].`, `字段 "span"（${loc(zh, s.line, s.col)}）：${s.value} 超出范围 [1, ${MAX_SPAN}]。`);
        span = Number(s.value);
      } else {
        rawRows = [];
        readArr(1, MAX_ROWS, zh ? '字段 "patterns"' : 'Field "patterns"', (idx) => {
          const rCtx = rowCtx(idx);
          let rawPat = null, patLoc = null, weight = null;
          readObj(["pattern", "weight"], rCtx, (rk) => {
            if (rk === "pattern") {
              rawPat = [];
              const pCtx = zh ? `${rCtx}，字段 "pattern"` : `${rCtx}, field "pattern"`;
              patLoc = readArr(0, marks || 7, pCtx, (m) => rawPat.push(readInt(`${pCtx}[${m}]`)));
            } else {
              const wCtx = zh ? `${rCtx}，字段 "weight"` : `${rCtx}, field "weight"`;
              const w = readInt(wCtx);
              if (w.value < 1n || w.value > MAX_WEIGHT) fail(zh, `${wCtx} (${loc(zh, w.line, w.col)}): ${w.value} out of range [1, ${MAX_WEIGHT}].`, `${wCtx}（${loc(zh, w.line, w.col)}）：${w.value} 超出范围 [1, ${MAX_WEIGHT}]。`);
              weight = w.value;
            }
          });
          rawRows.push({ rawPat, patLoc, weight });
        });
      }
    });
    skipWs();
    if (pos < len) fail(zh, `Unexpected trailing content at ${loc(zh, line, col)}.`, `在${loc(zh, line, col)}发现多余的尾部内容。`);

    // Validate each row's marks against (marks, span).
    const spanBig = BigInt(span);
    const patterns = rawRows.map(({ rawPat, patLoc, weight }, i) => {
      const pCtx = zh ? `${rowCtx(i)}，字段 "pattern"` : `${rowCtx(i)}, field "pattern"`;
      if (rawPat.length !== marks) fail(zh, `${pCtx} (${loc(zh, patLoc.line, patLoc.col)}): expected ${marks} marks, got ${rawPat.length}.`, `${pCtx}（${loc(zh, patLoc.line, patLoc.col)}）：期望 ${marks} 个刻度，实际为 ${rawPat.length} 个。`);
      const pat = rawPat.map((mn, m) => {
        if (mn.value < 0n || mn.value > spanBig) fail(zh, `${pCtx}[${m}] (${loc(zh, mn.line, mn.col)}): ${mn.value} out of range [0, ${span}].`, `${pCtx}[${m}]（${loc(zh, mn.line, mn.col)}）：${mn.value} 超出范围 [0, ${span}]。`);
        return Number(mn.value);
      });
      if (pat[0] !== 0) fail(zh, `${pCtx}[0] (${loc(zh, rawPat[0].line, rawPat[0].col)}): first mark must be 0, got ${pat[0]}.`, `${pCtx}[0]（${loc(zh, rawPat[0].line, rawPat[0].col)}）：首个刻度必须为 0，实际为 ${pat[0]}。`);
      for (let m = 1; m < marks; m++) {
        if (pat[m] < pat[m - 1]) fail(zh, `${pCtx}[${m}] (${loc(zh, rawPat[m].line, rawPat[m].col)}): marks must be nondecreasing (${pat[m]} after ${pat[m - 1]}).`, `${pCtx}[${m}]（${loc(zh, rawPat[m].line, rawPat[m].col)}）：刻度必须非递减（${pat[m - 1]} 之后出现 ${pat[m]}）。`);
      }
      if (pat[marks - 1] === span) {
        if (pat[1] === 0) fail(zh, `${pCtx}[1] (${loc(zh, rawPat[1].line, rawPat[1].col)}): full-span row needs unique 0 endpoint.`, `${pCtx}[1]（${loc(zh, rawPat[1].line, rawPat[1].col)}）：满跨度模式的起点 0 必须唯一。`);
        if (pat[marks - 2] === span) fail(zh, `${pCtx}[${marks - 2}] (${loc(zh, rawPat[marks - 2].line, rawPat[marks - 2].col)}): full-span row needs unique ${span} endpoint.`, `${pCtx}[${marks - 2}]（${loc(zh, rawPat[marks - 2].line, rawPat[marks - 2].col)}）：满跨度模式的终点 ${span} 必须唯一。`);
      }
      return { pattern: pat, weight };
    });
    return { marks, span, patterns };
  }

  root.Golomb = { verify };
})(globalThis);
