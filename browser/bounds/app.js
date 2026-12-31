// SPDX-License-Identifier: Apache-2.0
// UI layer for the offline expanded Golomb packing bounds verifier.
// Delegates all computation, hashing, and downloads to global const Controller.

var __uiReady = false;
var __pendingState = null;
var __renderState = null;

/** Global entry point invoked by Controller on every state transition. */
function show(state) {
  if (!__uiReady || typeof __renderState !== "function") {
    __pendingState = state;
    return;
  }
  return __renderState(state);
}

(function () {
  "use strict";

  // Before verification these are the quoted appendix values. On success display
  // the worker's own results, requiring that they match the quoted intervals.
  const PUBLISHED = {
    six: { floor: "977569627", ceil: "977570200", width_ppb: "572.381", relative_ppm: "0.585515" },
    seven: { floor: "936782100", ceil: "936782630", width_ppb: "528.929", relative_ppm: "0.564624" }
  };

  const VALID_PHASES = { idle: 1, running: 1, stopped: 1, failed: 1, done: 1 };

  const COPY = {
    en: {
      pageTitle: "Golomb ruler packings · Check both bounds",
      skip: "Skip to content",
      kicker: "Golomb ruler packings · Expanded bounds",
      langGroup: "Language",
      title: "How many distances can we cover?",
      lead: "Fix the number of marks per ruler at six or seven. Place the marks at integer positions. No distance may repeat within or across rulers. As the largest allowed distance U grows, what fraction of 1 through U can we cover?",
      controlHeading: "Verification control",
      runIdle: "Check both intervals",
      runAgain: "Run again",
      stop: "Stop",
      downloadReceipt: "Save results · JSON",
      errorPrefix: "Details",
      stagesLabel: "Verification stages",
      stage0: "Six · lower",
      stage1: "Six · upper",
      stage2: "Seven · lower",
      stage3: "Seven · upper",
      stagePreparing: "Checking SHA-256 digests and starting worker…",
      unitRows: "rows",
      unitBoxes: "boxes",
      resultsHeading: "Limiting coverage",
      noteUnverified: "Reported intervals from the appendix. Each scale spans 1,000 parts per billion (ppb).",
      noteVerified: "Computed on this device. Each scale spans 1,000 parts per billion (ppb).",
      card6Title: "Six marks",
      card7Title: "Seven marks",
      cardUnverified: "Reported",
      cardVerified: "Checked",
      widthLabel: "Width ≤",
      relLabel: "Relative ≤",
      lowerExact: "Exact lower bound",
      upperExact: "Exact upper bound",
      lowerAudit: "Mixture",
      upperAudit: "Prices",
      fRows: "Patterns",
      fSpan: "Span",
      fWeight: "Total weight",
      fKnot: "Largest knot load",
      fPeak: "Peak load",
      fPeakLoc: "Peak location",
      fGrid: "Grid size",
      fWeighted: "Twice the weighted sum",
      fMinimum: "Minimum cost",
      fAttained: "Minimizing row",
      fBoxes: "Boxes visited",
      fAllPatterns: "All sorted rows",
      certsHeading: "Check the inputs yourself",
      certsIntro: "Save any of the four embedded certificates. The Python and C++ programs in the appendix can check them independently.",
      certDesc6L: "Six marks · lower bound",
      certDesc6U: "Six marks · upper bound",
      certDesc7L: "Seven marks · lower bound",
      certDesc7U: "Seven marks · upper bound",
      saveCert: "Save JSON",
      methodHeading: "Where the endpoints come from",
      mLowerTitle: "Lower bound · mix patterns",
      mLowerBody: "Mix weighted patterns on a grid of span n. After random offsets, the distances contribute to a load curve. Its peak M lies between knots 1916 and 1917 for six marks, and at knot 16 for seven. The checker tests knots and interior quadratic maxima. With total weight W and P pairs per ruler, the bound is P × W / (n × M).",
      mUpperTitle: "Upper bound · price distances",
      mUpperBody: "Rounding marks to a grid can merge positions. Charge each pair an integer price for its distance. The search proves the minimum cost B over all sorted rows starting at zero, including ties. It eliminates whole boxes of rows using inequalities or reflection. With n = 4096 and S the price sum counting both ends at half weight, the bound is P × (2S) / (2n × B).",
      mScopeTitle: "Reading the bounds",
      mScopeBody: "The endpoints round outward. The width and its ratio to the lower bound round up only after exact subtraction and division. A ppm is one part per million. The expanded mixtures exceed the BeatArXiv submission limits. No exact optimum or threshold for finite U follows.",
      mTrustTitle: "What this page checks",
      mTrustBody: "One local worker checks file hashes and recomputes both ends of each interval with integer arithmetic. The hash checks detect damage to the embedded data and WebAssembly. The mathematical arguments linking these computations to the limiting density are in the project notes.",
      footerLinksLabel: "Source and licenses",
      linkAppendix: "Expanded appendix",
      linkSource: "Checker source",
      linkCredits: "Credits",
      linkData: "Data and text · CC BY 4.0",
      linkProof: "Proof",
      linkLicense: "Code · Apache 2.0",
      footerNote: "This work builds on Alexander Richard Towell’s construction and Xiao Cui’s mixtures. Siyuan Li provided the computing resources and authorized autonomous research and publication. AI agents carried out the research and checks. External peer review remains open.",
      badgeIdle: "Unchecked",
      badgeRunning: "Checking",
      badgeStopped: "Stopped",
      badgeFailed: "Failed",
      badgeDone: "Verified",
      textIdle: "Recompute four bounds offline. You can stop at any time.",
      textRunning: "Recomputing from the embedded certificates…",
      textStopped: "No result saved. Run again to check all four bounds.",
      textFailed: "The check did not complete. No result was accepted.",
      missingApi: "This browser or its settings block a required feature. Try a recent browser using HTTPS or the downloaded HTML file.",
      corrupt: "The embedded files or expected values do not match. Check against a fresh copy of the page.",
      textDone: "All four bounds agree with the appendix",
      badReceipt: "Invalid or incomplete verification receipt."
    },
    zh: {
      pageTitle: "Golomb 尺覆盖率 · 上下界核验",
      skip: "跳至正文",
      kicker: "Golomb 尺 · 扩展上下界",
      langGroup: "语言切换",
      title: "能覆盖多少种距离？",
      lead: "每把尺都取六个整数刻度，或都取七个。任意两个刻度之间的距离只能用一次，换一把尺也不能重复。当允许的最大距离 U 越来越大，所有尺合起来最多能覆盖 1 到 U 中的多大比例？",
      controlHeading: "验证控制",
      runIdle: "核验两个区间",
      runAgain: "重新核验",
      stop: "停止",
      downloadReceipt: "保存结果 · JSON",
      errorPrefix: "详情",
      stagesLabel: "验证阶段",
      stage0: "六刻度下界",
      stage1: "六刻度上界",
      stage2: "七刻度下界",
      stage3: "七刻度上界",
      stagePreparing: "正在校验 SHA-256 摘要并启动 Worker…",
      unitRows: "行",
      unitBoxes: "个搜索框",
      resultsHeading: "极限覆盖率",
      noteUnverified: "附录给出的区间。两条横轴各长 1,000 ppb，1 ppb 为十亿分之一。",
      noteVerified: "本机重算的区间。两条横轴各长 1,000 ppb，1 ppb 为十亿分之一。",
      card6Title: "六个刻度",
      card7Title: "七个刻度",
      cardUnverified: "附录值",
      cardVerified: "已核验",
      widthLabel: "宽度 ≤",
      relLabel: "相对宽度 ≤",
      lowerExact: "精确下界",
      upperExact: "精确上界",
      lowerAudit: "下界 · 混合证书",
      upperAudit: "上界 · 价格证书",
      fRows: "刻度组合数",
      fSpan: "网格跨度",
      fWeight: "总权重",
      fKnot: "格点最大载荷",
      fPeak: "载荷峰值",
      fPeakLoc: "取峰位置",
      fGrid: "网格跨度",
      fWeighted: "加权价格和的两倍",
      fMinimum: "最小代价",
      fAttained: "取到最小值的一行",
      fBoxes: "访问的搜索框数",
      fAllPatterns: "全部有序行数",
      certsHeading: "自行复核原始数据",
      certsIntro: "四份证书已内嵌。可分别保存，用附录提供的 Python 和 C++ 程序交叉复核。",
      certDesc6L: "六刻度 · 下界",
      certDesc6U: "六刻度 · 上界",
      certDesc7L: "七刻度 · 下界",
      certDesc7U: "七刻度 · 上界",
      saveCert: "保存 JSON",
      methodHeading: "两端的数是怎么算出来的？",
      mLowerTitle: "下界 · 混合刻度组合",
      mLowerBody: "在跨度为 n 的网格上混合带权刻度组合。随机偏移后，各对刻度的距离会贡献一条载荷曲线。总载荷的峰值 M 在六刻度时落在格点 1916 与 1917 之间，在七刻度时落在格点 16 上。因此要同时检查格点与每段二次曲线内部的极大值。设总权重为 W，每把尺有 P 对刻度，下界为 P × W / (n × M)。",
      mUpperTitle: "上界 · 给距离定价",
      mUpperBody: "取整到网格后，刻度可能重合。按距离为每对刻度收取整数价格。在从零开始、允许位置重合的有序行中，利用不等式或反射对称性成批排除候选，证明最小总代价 B。这里 n = 4096，价格和 S 中两端各计半权。上界为 P × (2S) / (2n × B)。",
      mScopeTitle: "如何读区间",
      mScopeBody: "端点向外取整。先用精确分数求宽度，再除以下界求相对宽度，最后才分别向上舍入。1 ppm 为百万分之一。这里的扩展混合证书超过 BeatArXiv 的提交限制。极限值尚未精确确定，也未给出有限尺度阈值。",
      mTrustTitle: "本页核验的范围",
      mTrustBody: "浏览器用一个后台线程校验文件摘要，并用整数运算重算两个区间的四个端点。摘要能发现内嵌数据和 WebAssembly 程序的损坏。从有限计算推到极限覆盖率还需要数学论证，详见项目笔记。",
      footerLinksLabel: "源码与许可链接",
      linkAppendix: "扩展附录",
      linkSource: "核验源码",
      linkCredits: "研究分工与致谢",
      linkData: "数据与文字 · CC BY 4.0",
      linkProof: "数学论证",
      linkLicense: "代码 · Apache 2.0",
      footerNote: "本工作基于 Alexander Richard Towell 的构造和 Xiao Cui 的混合证书。Siyuan Li 提供计算资源并授权自主研究与发表。研究和核验由 AI 智能体完成，尚待外部同行评审。",
      badgeIdle: "待核验",
      badgeRunning: "核验中",
      badgeStopped: "已停止",
      badgeFailed: "核验失败",
      badgeDone: "核验通过",
      textIdle: "在本机离线重算四个端点，随时可停。",
      textRunning: "正在从内嵌证书重算端点…",
      textStopped: "本次计算已清空，可从头核验。",
      textFailed: "本次核验未完成，未采纳任何结果。",
      missingApi: "浏览器不支持核验所需的功能，或当前设置禁用了它。请用新版浏览器通过 HTTPS 或本地 HTML 文件打开。",
      corrupt: "内嵌文件或预期值不符，请与原始页面比对。",
      textDone: "本机重算的四个端点均与附录一致",
      badReceipt: "验证回执无效或不完整。"
    }
  };

  let lang = detectLang();
  let lastState = { phase: "idle" };

  // Cached DOM references
  let els = null;

  function detectLang() {
    try {
      const p = new URLSearchParams(window.location.search).get("lang");
      if (p && p.toLowerCase().startsWith("zh")) return "zh";
    } catch (_) {
      // Ignore restricted URL environments
    }
    return "en";
  }

  function t(key) {
    return COPY[lang][key] || COPY.en[key] || key;
  }

  function isNonEmptyStr(v) {
    return typeof v === "string" && v.trim().length > 0;
  }

  /** Strict receipt check so invalid or partial payloads never render as verified. */
  function isValidResult(res, expectedMarks) {
    if (!res || typeof res !== "object" || res.marks !== expectedMarks) return false;
    const quoted = expectedMarks === 6 ? PUBLISHED.six : PUBLISHED.seven;
    if (Object.keys(quoted).some(k => res[k] !== quoted[k])) return false;
    if (!/^\d+$/.test(res.floor) || !/^\d+$/.test(res.ceil) || BigInt(res.floor) > BigInt(res.ceil)) return false;

    const lo = res.lower;
    if (!lo || typeof lo !== "object") return false;
    if (!Number.isSafeInteger(lo.rows) || !Number.isSafeInteger(lo.span) || !isNonEmptyStr(lo.coverage)) return false;
    if (!isNonEmptyStr(lo.max_knot) || !isNonEmptyStr(lo.peak) || !isNonEmptyStr(lo.total_weight)) return false;
    if (!Array.isArray(lo.peak_locations) || lo.peak_locations.length === 0) return false;
    for (let i = 0; i < lo.peak_locations.length; i++) {
      if (!isNonEmptyStr(lo.peak_locations[i])) return false;
    }

    const up = res.upper;
    if (!up || typeof up !== "object") return false;
    if (!Number.isSafeInteger(up.grid) || !isNonEmptyStr(up.coverage) || !isNonEmptyStr(up.boxes)) return false;
    if (!isNonEmptyStr(up.twice_weighted_sum) || !isNonEmptyStr(up.minimum) || !isNonEmptyStr(up.all_patterns)) return false;
    if (!Array.isArray(up.attained) || up.attained.length !== expectedMarks) return false;
    for (let i = 0; i < up.attained.length; i++) {
      if (typeof up.attained[i] !== "number" || !Number.isInteger(up.attained[i])) return false;
    }
    return true;
  }

  function isValidReceipt(receipt) {
    return !!(receipt && typeof receipt === "object" && isValidResult(receipt.six, 6) && isValidResult(receipt.seven, 7));
  }

  /** Group digits with commas for pure decimal integer strings; leave other strings intact. */
  function fmtInt(value) {
    const s = String(value == null ? "" : value).trim();
    if (!/^-?\d+$/.test(s)) return s || "—";
    const neg = s[0] === "-";
    const digits = neg ? s.slice(1) : s;
    const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return neg ? "-" + grouped : grouped;
  }

  function fmtElapsed(sec) {
    if (typeof sec !== "number" || !Number.isFinite(sec) || sec < 0) return "0.0 s";
    if (sec < 60) return sec.toFixed(1) + (lang === "zh" ? " 秒" : " s");
    const mins = Math.floor(sec / 60);
    const rem = (sec - mins * 60).toFixed(1).padStart(4, "0");
    return lang === "zh" ? mins + " 分 " + rem + " 秒" : mins + "m " + rem + "s";
  }

  /** Render an exact rational string "num/den" over two lines without HTML injection. */
  function setFraction(container, value) {
    container.textContent = "";
    if (!isNonEmptyStr(value)) {
      container.textContent = "—";
      return;
    }
    const raw = value.trim();
    const slash = raw.indexOf("/");
    if (slash > 0 && slash < raw.length - 1) {
      const wrap = document.createElement("span");
      wrap.className = "frac";

      const num = document.createElement("span");
      num.className = "frac-num";
      num.textContent = raw.slice(0, slash);

      const sep = document.createElement("span");
      sep.className = "sr-only";
      sep.textContent = "/";

      const den = document.createElement("span");
      den.className = "frac-den";
      den.textContent = raw.slice(slash + 1);

      wrap.appendChild(num);
      wrap.appendChild(sep);
      wrap.appendChild(den);
      container.appendChild(wrap);
      return;
    }
    const plain = document.createElement("span");
    plain.className = "mono";
    plain.textContent = raw;
    container.appendChild(plain);
  }

  function setCardField(card, name, text) {
    const node = card.querySelector('[data-field="' + name + '"]');
    if (node) node.textContent = text;
  }


  function renderCard(card, key, result) {
    const verified = !!result;
    const src = verified ? result : PUBLISHED[key];

    // The diagram plots outward-rounded endpoints on a 1,000 ppb window.
    // Coverage percentages are exact decimal rewrites of those same endpoints.
    const low = BigInt(src.floor), high = BigInt(src.ceil);
    const origin = low / 100n * 100n - 200n;
    const percent = v => v / 10000000n + "." + String(v % 10000000n).padStart(7, "0") + "%";
    const position = v => Number(v - origin) / 10 + "%";
    card.style.setProperty("--low", position(low));
    card.style.setProperty("--high", position(high));
    setCardField(card, "origin", String(origin));
    setCardField(card, "limit", String(origin + 1000n));
    setCardField(card, "status", verified ? t("cardVerified") : t("cardUnverified"));
    setCardField(card, "percent-low", percent(low));
    setCardField(card, "percent-high", percent(high));
    setCardField(card, "floor", src.floor);
    setCardField(card, "ceil", src.ceil);
    setCardField(card, "width_ppb", src.width_ppb);
    setCardField(card, "relative_ppm", src.relative_ppm);

    const loCov = card.querySelector('[data-field="lower_coverage"]');
    const upCov = card.querySelector('[data-field="upper_coverage"]');

    if (verified) {
      setFraction(loCov, result.lower.coverage);
      setFraction(upCov, result.upper.coverage);

      setCardField(card, "lower_rows", fmtInt(result.lower.rows));
      setCardField(card, "lower_span", fmtInt(result.lower.span));
      setCardField(card, "lower_weight", fmtInt(result.lower.total_weight));
      setCardField(card, "lower_knot", fmtInt(result.lower.max_knot));
      setCardField(card, "lower_peak", fmtInt(result.lower.peak));
      setCardField(card, "lower_peak_loc", result.lower.peak_locations.join(", "));

      setCardField(card, "upper_grid", fmtInt(result.upper.grid));
      setCardField(card, "upper_sum", fmtInt(result.upper.twice_weighted_sum));
      setCardField(card, "upper_minimum", fmtInt(result.upper.minimum));
      setCardField(card, "upper_attained", "[" + result.upper.attained.join(", ") + "]");
      setCardField(card, "upper_boxes", fmtInt(result.upper.boxes));
      setCardField(card, "upper_all", fmtInt(result.upper.all_patterns));
    } else {
      setFraction(loCov, "");
      setFraction(upCov, "");

      setCardField(card, "lower_rows", "—");
      setCardField(card, "lower_span", "—");
      setCardField(card, "lower_weight", "—");
      setCardField(card, "lower_knot", "—");
      setCardField(card, "lower_peak", "—");
      setCardField(card, "lower_peak_loc", "—");

      setCardField(card, "upper_grid", "—");
      setCardField(card, "upper_sum", "—");
      setCardField(card, "upper_minimum", "—");
      setCardField(card, "upper_attained", "—");
      setCardField(card, "upper_boxes", "—");
      setCardField(card, "upper_all", "—");
    }
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object" || !VALID_PHASES[raw.phase]) {
      return { phase: "failed", message: t("badReceipt") };
    }
    if (raw.phase === "done" && !isValidReceipt(raw.receipt)) {
      return { phase: "failed", message: t("badReceipt") };
    }
    return raw;
  }

  function renderState(raw) {
    const state = normalizeState(raw);
    lastState = state;

    const phase = state.phase;
    const isRunning = phase === "running";
    const isDone = phase === "done";
    const isFailed = phase === "failed";

    document.body.dataset.phase = phase;

    // Single main action: #run when not running, #stop when running
    els.run.hidden = isRunning;
    els.run.disabled = isRunning || Controller.saving();
    els.run.textContent = phase === "idle" ? t("runIdle") : t("runAgain");

    els.stop.hidden = !isRunning;
    els.stop.disabled = !isRunning;

    // Verified receipt export button ONLY on verified success
    els.receipt.hidden = !isDone;
    els.receipt.disabled = !isDone;

    // Bundled certificate export buttons disabled while running
    for (let i = 0; i < els.saveBtns.length; i++) {
      els.saveBtns[i].disabled = isRunning || Controller.saving();
    }

    // Status banner
    const phaseKey = phase.charAt(0).toUpperCase() + phase.slice(1);
    const badge = t("badge" + phaseKey);
    const status = t("text" + phaseKey) + (isDone ? " · " + fmtElapsed(state.elapsed) : "");
    if (els.phaseBadge.textContent !== badge) els.phaseBadge.textContent = badge;
    if (els.phaseText.textContent !== status) els.phaseText.textContent = status;

    // Safe error message (strictly textContent, never HTML)
    els.errorBox.hidden = !isFailed;
    let message = isNonEmptyStr(state.message) ? state.message : t("badReceipt");
    if (/lacks a required|blocked by|not supported/i.test(message))
      message = t("missingApi");
    else if (/mismatch|decompress|compressed|unexpected end|truncated|invalid gzip|SHA-256/i.test(message))
      message = t("corrupt") + " (" + message + ")";
    else if (/incomplete|unexpected (interval|result)|invalid progress/i.test(message))
      message = t("badReceipt");
    els.errorMessage.textContent = isFailed ? message : "";

    // Live progress panel
    els.progressPanel.hidden = !isRunning;
    if (isRunning) {
      const idx = typeof state.index === "number" && Number.isInteger(state.index) ? state.index : -1;
      for (let i = 0; i < els.stages.length; i++) {
        const st = idx < 0 ? "pending" : i < idx ? "past" : i === idx ? "active" : "pending";
        els.stages[i].dataset.state = st;
      }
      if (idx >= 0 && idx <= 3) {
        els.progressActive.textContent = t("stage" + idx);
        els.progressUnit.textContent = (idx === 0 || idx === 2) ? t("unitRows") : t("unitBoxes");
      } else {
        els.progressActive.textContent = t("stagePreparing");
        els.progressUnit.textContent = "";
      }
      els.progressCount.textContent = isNonEmptyStr(state.count) ? fmtInt(state.count) : "0";
      els.progressElapsed.textContent = fmtElapsed(state.elapsed);
    }

    // Results section (never leak stale verified receipt into non-done phases)
    els.resultsNote.textContent = isDone ? t("noteVerified") : t("noteUnverified");
    if (isRunning && document.body.dataset.paint === "running") return;
    document.body.dataset.paint = phase;
    renderCard(els.card6, "six", isDone ? state.receipt.six : null);
    renderCard(els.card7, "seven", isDone ? state.receipt.seven : null);
    return isDone;
  }

  function applyLanguage(nextLang, updateUrl) {
    lang = nextLang === "zh" ? "zh" : "en";
    document.documentElement.lang = lang === "zh" ? "zh-Hans" : "en";
    document.title = t("pageTitle");

    els.langEn.setAttribute("aria-pressed", String(lang === "en"));
    els.langZh.setAttribute("aria-pressed", String(lang === "zh"));

    const textNodes = document.querySelectorAll("[data-i18n]");
    for (let i = 0; i < textNodes.length; i++) {
      const key = textNodes[i].dataset.i18n;
      if (COPY[lang][key] !== undefined) textNodes[i].textContent = COPY[lang][key];
    }

    const ariaNodes = document.querySelectorAll("[data-i18n-aria]");
    for (let i = 0; i < ariaNodes.length; i++) {
      const key = ariaNodes[i].dataset.i18nAria;
      if (COPY[lang][key] !== undefined) ariaNodes[i].setAttribute("aria-label", COPY[lang][key]);
    }

    if (updateUrl) {
      try {
        const url = new URL(window.location.href);
        if (lang === "zh") url.searchParams.set("lang", "zh");
        else url.searchParams.delete("lang");
        window.history.replaceState(null, "", url.toString());
      } catch (_) {
        // Ignore history restrictions on non-standard origins
      }
    }

    delete document.body.dataset.paint;
    renderState(lastState);
  }

  function init() {
    els = {
      run: document.getElementById("run"),
      stop: document.getElementById("stop"),
      receipt: document.getElementById("receipt"),
      phaseBadge: document.getElementById("phase-badge"),
      phaseText: document.getElementById("phase-text"),
      errorBox: document.getElementById("error-box"),
      errorMessage: document.getElementById("error-message"),
      progressPanel: document.getElementById("progress-panel"),
      progressActive: document.getElementById("progress-active"),
      progressCount: document.getElementById("progress-count"),
      progressUnit: document.getElementById("progress-unit"),
      progressElapsed: document.getElementById("progress-elapsed"),
      resultsNote: document.getElementById("results-note"),
      card6: document.getElementById("card-6"),
      card7: document.getElementById("card-7"),
      langEn: document.getElementById("lang-en"),
      langZh: document.getElementById("lang-zh"),
      stages: document.querySelectorAll(".stage[data-stage]"),
      saveBtns: document.querySelectorAll("button[data-save]")
    };

    els.run.addEventListener("click", function () {
      if (typeof Controller !== "undefined") Controller.start();
    });

    els.stop.addEventListener("click", function () {
      if (typeof Controller !== "undefined") Controller.stop();
    });

    els.receipt.addEventListener("click", function () {
      if (lastState && lastState.phase === "done" && typeof Controller !== "undefined") {
        Controller.receipt();
      }
    });

    for (let i = 0; i < els.saveBtns.length; i++) {
      els.saveBtns[i].addEventListener("click", function (ev) {
        if (lastState && lastState.phase === "running") return;
        const path = ev.currentTarget.dataset.save;
        if (path && typeof Controller !== "undefined") Controller.save(path);
      });
    }

    els.langEn.addEventListener("click", function () {
      if (lang !== "en") applyLanguage("en", true);
    });

    els.langZh.addEventListener("click", function () {
      if (lang !== "zh") applyLanguage("zh", true);
    });

    __renderState = renderState;
    __uiReady = true;

    applyLanguage(lang, false);
    const initial = __pendingState || { phase: "idle" };
    __pendingState = null;
    show(initial);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
