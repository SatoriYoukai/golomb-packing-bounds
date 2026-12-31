(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var MAX_JSON_BYTES = 1048576;
  var PAGE_SIZE = 25;
  var EXAMPLE_JSON = '{"marks":6,"span":2,"patterns":[{"pattern":[0,1,1,1,1,2],"weight":1}]}';
  var PROOF_URL = 'https://github.com/beatarxiv/beatarxiv/blob/c1cbeef96cafa7d02f9193cd6c6af884e6ba817e/papers/golomb-ruler-packing-density-t6/README.md#why-the-certificate-works';

  var STRINGS = {
    en: {
      docTitle: 'Golomb ruler packing — Exact lower-bound verifier',
      skipLink: 'Skip to main content',
      langGroupLabel: 'Language',
      controlBarLabel: 'Witness selection',
      summaryAria: 'Certificate readout',
      pageTitle: 'Golomb ruler packing',
      introP1: "Place t marks at integer positions on each ruler. Every pair must measure a distance from 1 to U, with no repeats within or across rulers. As U grows, what fraction of this range can we cover?",
      presetT6: '6 marks',
      presetT7: '7 marks',
      presetExample: 'Worked example',
      toggleJson: "Check your JSON",
      descT6: "Six marks · 15 distances per ruler",
      descT7: "Seven marks · 21 distances per ruler",
      descExample: "One row · a peak between grid points",
      descCustom: "Your JSON certificate",
      statusVerified: "Verified lower bound on limiting coverage",
      statusInvalid: 'Invalid witness',
      statusDirty: "Recheck your changes",
      dirtySummaryNote: 'The JSON editor has unverified edits. Click “Verify JSON” to recompute exact values and plots, or “Reset” to restore the active preset.',
      dirtySectionNote: 'Plots and tables are hidden while unverified edits are pending. Click “Verify JSON” in the editor above to recompute.',
      errorTitle: 'Verification failed',
      ppbUnit: "ppb",
      decimalPrefix: '≈ ',
      exactFracLabel: "CS / (ND) =",
      metaMarks: 'Marks t',
      metaPairs: 'Pairs C = t(t−1)/2',
      metaSpan: 'Span N',
      metaPatterns: 'Patterns (full-span)',
      metaMass: 'Total weight S',
      exactPeakLabel: 'Peak load D',
      metaBytes: 'JSON size',
      exactArgmaxLabel: 'Peak position u = k + x',
      peakInterior: "interior peak",
      peakLeftKnot: 'left knot (x = 0)',
      peakRightKnot: 'right knot (x = 1)',
      secCurveTitle: 'Load curve',
      unverifiedCurve: 'No verified witness is active. Fix the JSON input or choose a preset above to inspect the load curve.',
      scaleGroupLabel: 'Vertical scale',
      scaleFull: '0 – 1',
      scaleTop: "Top 1%",
      globalCurveAria: 'Global normalized load curve Q(u) divided by peak D over 0 to N',
      globalHint: 'Click or drag along [0, N] to pick an interval [k, k + 1].',
      axisXGlobal: 'Grid gap u = d / M',
      axisYNorm: 'Normalized load Q(u) / D',
      ceilingLabel: '1 (peak D)',
      peakMarkerLabel: 'Peak u = ',
      clippedNote: 'Values below 0.99 clipped to axis',
      lblIntervalK: 'Interval k',
      prevIntervalAria: 'Previous interval',
      nextIntervalAria: 'Next interval',
      sliderAria: 'Select interval k',
      jumpPeak: 'Global peak',
      jumpInterior: "Largest interior rise",
      jumpMin: 'Lowest load',
      noInteriorBump: 'No interval has a strict interior maximum (0 < s < 2q)',
      hLocalPlot: "On the selected interval",
      localCurveAria: 'Local interval quadratic load curve Q_k(x) compared with linear chord',
      localLegend: "The dashed line joins the endpoints. The solid curve includes the effect of sorting the outer offsets.",
      hLocalAlgebra: 'Exact interval parameters',
      thIntQty: 'Quantity',
      thIntVal: 'Exact value',
      intLRow: 'Knot loads L_{k}, L_{k+1}',
      intARow: 'Link weights A_{k}, A_{k+1}',
      intQSRow: "q = A_{k+1} − A_{k}, s = L_{k+1} − L_{k} + q",
      intCritRow: "Is 0 < s < 2q?",
      intMaxRow: 'Local max Q_{k}(x*)',
      intRatioRow: 'Ratio Q_{k}(x*) / D',
      doubledTag: ' (×2 endpoint)',
      yesInteriorShort: 'Yes, x* = ',
      noInteriorShort: 'No (endpoint), x* = ',
      globalPeakYes: ' — attains global peak D',
      btnFilterByK: 'Show contributors for gap k = ',
      secPatternTitle: 'Pattern ruler',
      unverifiedPattern: 'No verified witness is active. Fix the JSON input or choose a preset above to inspect ruler patterns.',
      prevPatternAria: 'Previous pattern',
      nextPatternAria: 'Next pattern',
      lblPatJump: 'Pattern #',
      btnGo: 'Go',
      btnClearGapHl: 'Clear selection',
      rulerAria: 'Selected grid pattern plotted on a ruler from 0 to N',
      rulerHint: 'Select a difference below to highlight its marks and arcs.',
      rulerHlPrefix: 'Selected difference d = ',
      lblGapChips: 'Differences d = b_{j} − b_{i}',
      gapChipsAria: 'Pattern differences',
      rulerMetaWeight: 'Weight r_{b}: ',
      rulerMetaShare: 'Mass share r_{b} / S: ',
      rulerMetaSpan: 'Span: ',
      rulerMetaType: '',
      rulerFullNote: "This row reaches N. Each pair linking an endpoint to an interior mark counts toward A.",
      rulerShortNote: "This row stops short of N. It has no endpoint links to count toward A.",
      readoutPairs: "Index pairs (from 0)  ",
      readoutLoad: "Added to L_{d}  ",
      readoutShare: "Share of L_{d}  ",
      readoutLink: "Added to A_{d}  ",
      btnGapToCurve: 'Jump to gap d = ',
      summaryContributors: 'Show contributors & pattern list',
      lblPatFilter: 'Filter',
      optFilterAll: 'All patterns',
      optFilterFull: 'Full-span only',
      optFilterShort: 'Short-span only',
      optFilterGapK: 'Touches gap k',
      optFilterGapK1: 'Touches gap k + 1',
      lblPatSort: 'Order',
      optSortIndex: 'Input order',
      optSortWeight: 'Weight (descending)',
      optSortSpan: 'Span (descending)',
      lblPatSearch: 'Search (# or mark)',
      searchPlaceholder: 'e.g. #1 or 240',
      btnPrev: 'Prev',
      btnNext: 'Next',
      thPIdx: '#',
      thPMarks: 'Pattern marks',
      thPWeight: 'Weight',
      thPSpan: 'Span',
      thPType: 'Type',
      typeFull: 'Full-span',
      typeShort: 'Short-span',
      showingPatterns: function (shown, total, all) {
        return 'Showing ' + shown + ' of ' + total + ' matching patterns (' + all + ' total)';
      },
      noPatternsMatch: 'No patterns match the current filter.',
      summaryDecomp: 'Difference contribution table',
      thDGap: 'Gap d',
      thDPairs: "Indices (from 0)",
      thDMult: 'Count',
      thDLoad: 'Contribution to L_{d}',
      thDShare: 'Share of L_{d}',
      thDLink: 'Contribution to A_{d}',
      thDInspect: 'Curve',
      inspectBtn: 'Inspect',
      doubledBadge: ' (×2)',
      summaryAllPairs: 'All pairwise differences (i < j)',
      thAPPair: 'Pair (i, j)',
      thAPMarks: '(b_{i}, b_{j})',
      thAPDiff: 'Gap b_{j} − b_{i}',
      thAPRole: 'Role in L and A',
      roleStandard: 'Adds r_{b} to L_{d}',
      roleZero: "Equal marks add twice the weight to L_{0}.",
      roleFullSpanPair: "The outer pair adds twice the weight to L_{N}.",
      roleEndpointLink: "An endpoint link adds the weight to both L_{d} and A_{d}.",
      btnVerify: 'Verify JSON',
      btnUpload: "Open JSON file",
      btnDownload: 'Download JSON',
      btnReset: 'Reset',
      lblJsonEditor: 'Witness JSON source',
      bytesFmt: function (b) {
        return formatIntGrouped(b) + ' B / 1,048,576 B';
      },
      errNoVerifier: 'Exact verifier (globalThis.Golomb.verify) is not loaded.',
      errNoWitness: 'Embedded witness data is unavailable in globalThis.witnesses.',
      errFileTooBig: 'Uploaded file exceeds the 1 MiB (1,048,576 bytes) limit.',
      errInvalidUtf8: 'Uploaded file contains invalid UTF-8 byte sequences.',
      errUtf8Bom: 'Uploaded file begins with a UTF-8 BOM (EF BB BF); JSON must not start with a BOM.',
      errFileRead: 'Could not read the selected file.',
      secProofTitle: 'Why the bound holds',
      proofP1: "Let P_{t}(U) be the greatest number of distances that can be covered. A certificate lists weighted rows on a grid of span N. In a row of weight r, each pair with gap j adds r to L_{j}. Double L_{0} and L_{N} once. In a row spanning N, every link from an endpoint to an interior mark also adds r to A_{j} at its gap j. Count every pair, even when marks coincide.",
      proofP2: "Set M = ⌊U/N⌋. Multiply each grid mark by M and add an independent, uniform integer from 0 through M − 1. For a row spanning N, assign the larger outer offset to the left end so the span stays at most U. Give each ordered draw weight Mr/(DM^{t}). For 0 < d < NM, write d/M = k + x with 0 ≤ x < 1. Independent differences give the linear terms. Sorting the outer offsets gives the quadratic correction. Thus the load at d before dropping collisions is Q_{k}(x)/D ≤ 1. At d = NM the actual load is half of L_{N}/D.",
      proofP3: "For this fixed certificate, draws with repeated marks or distances cost O(1) total weight. The remaining distance sets form a fractional matching of weight MS/D − O(1), where S is the sum of row weights. Two distinct distances impose two independent constraints after fixing the pairs and signs. The weight through both distances is O(1/M). Kahn’s matching theorem (1996, Theorem 1.5) therefore gives disjoint sets retaining a fraction 1 − o(1) of the matching weight. Each covers C = t(t − 1)/2 distances.",
      proofP4: "The load integrates to CS. On each unit interval the linear part contributes the mean of its endpoint values. The quadratic parts sum to (A_{N} − A_{0})/6 = 0. This gives the area interpretation in the graph.",
      hScopeBox: "What this checks",
      scopeItems: [
        "Only the lower certificate is checked. The argument is asymptotic and gives no threshold for a finite distance limit U.",
        "Neither optimality nor an upper bound is certified here.",
        "A score in parts per billion (ppb) is the exact lower bound multiplied by one billion and rounded down. Differences compare these integer scores."
      ],
      hAttrBox: "Sources and credits",
      attrItems: [
        {"text": "Siyuan Li provided the computing resources and authorized autonomous research and publication. AI agents using OpenAI Codex selected the problems, coordinated the project, implemented and ran the searches, checked the results and prepared the submissions.", "linkText": "", "url": ""},
        {"text": "The search builds on ", "linkText": "Alexander Richard Towell · #189", "url": "https://github.com/beatarxiv/beatarxiv/pull/189"},
        {"text": "Starting certificate for seven marks · ", "linkText": "Xiao Cui · #231", "url": "https://github.com/beatarxiv/beatarxiv/pull/231"},
        {"text": "Six marks and conic optimization · ", "linkText": "Xiao Cui · #232", "url": "https://github.com/beatarxiv/beatarxiv/pull/232"},
        {"text": "The explanation and example adapt Towell’s BeatArXiv notes under ", "linkText": "CC BY 4.0", "url": "https://creativecommons.org/licenses/by/4.0/"},
        {"text": "This JavaScript checker is independent. BeatArXiv licenses its Python checkers under ", "linkText": "Apache-2.0", "url": "https://github.com/beatarxiv/beatarxiv/blob/c1cbeef96cafa7d02f9193cd6c6af884e6ba817e/LICENSING.md"}
      ],
      footerLeft: "This page computes locally and works offline.",
      footerLinkText: "Read the full argument at BeatArXiv ↗",
      hoverFmt: function (k, normMax) {
        return 'Interval [' + k + ', ' + (k + 1) + '] · local max / D ≈ ' + normMax.toFixed(6);
      },
      localAxisX: function (k) {
        return 'u = ' + k + ' + x  (x ∈ [0, 1])';
      },
      rulerTitleFmt: function (idx, pat) {
        return 'Pattern #' + idx + '  [' + pat.join(', ') + ']';
      }
    },
    zh: {
      docTitle: "Golomb 尺的距离覆盖 · 下界核验",
      skipLink: '跳转到主要内容',
      langGroupLabel: '语言切换',
      controlBarLabel: '见证选择',
      summaryAria: '证书读数',
      pageTitle: "Golomb 尺的距离覆盖",
      introP1: "每把尺上有 t 个整数刻度。任意两个刻度之间的距离都要在 1 到 U 之间。同一把尺上、不同尺之间，距离都不能重复。随着 U 增大，最多能覆盖这些距离的多大比例？",
      presetT6: '6 刻度',
      presetT7: '7 刻度',
      presetExample: "手算示例",
      toggleJson: "核验自己的 JSON",
      descT6: "六个刻度，每把尺量出 15 个距离",
      descT7: "七个刻度，每把尺量出 21 个距离",
      descExample: "单行算例，峰值出现在两个格点之间",
      descCustom: "自选 JSON 证书",
      statusVerified: "极限覆盖率下界已核验",
      statusInvalid: "证书未通过核验",
      statusDirty: "修改后请重新核验",
      dirtySummaryNote: 'JSON 编辑器中存在未验证的修改。请点击“验证 JSON”重新计算精确数值与图形，或点击“恢复”回到当前预设。',
      dirtySectionNote: '存在未验证修改时，为避免误导已隐藏旧曲线与表格。请在上方点击“验证 JSON”重新计算。',
      errorTitle: '验证失败',
      ppbUnit: "ppb",
      decimalPrefix: '≈ ',
      exactFracLabel: "CS / (ND) =",
      metaMarks: '刻度数 t',
      metaPairs: '差值对数 C = t(t−1)/2',
      metaSpan: '跨度 N',
      metaPatterns: '模式数（满跨度）',
      metaMass: '总权重 S',
      exactPeakLabel: '峰值负载 D',
      metaBytes: 'JSON 体积',
      exactArgmaxLabel: '峰值位置 u = k + x',
      peakInterior: "区间内部的峰值",
      peakLeftKnot: '左节点 (x = 0)',
      peakRightKnot: '右节点 (x = 1)',
      secCurveTitle: '负载曲线',
      unverifiedCurve: '当前无已验证见证。请修正 JSON 或在上方选择预设以检视负载曲线。',
      scaleGroupLabel: '纵轴缩放',
      scaleFull: '0 – 1',
      scaleTop: '顶部 1%',
      globalCurveAria: '全局归一化负载曲线 Q(u)/D，横轴从 0 到 N',
      globalHint: '沿 [0, N] 点击或拖动以选取区间 [k, k + 1]。',
      axisXGlobal: '网格间距 u = d / M',
      axisYNorm: '归一化负载 Q(u) / D',
      ceilingLabel: '1（峰值 D）',
      peakMarkerLabel: '峰值 u = ',
      clippedNote: '低于 0.99 的部分裁切至底轴',
      lblIntervalK: '区间 k',
      prevIntervalAria: '上一个区间',
      nextIntervalAria: '下一个区间',
      sliderAria: '选择区间 k',
      jumpPeak: '全局峰值',
      jumpInterior: "区间内部增幅最大处",
      jumpMin: '最低负载',
      noInteriorBump: '当前见证中不存在满足 0 < s < 2q 的严格内点极大值',
      hLocalPlot: "所选区间内的载荷",
      localCurveAria: '所选区间 [k, k+1] 的二次负载曲线 Q_k(x) 与线性弦对比',
      localLegend: "虚线连接两个端点。实线计入了外端偏移排序带来的影响。",
      hLocalAlgebra: '区间精确参数',
      thIntQty: '参数',
      thIntVal: '精确值',
      intLRow: '端点节点负载 L_{k}, L_{k+1}',
      intARow: '端点连边权重 A_{k}, A_{k+1}',
      intQSRow: "q = A_{k+1} − A_{k}，s = L_{k+1} − L_{k} + q",
      intCritRow: "是否满足 0 < s < 2q？",
      intMaxRow: '局部最大值 Q_{k}(x*)',
      intRatioRow: '比值 Q_{k}(x*) / D',
      doubledTag: '（×2 端点加倍）',
      yesInteriorShort: '成立，x* = ',
      noInteriorShort: '不成立（端点），x* = ',
      globalPeakYes: ' — 达到全局峰值 D',
      btnFilterByK: '显示贡献至间距 k = ',
      secPatternTitle: '模式刻度尺',
      unverifiedPattern: '当前无已验证见证。请修正 JSON 或在上方选择预设以查看模式刻度尺。',
      prevPatternAria: '上一个模式',
      nextPatternAria: '下一个模式',
      lblPatJump: '模式 #',
      btnGo: '跳转',
      btnClearGapHl: '清除选中',
      rulerAria: '所选网格模式在 0 到 N 刻度尺上的分布图',
      rulerHint: '点击下方任意差值即可高亮对应的刻度与连弧。',
      rulerHlPrefix: '已选差值 d = ',
      lblGapChips: '差值 d = b_{j} − b_{i}',
      gapChipsAria: '模式差值列表',
      rulerMetaWeight: '权重 r_{b}：',
      rulerMetaShare: '质量占比 r_{b} / S：',
      rulerMetaSpan: '跨度：',
      rulerMetaType: '',
      rulerFullNote: "这一行跨满网格。端点与内部刻度组成的每一对都计入 A。",
      rulerShortNote: "这一行没有到达网格最右端，对 A 没有贡献。",
      readoutPairs: "刻度编号（从 0 起）  ",
      readoutLoad: "计入 L_{d} 的权重  ",
      readoutShare: "占 L_{d} 的比例  ",
      readoutLink: "计入 A_{d} 的权重  ",
      btnGapToCurve: '在曲线中查看间距 d = ',
      summaryContributors: '展开贡献模式列表',
      lblPatFilter: '筛选',
      optFilterAll: '全部模式',
      optFilterFull: '仅满跨度',
      optFilterShort: '仅非满跨度',
      optFilterGapK: '贡献至间距 k',
      optFilterGapK1: '贡献至间距 k + 1',
      lblPatSort: '排序',
      optSortIndex: '输入顺序',
      optSortWeight: '权重（从高到低）',
      optSortSpan: '跨度（从大到小）',
      lblPatSearch: '搜索（编号或刻度）',
      searchPlaceholder: '例如 #1 或 240',
      btnPrev: '上一页',
      btnNext: '下一页',
      thPIdx: '编号',
      thPMarks: '模式刻度',
      thPWeight: '权重',
      thPSpan: '跨度',
      thPType: '类型',
      typeFull: '满跨度',
      typeShort: '非满跨度',
      showingPatterns: function (shown, total, all) {
        return '本页 ' + shown + ' 条，共匹配 ' + total + ' 条（总计 ' + all + ' 条）';
      },
      noPatternsMatch: '没有符合当前筛选条件的模式。',
      summaryDecomp: '差值贡献明细表',
      thDGap: '间距 d',
      thDPairs: "刻度编号（从 0 起）",
      thDMult: '重数',
      thDLoad: '对 L_{d} 的贡献',
      thDShare: '占总 L_{d}',
      thDLink: '对 A_{d} 的贡献',
      thDInspect: '曲线',
      inspectBtn: '检视',
      doubledBadge: ' (×2)',
      summaryAllPairs: '全部两两差值对 (i < j)',
      thAPPair: '下标对 (i, j)',
      thAPMarks: '(b_{i}, b_{j})',
      thAPDiff: '差值 b_{j} − b_{i}',
      thAPRole: '对 L 与 A 的作用',
      roleStandard: '向 L_{d} 累加 r_{b}',
      roleZero: "刻度重合时，L_{0} 计入两倍权重。",
      roleFullSpanPair: "两个外端对应的 L_{N} 计入两倍权重。",
      roleEndpointLink: "外端与内部刻度配对时，L_{d} 和 A_{d} 各计入一次权重。",
      btnVerify: "核验 JSON",
      btnUpload: "打开 JSON 文件",
      btnDownload: '下载 JSON',
      btnReset: "还原",
      lblJsonEditor: '见证 JSON 源码',
      bytesFmt: function (b) {
        return formatIntGrouped(b) + ' B / 1,048,576 B';
      },
      errNoVerifier: '未检测到精确验证器（globalThis.Golomb.verify）。',
      errNoWitness: 'globalThis.witnesses 中未包含该内置见证数据。',
      errFileTooBig: '所选文件超过 1 MiB（1,048,576 字节）上限。',
      errInvalidUtf8: '所选文件包含非法的 UTF-8 字节序列。',
      errUtf8Bom: '所选文件以 UTF-8 BOM（EF BB BF）开头；JSON 不能包含 BOM。',
      errFileRead: '无法读取所选文件。',
      secProofTitle: '下界为何成立',
      proofP1: "用 P_{t}(U) 表示最多能覆盖的距离个数。证书中的每一行都是跨度为 N 的网格上的一个模板。设行权重为 r，每对刻度的差为 j，就给 L_{j} 加 r。统计完后把 L_{0} 和 L_{N} 各加倍一次。对末刻度为 N 的行，每个端点与内部刻度的组合还给相应的 A_{j} 加 r。即使模板上刻度重合，各对也要分别计数。",
      proofP2: "取 M = ⌊U/N⌋，将每个网格刻度乘 M，再独立、均匀地加上 0 到 M − 1 之间的随机整数。若模板两端为 0 和 N，把两个外端偏移量中较大的放在左端，保证跨度不超过 U。给每次有序抽样分配权重 Mr/(DM^{t})。当 0 < d < NM 时，写 d/M = k + x，其中 0 ≤ x < 1。独立偏移给出线性项，外端偏移排序带来二次修正，因此剔除冲突前，距离 d 的载荷为 Q_{k}(x)/D ≤ 1。距离 NM 的实际载荷只有 L_{N}/D 的一半。",
      proofP3: "固定证书后，剔除刻度重合或距离重复的样本只损失 O(1) 的总权重。剩下的距离集合构成分数匹配，总权重为 MS/D − O(1)，其中 S 为所有行的权重之和。指定刻度对和符号后，两个不同距离给出两个独立约束，同时经过这两个距离的总权重为 O(1/M)。于是 Kahn 的匹配定理（1996 年，定理 1.5）给出互不相交的距离集合，其个数至少为分数匹配总权重的 1 − o(1) 倍。每个集合覆盖 C = t(t − 1)/2 个距离。",
      proofP4: "整条载荷曲线下的面积为 CS。每个单位区间中，线性部分的积分是两端载荷的平均值。二次修正项的积分求和后为 (A_{N} − A_{0})/6 = 0。因此图中的面积比例恰好等于上式下界。",
      hScopeBox: "核验范围",
      scopeItems: [
        "本页只核验渐近下界证书，无法从中读出对某个有限 U 的保证。",
        "本页不检验上界，也不主张结果最优。",
        "ppb 表示十亿分之一。将精确下界乘以十亿后向下取整，得到整数分数。提高值是两个整数分数之差。"
      ],
      hAttrBox: "工作分工与来源",
      attrItems: [
        {"text": "李思源提供了计算资源，授权 AI 智能体自主开展研究并发表成果。AI 智能体使用 OpenAI Codex 选定研究问题、协调项目、编写并运行搜索程序、核验结果并准备提交材料。", "linkText": "", "url": ""},
        {"text": "搜索沿用了 ", "linkText": "Alexander Richard Towell · #189", "url": "https://github.com/beatarxiv/beatarxiv/pull/189"},
        {"text": "七刻度起始证书来自 ", "linkText": "Xiao Cui · #231", "url": "https://github.com/beatarxiv/beatarxiv/pull/231"},
        {"text": "六刻度起始证书和锥优化方法来自 ", "linkText": "Xiao Cui · #232", "url": "https://github.com/beatarxiv/beatarxiv/pull/232"},
        {"text": "原理说明和算例改编自 Towell 的 BeatArXiv 文档，依据 ", "linkText": "CC BY 4.0", "url": "https://creativecommons.org/licenses/by/4.0/"},
        {"text": "本页用 JavaScript 独立实现。BeatArXiv 的 Python 核验脚本采用 ", "linkText": "Apache-2.0", "url": "https://github.com/beatarxiv/beatarxiv/blob/c1cbeef96cafa7d02f9193cd6c6af884e6ba817e/LICENSING.md"}
      ],
      footerLeft: "所有计算都在本机完成，可离线使用。",
      footerLinkText: "在 BeatArXiv 查看完整论证 ↗",
      hoverFmt: function (k, normMax) {
        return '区间 [' + k + ', ' + (k + 1) + '] · 局部最大值 / D ≈ ' + normMax.toFixed(6);
      },
      localAxisX: function (k) {
        return 'u = ' + k + ' + x  (x ∈ [0, 1])';
      },
      rulerTitleFmt: function (idx, pat) {
        return '模式 #' + idx + '  [' + pat.join(', ') + ']';
      }
    }
  };

  /* ---------- Exact BigInt & Rational Utilities ---------- */

  function absBig(x) {
    return x < 0n ? -x : x;
  }

  function gcdBig(a, b) {
    a = absBig(a);
    b = absBig(b);
    while (b !== 0n) {
      var t = a % b;
      a = b;
      b = t;
    }
    return a;
  }

  function reduceFrac(n, d) {
    if (d === 0n) return { n: 0n, d: 1n };
    if (d < 0n) {
      n = -n;
      d = -d;
    }
    if (n === 0n) return { n: 0n, d: 1n };
    var g = gcdBig(n, d);
    return { n: n / g, d: d / g };
  }

  function cmpFrac(a, b) {
    var lhs = a.n * b.d;
    var rhs = b.n * a.d;
    if (lhs < rhs) return -1;
    if (lhs > rhs) return 1;
    return 0;
  }

  function subFrac(a, b) {
    return reduceFrac(a.n * b.d - b.n * a.d, a.d * b.d);
  }

  function divFrac(a, b) {
    return reduceFrac(a.n * b.d, a.d * b.n);
  }

  function fracToNumber(f) {
    if (!f || f.n === 0n || f.d === 0n) return 0;
    var neg = (f.n < 0n) !== (f.d < 0n);
    var a = absBig(f.n);
    var b = absBig(f.d);
    var aBits = a.toString(2).length;
    var bBits = b.toString(2).length;
    var shift = 52 + bBits - aBits;
    var q;
    if (shift >= 0) {
      q = (a << BigInt(shift)) / b;
    } else {
      q = a / (b << BigInt(-shift));
    }
    var val = Number(q) * Math.pow(2, -shift);
    return neg ? -val : val;
  }

  function fracToTruncatedDecimal(f, digits) {
    if (!f || f.d === 0n) return '0';
    var neg = f.n < 0n;
    var a = absBig(f.n);
    var b = f.d;
    var whole = a / b;
    var rem = a % b;
    var pow10 = 10n ** BigInt(digits);
    var fracPart = (rem * pow10) / b;
    var fracStr = fracPart.toString().padStart(digits, '0');
    return (neg ? '-' : '') + whole.toString() + '.' + fracStr;
  }

  function formatFrac(f) {
    if (!f) return '—';
    if (f.d === 1n) return f.n.toString();
    return f.n.toString() + ' / ' + f.d.toString();
  }

  function formatIntGrouped(n) {
    var s = String(n);
    var neg = s.startsWith('-');
    if (neg) s = s.slice(1);
    var out = s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return neg ? '-' + out : out;
  }

  function utf8ByteLength(str) {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(str).length;
    }
    var bytes = 0;
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 0x80) bytes += 1;
      else if (c < 0x800) bytes += 2;
      else if (c >= 0xd800 && c <= 0xdbff) {
        bytes += 4;
        i++;
      } else bytes += 3;
    }
    return bytes;
  }

  /* ---------- Exact Mathematical Helpers on Verified Witness ---------- */

  function mapGet(map, k) {
    if (!map) return 0n;
    var v = map.get(k);
    return v === undefined ? 0n : v;
  }

  function analyzeInterval(res, k) {
    var Lk = mapGet(res.L, k);
    var Lk1 = mapGet(res.L, k + 1);
    var Ak = mapGet(res.A, k);
    var Ak1 = mapGet(res.A, k + 1);
    var q = Ak1 - Ak;
    var s = Lk1 - Lk + q;

    var hasInteriorMax = q > 0n && s > 0n && s < 2n * q;
    var xStar, localMax, maxType;
    if (hasInteriorMax) {
      xStar = reduceFrac(s, 2n * q);
      localMax = reduceFrac(Lk * 4n * q + s * s, 4n * q);
      maxType = 'interior';
    } else if (Lk > Lk1) {
      xStar = { n: 0n, d: 1n };
      localMax = { n: Lk, d: 1n };
      maxType = 'left';
    } else if (Lk1 > Lk) {
      xStar = { n: 1n, d: 1n };
      localMax = { n: Lk1, d: 1n };
      maxType = 'right';
    } else {
      xStar = { n: 0n, d: 1n };
      localMax = { n: Lk, d: 1n };
      maxType = 'both';
    }

    var hasInteriorMin = q < 0n && s < 0n && s > 2n * q;
    var localMin;
    if (hasInteriorMin) {
      localMin = reduceFrac(Lk * 4n * q + s * s, 4n * q);
    } else {
      localMin = { n: Lk <= Lk1 ? Lk : Lk1, d: 1n };
    }

    var chordMax = Lk >= Lk1 ? Lk : Lk1;
    var interiorExcess = hasInteriorMax
      ? subFrac(localMax, { n: chordMax, d: 1n })
      : { n: 0n, d: 1n };
    var ratioToPeak = divFrac(localMax, res.peak);
    var isGlobalPeak = cmpFrac(localMax, res.peak) === 0;

    return {
      k: k,
      Lk: Lk,
      Lk1: Lk1,
      Ak: Ak,
      Ak1: Ak1,
      q: q,
      s: s,
      hasInteriorMax: hasInteriorMax,
      hasInteriorMin: hasInteriorMin,
      xStar: xStar,
      localMax: localMax,
      localMin: localMin,
      interiorExcess: interiorExcess,
      ratioToPeak: ratioToPeak,
      isGlobalPeak: isGlobalPeak,
      maxType: maxType
    };
  }

  function evalQNorm(info, x, peakD) {
    // Evaluate Q_k(x)/D cleanly in floating point for plotting using normalized coefficients
    var l0 = fracToNumber(divFrac({ n: info.Lk, d: 1n }, peakD));
    var l1 = fracToNumber(divFrac({ n: info.Lk1, d: 1n }, peakD));
    var qn = fracToNumber(divFrac({ n: info.q, d: 1n }, peakD));
    return (1 - x) * l0 + x * l1 + x * (1 - x) * qn;
  }

  // Extra navigation targets, independent of the certificate's peak search.
  function computeSpecialIntervals(r) {
    let bestInteriorK = null, bestRise = {n:0n, d:1n}, minK = 0;
    let minimum = {n:mapGet(r.L,0), d:1n};
    const n = r.span;
    for (let j = 1; j <= n && minimum.n > 0n; j++) {
      const v = mapGet(r.L,j);
      if (v < minimum.n) {
        minimum = {n:v,d:1n};
        minK = Math.min(j,n-1);
      }
    }
    for (const [j, links] of r.A) {
      // A concave interval can improve on its higher endpoint by
      // min(s,2q-s)^2/(4q). Maximize this excess for the interior button.
      const q = links-mapGet(r.A,j-1);
      if (q > 0n) {
        const s = mapGet(r.L,j)-mapGet(r.L,j-1)+q;
        if (s > 0n && s < 2n*q) {
          const z = s < q ? s : 2n*q-s;
          const rise = {n:z*z,d:4n*q};
          if (cmpFrac(rise,bestRise) > 0) {
            bestRise = rise;
            bestInteriorK = j-1;
          }
        }
      }
      // An interior minimum needs q < 0, so its left link count is positive.
      if (minimum.n > 0n && j < n && links > mapGet(r.A,j+1)) {
        const info = analyzeInterval(r,j);
        if (cmpFrac(info.localMin, minimum) < 0) {
          minimum = info.localMin;
          minK = j;
        }
      }
    }
    return {peakK:r.k, bestInteriorK, minK};
  }

  function buildPatternIndex(res) {
    var N = res.span;
    var list = new Array(res.patterns.length);
    var fullCount = 0;
    for (var idx = 0; idx < res.patterns.length; idx++) {
      var row = res.patterns[idx];
      var p = row.pattern;
      var span = p[p.length - 1];
      var isFull = span === N;
      if (isFull) fullCount++;
      var gaps = new Set();
      for (var i = 0; i < p.length; i++) {
        for (var j = i + 1; j < p.length; j++) {
          gaps.add(p[j] - p[i]);
        }
      }
      list[idx] = {
        idx: idx,
        num: idx + 1,
        pattern: p,
        weight: row.weight,
        span: span,
        isFull: isFull,
        gaps: gaps,
        marksText: p.join(', ')
      };
    }
    return { items: list, fullCount: fullCount };
  }

  function decomposePattern(res, item) {
    var p = item.pattern;
    var w = item.weight;
    var N = res.span;
    var isFull = item.isFull;
    var pairs = [];
    var byGap = new Map();

    function ensureGap(d) {
      var entry = byGap.get(d);
      if (!entry) {
        entry = {
          gap: d,
          pairs: [],
          mult: 0,
          rawLoad: 0n,
          effLoad: 0n,
          doubled: d === 0 || d === N,
          linkCount: 0,
          linkWeight: 0n
        };
        byGap.set(d, entry);
      }
      return entry;
    }

    for (var i = 0; i < p.length; i++) {
      for (var j = i + 1; j < p.length; j++) {
        var d = p[j] - p[i];
        var isOuterFull = isFull && i === 0 && j === p.length - 1;
        var isEndpointLink = isFull && ((i === 0 && j > 0 && j < p.length - 1) || (j === p.length - 1 && i > 0 && i < p.length - 1));
        pairs.push({
          i: i,
          j: j,
          bi: p[i],
          bj: p[j],
          gap: d,
          isOuterFull: isOuterFull,
          isEndpointLink: isEndpointLink
        });
        var g = ensureGap(d);
        g.pairs.push([i, j]);
        g.mult += 1;
        g.rawLoad += w;
      }
    }

    if (isFull) {
      for (var m = 1; m < p.length - 1; m++) {
        var a = p[m];
        var g1 = ensureGap(a);
        g1.linkCount += 1;
        g1.linkWeight += w;
        var g2 = ensureGap(N - a);
        g2.linkCount += 1;
        g2.linkWeight += w;
      }
    }

    var gapsArr = Array.from(byGap.values());
    gapsArr.sort(function (a, b) {
      return a.gap - b.gap;
    });
    for (var q = 0; q < gapsArr.length; q++) {
      var ge = gapsArr[q];
      ge.effLoad = ge.doubled ? ge.rawLoad * 2n : ge.rawLoad;
      var totalLd = mapGet(res.L, ge.gap);
      ge.shareOfL = totalLd > 0n ? fracToNumber(reduceFrac(ge.effLoad, totalLd)) : 0;
    }

    return { pairs: pairs, gaps: gapsArr };
  }

  /* ---------- Pure-DOM Helpers ---------- */

  function svgEl(tag, attrs, text) {
    var node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      var keys = Object.keys(attrs);
      for (var i = 0; i < keys.length; i++) {
        node.setAttribute(keys[i], String(attrs[keys[i]]));
      }
    }
    if (text !== undefined) {
      node.textContent = String(text);
    }
    return node;
  }

  function clearNode(node) {
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = String(text);
    return node;
  }

  // Pure-DOM rich math text renderer: parses static _{...} and ^{...} tokens into nested Text/<sub>/<sup> nodes.
  // Never interpolates markup; never called on untrusted JSON or verifier error messages.
  function parseRichFragment(str, parent) {
    var i = 0;
    var buf = '';
    function flush() {
      if (buf.length > 0) {
        parent.appendChild(document.createTextNode(buf));
        buf = '';
      }
    }
    while (i < str.length) {
      var ch = str.charAt(i);
      if ((ch === '_' || ch === '^') && str.charAt(i + 1) === '{') {
        var depth = 1;
        var j = i + 2;
        while (j < str.length && depth > 0) {
          if (str.charAt(j) === '{') depth++;
          else if (str.charAt(j) === '}') depth--;
          j++;
        }
        if (depth === 0) {
          flush();
          var tag = ch === '_' ? 'sub' : 'sup';
          var subNode = document.createElement(tag);
          parseRichFragment(str.slice(i + 2, j - 1), subNode);
          parent.appendChild(subNode);
          i = j;
          continue;
        }
      }
      buf += ch;
      i++;
    }
    flush();
  }

  function setRichText(node, str) {
    clearNode(node);
    parseRichFragment(str, node);
  }

  function richEl(tag, className, str) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    setRichText(node, str);
    return node;
  }

  /* ---------- Application State ---------- */

  var state = {
    lang: 'en',
    activePreset: 't6', // 't6' | 't7' | 'example' | 'custom'
    editorOpen: false,
    editorText: '',
    verifiedText: null,
    status: 'unverified', // 'unverified' | 'verified' | 'invalid'
    dirty: false,
    errorMessage: '',
    uploadErrorKey: null,
    result: null,
    special: null,
    patternIndex: null,
    selectedK: 0,
    scaleMode: 'full', // 'full' | 'top'
    selectedPatternIdx: 0,
    highlightedGap: null,
    filterMode: 'all',
    sortMode: 'index',
    searchQuery: '',
    page: 1,
    filteredItems: [],
    isDraggingCurve: false
  };

  var dom = {};

  function t() {
    return STRINGS[state.lang];
  }

  function isDisplayableVerified() {
    return state.status === 'verified' && !state.dirty && state.result !== null;
  }

  function setEditorOpen(open) {
    state.editorOpen = Boolean(open);
    if (dom.secEditor) {
      if (state.editorOpen) dom.secEditor.classList.remove('hidden');
      else dom.secEditor.classList.add('hidden');
    }
    if (dom.btnToggleJson) {
      dom.btnToggleJson.setAttribute('aria-expanded', String(state.editorOpen));
    }
  }

  function getPresetText(preset) {
    var w = globalThis.witnesses;
    if (preset === 't6') {
      return w && typeof w[6] === 'string' ? w[6] : null;
    }
    if (preset === 't7') {
      return w && typeof w[7] === 'string' ? w[7] : null;
    }
    if (preset === 'example') {
      return EXAMPLE_JSON;
    }
    return null;
  }

  /* ---------- Core Verification Flow ---------- */

  function verifyText(text, preserveSelection) {
    state.editorText = text;
    state.uploadErrorKey = null;
    if (dom.jsonEditor && dom.jsonEditor.value !== text) {
      dom.jsonEditor.value = text;
    }
    updateByteCounter();

    if (!globalThis.Golomb || typeof globalThis.Golomb.verify !== 'function') {
      setInvalidState(t().errNoVerifier, 'errNoVerifier');
      return false;
    }

    var res;
    try {
      res = globalThis.Golomb.verify(text, state.lang);
    } catch (err) {
      var msg = err && err.message ? String(err.message) : String(err);
      setInvalidState(msg, null);
      return false;
    }

    state.result = res;
    state.verifiedText = text;
    state.status = 'verified';
    state.dirty = false;
    state.errorMessage = '';
    state.special = computeSpecialIntervals(res);
    state.patternIndex = buildPatternIndex(res);

    if (!preserveSelection) {
      state.selectedK = res.k;
      state.selectedPatternIdx = illustrativeRow(res);
      state.highlightedGap = null;
      state.filterMode = 'all';
      state.searchQuery = '';
      state.page = 1;
      if (dom.patternFilter) dom.patternFilter.value = 'all';
      if (dom.patternSearch) dom.patternSearch.value = '';
    } else {
      if (state.selectedK >= res.span) state.selectedK = res.k;
      if (state.selectedPatternIdx >= res.patterns.length) state.selectedPatternIdx = 0;
    }

    recomputeFilteredPatterns();
    renderAll();
    return true;
  }

  function setInvalidState(message, uploadErrorKey) {
    state.result = null;
    state.special = null;
    state.patternIndex = null;
    state.filteredItems = [];
    state.verifiedText = null;
    state.status = 'invalid';
    state.dirty = false;
    state.errorMessage = message;
    state.uploadErrorKey = uploadErrorKey || null;
    renderAll();
  }

  function loadPreset(preset) {
    state.activePreset = preset;
    var text = getPresetText(preset);
    if (text === null) {
      state.editorText = '';
      if (dom.jsonEditor) dom.jsonEditor.value = '';
      updateByteCounter();
      setInvalidState(t().errNoWitness, 'errNoWitness');
      return;
    }
    verifyText(text, false);
  }

  /* ---------- Filtering & Pagination ---------- */

  function recomputeFilteredPatterns() {
    if (!state.patternIndex || !state.result) {
      state.filteredItems = [];
      return;
    }
    var items = state.patternIndex.items;
    var mode = state.filterMode;
    var k = state.selectedK;
    var q = state.searchQuery.trim().toLowerCase();
    var qNum = q.startsWith('#') ? q.slice(1) : q;

    var out = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (mode === 'full' && !it.isFull) continue;
      if (mode === 'short' && it.isFull) continue;
      if (mode === 'gap-k' && !it.gaps.has(k)) continue;
      if (mode === 'gap-k1' && !it.gaps.has(k + 1)) continue;
      if (q.length > 0) {
        var matchIdx = String(it.num) === qNum;
        var matchMark = false;
        for (var m = 0; m < it.pattern.length; m++) {
          if (String(it.pattern[m]).indexOf(qNum) !== -1) {
            matchMark = true;
            break;
          }
        }
        if (!matchIdx && !matchMark && it.marksText.indexOf(q) === -1) continue;
      }
      out.push(it);
    }

    if (state.sortMode === 'weight-desc') {
      out.sort(function (a, b) {
        if (a.weight > b.weight) return -1;
        if (a.weight < b.weight) return 1;
        return a.idx - b.idx;
      });
    } else if (state.sortMode === 'span-desc') {
      out.sort(function (a, b) {
        if (b.span !== a.span) return b.span - a.span;
        if (a.weight > b.weight) return -1;
        if (a.weight < b.weight) return 1;
        return a.idx - b.idx;
      });
    }

    state.filteredItems = out;
    var totalPages = Math.max(1, Math.ceil(out.length / PAGE_SIZE));
    if (state.page > totalPages) state.page = totalPages;
    if (state.page < 1) state.page = 1;
  }

  /* ---------- Render Functions ---------- */

  function renderStaticCopy() {
    var s = t();
    document.documentElement.lang = state.lang === 'zh' ? 'zh-Hans' : 'en';
    document.title = s.docTitle;

    dom.skipLink.textContent = s.skipLink;
    dom.langGroup.setAttribute('aria-label', s.langGroupLabel);
    dom.btnLangEn.setAttribute('aria-pressed', String(state.lang === 'en'));
    dom.btnLangZh.setAttribute('aria-pressed', String(state.lang === 'zh'));
    dom.pageTitle.textContent = s.pageTitle;
    setRichText(dom.introP1, s.introP1);

    dom.controlBar.setAttribute('aria-label', s.controlBarLabel);
    dom.presetT6.textContent = s.presetT6;
    dom.presetT7.textContent = s.presetT7;
    dom.presetExample.textContent = s.presetExample;
    dom.btnToggleJson.textContent = s.toggleJson;

    dom.secSummary.setAttribute('aria-label', s.summaryAria);
    dom.errorTitle.textContent = s.errorTitle;
    dom.editorErrorTitle.textContent = s.errorTitle;
    setRichText(dom.lblPpb, s.ppbUnit);
    dom.lblExactFrac.textContent = s.exactFracLabel;
    dom.lblMetaMarks.textContent = s.metaMarks;
    dom.lblMetaPairs.textContent = s.metaPairs;
    dom.lblMetaSpan.textContent = s.metaSpan;
    dom.lblMetaPatterns.textContent = s.metaPatterns;
    dom.lblMetaMass.textContent = s.metaMass;
    dom.lblExactPeak.textContent = s.exactPeakLabel;
    dom.lblMetaBytes.textContent = s.metaBytes;
    dom.lblExactArgmax.textContent = s.exactArgmaxLabel;

    dom.hCurve.textContent = s.secCurveTitle;
    dom.scaleGroup.setAttribute('aria-label', s.scaleGroupLabel);
    dom.btnScaleFull.textContent = s.scaleFull;
    dom.btnScaleTop.textContent = s.scaleTop;
    dom.globalCurveSvg.setAttribute('aria-label', s.globalCurveAria);
    dom.globalCurveHint.textContent = s.globalHint;
    dom.lblIntervalK.textContent = s.lblIntervalK;
    dom.btnKPrev.setAttribute('aria-label', s.prevIntervalAria);
    dom.btnKNext.setAttribute('aria-label', s.nextIntervalAria);
    dom.lblIntervalSlider.textContent = s.sliderAria;
    dom.btnJumpPeak.textContent = s.jumpPeak;
    dom.btnJumpInterior.textContent = s.jumpInterior;
    dom.btnJumpMin.textContent = s.jumpMin;
    dom.hLocalPlot.textContent = s.hLocalPlot;
    dom.localCurveSvg.setAttribute('aria-label', s.localCurveAria);
    setRichText(dom.localLegend, s.localLegend);
    dom.hLocalAlgebra.textContent = s.hLocalAlgebra;
    dom.thIntQty.textContent = s.thIntQty;
    dom.thIntVal.textContent = s.thIntVal;

    dom.hPattern.textContent = s.secPatternTitle;
    dom.btnPatPrev.setAttribute('aria-label', s.prevPatternAria);
    dom.btnPatNext.setAttribute('aria-label', s.nextPatternAria);
    dom.lblPatJump.textContent = s.lblPatJump;
    dom.btnPatJump.textContent = s.btnGo;
    dom.btnClearGapHl.textContent = s.btnClearGapHl;
    byId('show-json-row').textContent = state.lang === 'zh' ? '在 JSON 里查看本行' : 'Find this row in JSON';
    byId('template-note').textContent = state.lang === 'zh' ?
      '每行是一组网格刻度。这里允许刻度重复。实际构造尺子时会加入随机偏移，并剔除冲突。' :
      'Grid rows are templates. Marks can coincide here. The construction adds random offsets and discards collisions.';
    dom.rulerSvg.setAttribute('aria-label', s.rulerAria);
    dom.rulerHint.textContent = s.rulerHint;
    setRichText(dom.lblGapChips, s.lblGapChips);
    dom.gapChips.setAttribute('aria-label', s.gapChipsAria);
    dom.summaryContributors.textContent = s.summaryContributors;
    dom.lblPatFilter.textContent = s.lblPatFilter;
    dom.optFilterAll.textContent = s.optFilterAll;
    dom.optFilterFull.textContent = s.optFilterFull;
    dom.optFilterShort.textContent = s.optFilterShort;
    dom.optFilterGapK.textContent = s.optFilterGapK;
    dom.optFilterGapK1.textContent = s.optFilterGapK1;
    dom.lblPatSort.textContent = s.lblPatSort;
    dom.optSortIndex.textContent = s.optSortIndex;
    dom.optSortWeight.textContent = s.optSortWeight;
    dom.optSortSpan.textContent = s.optSortSpan;
    dom.lblPatSearch.textContent = s.lblPatSearch;
    dom.patternSearch.setAttribute('placeholder', s.searchPlaceholder);
    dom.btnPagePrev.textContent = s.btnPrev;
    dom.btnPageNext.textContent = s.btnNext;
    dom.thPIdx.textContent = s.thPIdx;
    dom.thPMarks.textContent = s.thPMarks;
    dom.thPWeight.textContent = s.thPWeight;
    dom.thPSpan.textContent = s.thPSpan;
    dom.thPType.textContent = s.thPType;

    dom.summaryDecomp.textContent = s.summaryDecomp;
    dom.thDGap.textContent = s.thDGap;
    dom.thDPairs.textContent = s.thDPairs;
    dom.thDMult.textContent = s.thDMult;
    setRichText(dom.thDLoad, s.thDLoad);
    setRichText(dom.thDShare, s.thDShare);
    setRichText(dom.thDLink, s.thDLink);
    dom.thDInspect.textContent = s.thDInspect;

    dom.summaryAllPairs.textContent = s.summaryAllPairs;
    dom.thApPair.textContent = s.thAPPair;
    setRichText(dom.thApMarks, s.thAPMarks);
    setRichText(dom.thApDiff, s.thAPDiff);
    dom.thApRole.textContent = s.thAPRole;

    dom.btnVerify.textContent = s.btnVerify;
    dom.btnUpload.textContent = s.btnUpload;
    dom.btnDownload.textContent = s.btnDownload;
    dom.btnReset.textContent = s.btnReset;
    dom.lblJsonEditor.textContent = s.lblJsonEditor;

    dom.hProof.textContent = s.secProofTitle;
    setRichText(dom.proofP1, s.proofP1);
    setRichText(dom.proofP2, s.proofP2);
    setRichText(dom.proofP3, s.proofP3);
    setRichText(dom.proofP4, s.proofP4);
    dom.hScopeBox.textContent = s.hScopeBox;
    dom.hAttrBox.textContent = s.hAttrBox;

    clearNode(dom.scopeList);
    for (var i = 0; i < s.scopeItems.length; i++) {
      dom.scopeList.appendChild(richEl('li', '', s.scopeItems[i]));
    }

    clearNode(dom.attrList);
    for (var j = 0; j < s.attrItems.length; j++) {
      var ai = s.attrItems[j];
      var li = el('li');
      li.appendChild(document.createTextNode(ai.text));
      if (ai.url) {
        var a = document.createElement('a');
        a.setAttribute('href', ai.url);
        a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener noreferrer');
        a.textContent = ai.linkText;
        li.appendChild(a);
      }
      dom.attrList.appendChild(li);
    }

    dom.footerLeft.textContent = s.footerLeft;
    dom.footerLink.textContent = s.footerLinkText;
  }

  function updateByteCounter() {
    var bytes = utf8ByteLength(state.editorText);
    var formatted = t().bytesFmt(bytes);
    if (dom.editorMeta) dom.editorMeta.textContent = formatted;
    if (dom.valBytes) dom.valBytes.textContent = formatIntGrouped(bytes) + ' B';
  }

  // Reference scores are historical metadata. Neither the mathematical
  // checker nor the plotted data use them as inputs.
  const baseline = {
    6: {ppb:977566073, file:'2018cx_conic_977566073.json'},
    7: {ppb:936758657, file:'2018cx_grid_768.json'}
  };
  const pin = 'c1cbeef96cafa7d02f9193cd6c6af884e6ba817e';
  const upstream = 'https://github.com/beatarxiv/beatarxiv/';
  const byId = id => document.getElementById(id);

  function renderComparison() {
    const r = state.result, zh = state.lang === 'zh';
    const valid = r && !state.dirty && state.status === 'verified';
    const embedded = valid && state.activePreset === 't'+r.marks &&
      state.verifiedText === globalThis.witnesses[r.marks];
    byId('prior').hidden = !embedded;
    byId('save-certificate').hidden = !embedded;
    byId('preview').hidden = !valid;
    if (!embedded) return;
    const prior = baseline[r.marks];
    const gain = r.score-prior.ppb;
    const dir = 'papers/golomb-ruler-packing-density-t' + r.marks + '/';
    byId('delta').textContent = (gain > 0 ? '+' : '') + formatIntGrouped(gain) + ' ppb';
    byId('compared').textContent = zh ? '，对照 ' : ' vs. ';
    byId('prior-score').href = upstream + 'blob/' + pin + '/' + dir + 'submissions/' + prior.file;
    byId('prior-score').textContent = (zh ? 'Xiao Cui 的 ' : 'Xiao Cui’s ') + formatIntGrouped(prior.ppb) + '\u00a0ppb';
    byId('source-pin').href = upstream + 'blob/' + pin + '/' + dir + 'paper.json';
    byId('reference-date').textContent = zh ? '2026 年 12 月 31 日' : '31 Dec 2026';
    byId('save-certificate').textContent = zh ?
      '下载内置的 ' + r.marks + ' 刻度证书 (JSON) ↓' :
      'Download ' + r.marks + '-mark JSON ↓';
  }

  function showFraction(target, value) {
    clearNode(target);
    target.classList.toggle('stacked',value.d !== 1n);
    target.appendChild(el('span','',value.n.toString()));
    if (value.d === 1n) return;
    target.appendChild(el('span','sr-only',' / '));
    target.appendChild(el('span','',value.d.toString()));
  }

  function showPeakRule(info) {
    const zh = state.lang === 'zh', target = byId('peak-rule');
    const rule = zh ?
      '当 0 < s < 2q 时，峰值出现在 x* = s/(2q)，此时 Q_{k}(x*) = L_{k} + s^{2}/(4q)。其余情形比较两个端点即可。' :
      'If 0 < s < 2q, the maximum occurs at x* = s/(2q) and equals L_{k} + s^{2}/(4q). Otherwise take the larger endpoint value.';
    setRichText(target,rule);
    const heading = byId('h-local-plot');
    heading.textContent = (zh ? '区间内的载荷  ' : 'Load on  ') + '[' + info.k + ', ' + (info.k+1) + ']';
  }

  function highlightSourceRow() {
    if (!isDisplayableVerified()) return;
    setEditorOpen(true);
    // In any validated witness the only brace-delimited leaves are rows.
    // Match against the actual textarea, where CRLF is normalized to LF.
    const text = dom.jsonEditor.value;
    const rows = text.matchAll(/\{[^{}]*\}/g);
    let index = 0;
    for (const row of rows) {
      if (index++ !== state.selectedPatternIdx) continue;
      const start = row.index, end = start+row[0].length;
      dom.jsonEditor.focus({preventScroll:true});
      dom.jsonEditor.setSelectionRange(start,end);
      dom.jsonEditor.scrollIntoView({block:'center'});
      const style = getComputedStyle(dom.jsonEditor);
      const line = text.slice(0,start).split('\n');
      dom.jsonEditor.scrollTop = (line.length-1)*parseFloat(style.lineHeight);
      const context = document.createElement('canvas').getContext('2d');
      context.font = style.fontSize + ' ' + style.fontFamily;
      dom.jsonEditor.scrollLeft = Math.max(0,context.measureText(line.at(-1)).width-8);
      break;
    }
  }

  function saveJson(text, filename) {
    const url = URL.createObjectURL(new Blob([text], {type:'application/json'}));
    const a = document.createElement('a');
    a.download = filename;
    a.href = url;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  // Start with well-separated ticks when possible so a reader can see
  // individual marks at phone width. The original row number is preserved.
  function illustrativeRow(result) {
    let best = -1, index = 0;
    result.patterns.forEach(({pattern:b}, i) => {
      let gap = result.span;
      for (let j=1; j<b.length; j++) gap = Math.min(gap, b[j]-b[j-1]);
      if (gap > best) { index = i; best = gap; }
    });
    return index;
  }

  function previewRow(item, decomp) {
    const b = item.pattern, n = state.result.span, zh = state.lang === 'zh';
    const target = state.highlightedGap;
    const pair = (target === null ? null : decomp.pairs.find(p => p.gap === target)) ||
      decomp.pairs.find(p => p.i === 1 && p.j === b.length-2 && p.gap > 0) ||
      decomp.pairs.find(p => p.gap > 0) || decomp.pairs[0];
    const svg = byId('preview-svg'), link = byId('preview');
    clearNode(svg);
    const w = Math.max(230, Math.round(svg.getBoundingClientRect().width));
    const pad = n >= 100000 ? 28 : 20;
    const X = mark => pad + (w-2*pad)*mark/n;
    const put = (tag, attrs, text) => svg.appendChild(svgEl(tag, attrs, text));
    const ink = '#151515', muted = '#727272';
    const a = X(pair.bi), c = X(pair.bj);
    svg.setAttribute('viewBox',[0,0,w,94].join(' '));
    put('line',{x1:pad,x2:w-pad,y1:58,y2:58,stroke:'#c0c0c0','stroke-width':1});
    put('line',{x1:pad,x2:X(item.span),y1:58,y2:58,stroke:ink,'stroke-width':1.3});
    put('path',{d:'M'+a+' 53 Q'+(a+c)/2+' 0 '+c+' 53',fill:'none',stroke:ink,'stroke-width':1.4});
    const title = pair.bj + ' − ' + pair.bi + ' = ' + pair.gap;
    const labelX = Math.max(85,Math.min(w-85,(a+c)/2));
    put('text',{x:labelX,y:17,'text-anchor':'middle',fill:ink,'font-size':14,'font-family':'var(--font-mono)'},title);
    let last = -Infinity;
    for (const mark of new Set(b)) {
      const x = X(mark), active = mark === pair.bi || mark === pair.bj;
      const count = b.filter(x => x === mark).length;
      put('line',{x1:x,x2:x,y1:active?45:49,y2:63,stroke:active?ink:muted,'stroke-width':active?2:1});
      if (active) put('circle',{cx:x,cy:58,r:3.2,fill:ink});
      const label = String(mark) + (count > 1 ? '×'+count : '');
      const half = label.length*3.6;
      if (x-half > last+4) {
        put('text',{x,y:81,'text-anchor':'middle',fill:active?ink:muted,'font-size':12,
          'font-family':'var(--font-mono)'},label);
        last = x+half;
      }
    }
    link.dataset.gap = String(pair.gap);
    byId('preview-caption').textContent = zh ?
      '查看第 ' + item.num + ' 行的 ' + decomp.pairs.length + ' 对刻度 →' :
      'Explore all ' + decomp.pairs.length + ' pairs in grid row ' + item.num + ' →';
    link.setAttribute('aria-label',title + '. ' + byId('preview-caption').textContent);
  }

  function bindReaderLinks() {
    byId('show-json-row').addEventListener('click',highlightSourceRow);
    byId('save-certificate').addEventListener('click', () => {
      const r = state.result;
      if (!r || state.dirty || state.activePreset !== 't'+r.marks) return;
      saveJson(globalThis.witnesses[r.marks], 't'+r.marks+'-lower.json');
    });
    byId('preview').addEventListener('click', () => {
      if (!state.result || state.dirty) return;
      state.highlightedGap = Number(byId('preview').dataset.gap);
      renderSelectedPattern();
      byId('h-pattern').setAttribute('tabindex','-1');
      byId('h-pattern').focus({preventScroll:true});
      byId('sec-pattern').scrollIntoView({block:'start'});
    });
  }

  function renderSummary() {
    renderComparison();
    var s = t();
    byId('area-note').textContent = state.lang === 'zh' ?
      '载荷曲线 Q 下方的面积为 CS。把它除以宽 N、高 D 的长方形面积，就得到覆盖比例的下界。黑点标出了峰值。' :
      'The area under Q is CS. Dividing by the area ND of the enclosing rectangle gives the lower bound. The dot marks the peak.';
    var cleanVerified = isDisplayableVerified();

    dom.presetT6.setAttribute('aria-pressed', String(state.activePreset === 't6' && !state.dirty));
    dom.presetT7.setAttribute('aria-pressed', String(state.activePreset === 't7' && !state.dirty));
    dom.presetExample.setAttribute('aria-pressed', String(state.activePreset === 'example' && !state.dirty));

    if (state.activePreset === 't6' && !state.dirty) dom.presetDesc.textContent = s.descT6;
    else if (state.activePreset === 't7' && !state.dirty) dom.presetDesc.textContent = s.descT7;
    else if (state.activePreset === 'example' && !state.dirty) dom.presetDesc.textContent = s.descExample;
    else dom.presetDesc.textContent = s.descCustom;

    updateByteCounter();

    if (state.dirty) {
      dom.statusBadge.textContent = s.statusDirty;
      dom.statusBadge.className = 'status-text is-dirty';
      dom.verifyError.classList.add('hidden');
      dom.editorError.classList.add('hidden');
      dom.summaryDirty.textContent = s.dirtySummaryNote;
      dom.summaryDirty.classList.remove('hidden');
      dom.verifiedMetrics.classList.add('hidden');
      return;
    }

    dom.summaryDirty.classList.add('hidden');

    if (!cleanVerified) {
      dom.statusBadge.textContent = state.status === 'invalid' ? s.statusInvalid : '';
      dom.statusBadge.className = state.status === 'invalid' ? 'status-text is-invalid' : 'status-text';
      if (state.status === 'invalid') {
        dom.verifyError.classList.remove('hidden');
        dom.errorMsg.textContent = state.errorMessage;
        dom.editorError.classList.remove('hidden');
        dom.editorErrorMsg.textContent = state.errorMessage;
      } else {
        dom.verifyError.classList.add('hidden');
        dom.editorError.classList.add('hidden');
      }
      dom.verifiedMetrics.classList.add('hidden');
      return;
    }

    var res = state.result;
    dom.verifyError.classList.add('hidden');
    dom.editorError.classList.add('hidden');
    dom.verifiedMetrics.classList.remove('hidden');

    dom.statusBadge.textContent = s.statusVerified;
    dom.statusBadge.className = 'status-text';

    dom.valScore.textContent = formatIntGrouped(res.score);
    dom.valDecimal.textContent = s.decimalPrefix + fracToTruncatedDecimal({n:100n*res.coverage.n,d:res.coverage.d}, 7) + '%';
    showFraction(dom.valCoverage, res.coverage);

    dom.valMarks.textContent = String(res.marks);
    dom.valPairs.textContent = String(res.pairs);
    dom.valSpan.textContent = formatIntGrouped(res.span);
    var fullCnt = state.patternIndex ? state.patternIndex.fullCount : 0;
    dom.valPatterns.textContent = formatIntGrouped(res.patterns.length) + ' (' + formatIntGrouped(fullCnt) + ')';
    dom.valMass.textContent = res.mass.toString();
    dom.valPeak.textContent = formatFrac(res.peak);

    clearNode(dom.valArgmax);
    var uText = 'k = ' + res.k + ', x = ' + formatFrac(res.x);
    if (res.x.n > 0n && res.x.n < res.x.d) {
      uText += ' (u ≈ ' + (res.k + fracToNumber(res.x)).toFixed(6) + ')';
    } else {
      uText += ' (u = ' + (res.x.n === 0n ? res.k : res.k + 1) + ')';
    }
    dom.valArgmax.appendChild(document.createTextNode(uText + ' — '));

    var peakNote;
    if (res.x.n > 0n && res.x.n < res.x.d) peakNote = s.peakInterior;
    else if (res.x.n === 0n) peakNote = s.peakLeftKnot;
    else peakNote = s.peakRightKnot;
    dom.valArgmax.appendChild(el('span', 'peak-kind-inline', peakNote));
  }

  /* ---------- Global & Local Load Curves (kept unchanged from ui.js) ---------- */

  // Every comparison and the displayed exact values use BigInt fractions.
  // Floating-point values below are for drawing only.
  function chart(svg, height, left, right) {
    clearNode(svg);
    const width = Math.max(230, Math.round(svg.getBoundingClientRect().width));
    const edge = width - right, top = 34, base = height - 32;
    svg.setAttribute('viewBox', [0, 0, width, height].join(' '));
    svg.dataset.left = left;
    svg.dataset.right = edge;
    const ink = '#161616', muted = '#595959', rule = '#dadada';
    const X = x => left + (edge - left) * x;
    function draw(name, attrs, label) {
      const elem = svgEl(name, attrs, label);
      svg.appendChild(elem);
      return elem;
    }
    function text(x, y, value, anchor = 'start', bold = false) {
      return draw('text', {
        x, y, 'text-anchor': anchor, fill: bold ? ink : muted,
        'font-weight': bold ? 600 : 400, 'font-family': 'var(--font-sans)',
        'font-size': width < 420 ? 11 : 12
      }, value);
    }
    function line(x1, y1, x2, y2, stroke = rule, dash) {
      return draw('line', { x1, y1, x2, y2, stroke, 'stroke-dasharray': dash || 'none' });
    }
    function xTick(at, label) {
      const x = X(at);
      line(x, base, x, base + 5, muted);
      text(x, base + 20, label, 'middle');
    }
    function yTick(y, label) {
      line(left, y, edge, y, rule, y === base ? 'none' : '3 4');
      text(left - 9, y + 4, label, 'end');
    }
    return {width, top, base, left, edge, X, draw, text, line, xTick, yTick, ink, muted};
  }

  function shortFraction(f) {
    const value = formatFrac(f);
    return value.length <= 13 ? value : '≈ ' + fracToNumber(f).toPrecision(5);
  }

  // Cache the profile so navigating intervals changes only the selection.
  let lastPlot;
  function renderGlobalCurve() {
    const svg = dom.globalCurveSvg, r = state.result;
    if (!r) return;
    const n = r.span, zoom = state.scaleMode === 'top';
    const small = svg.getBoundingClientRect().width < 540;
    const width = Math.round(svg.getBoundingClientRect().width);
    const lang = state.lang, zh = lang === 'zh';
    const large = n > 8192;
    if (lastPlot && lastPlot.r === r && lastPlot.lang === lang &&
        lastPlot.zoom === zoom && lastPlot.width === width) {
      lastPlot.highlight();
      return;
    }
    const ymin = zoom ? 0.99 : 0;
    const c = chart(svg, small ? 215 : 248, zoom ? 48 : 36, n > 99999 ? 32 : 22);
    const {X, top, base, left, edge, line, text, draw, ink, muted} = c;
    const Y = y => top + (base-top) * (1-y)/(1-ymin);
    const peak = fracToNumber(r.peak);
    const U = k => X(k/n);
    const ticks = zoom ? [0.99, 0.995, 1] : [0, 0.25, 0.5, 0.75, 1];
    for (const y of ticks) c.yTick(Y(y), String(y));
    const tickCount = Math.min(n, small ? (n > 9999 ? 2 : 4) : 8);
    for (let j = 0; j <= tickCount; j++) {
      const k = Math.round(n * j/tickCount);
      c.xTick(k/n, String(k));
    }
    text(1, 16, 'Q / D', 'start', true);
    const u = r.k + fracToNumber(r.x);
    const peakLabel = r.x.n === 0n || r.x.n === r.x.d ? String(u) :
      (Number.isInteger(u) || formatFrac(r.x).length > 13 ? '≈ ' + u.toPrecision(7) : r.k + ' + ' + formatFrac(r.x));
    text(c.width-2, 16, (zh ? '峰值位置 u ' : 'Peak position u ') + (peakLabel.startsWith('≈') ? '' : '= ') + peakLabel, 'end', true);
    const clip = draw('clipPath', {id:'plot-extent'});
    clip.appendChild(svgEl('rect', {x:left, y:top-1, width:edge-left, height:base-top+1}));
    const group = draw('g', {'clip-path':'url(#plot-extent)'});
    const path = (d, options) => group.appendChild(svgEl('path', {d, ...options}));
    const knot = k => Number(mapGet(r.L,k))/peak;
    let d = '';
    if (!large) {
      // On each interval Q is a quadratic Bézier. Its control ordinate is
      // (L_k + L_{k+1} + A_{k+1} - A_k)/2, before dividing through by D.
      let v = knot(0);
      d = 'M' + left + ' ' + Y(v).toFixed(3);
      for (let k = 0; k < n; k++) {
        const w = knot(k+1);
        const q = Number(mapGet(r.A,k+1)-mapGet(r.A,k))/peak;
        const mid = (v+w+q)/2;
        d += 'Q' + U(k+0.5).toFixed(3) + ' ' + Y(mid).toFixed(3) +
             ' ' + U(k+1).toFixed(3) + ' ' + Y(w).toFixed(3);
        v = w;
      }
    } else {
      // For huge spans use one bar per display column. Integrate Q exactly:
      // ∫[k,k+1] Q = (L_k+L_{k+1})/2 + (A_{k+1}-A_k)/6.
      const bins = Math.min(n, Math.floor(edge-left));
      let a = 0;
      for (let j = 1; j <= bins; j++) {
        const b = Math.floor(j*n/bins);
        let sum = 3n*(mapGet(r.L,a)+mapGet(r.L,b)) + mapGet(r.A,b)-mapGet(r.A,a);
        for (let i=a+1; i<b; i++) sum += 6n*mapGet(r.L,i);
        const y = Y(Number(sum)/(6*(b-a)*peak));
        d += (a === 0 ? 'M' + left + ' ' : 'V') + y.toFixed(3) + 'H' + U(b).toFixed(3);
        a = b;
      }
    }
    path(d + 'V' + base + 'H' + left + 'Z', {fill:'#1d1d1d','fill-opacity':0.13});
    path(d, {fill:'none',stroke:ink,'stroke-width':1.65,'stroke-linejoin':'round'});
    if (n < 24) {
      for (let i=0; i<=n; i++) {
        if (knot(i) < ymin) continue;
        draw('circle', {cx:U(i),cy:Y(knot(i)),r:3.4,stroke:ink,fill:'white'});
      }
    }
    line(left,base,edge,base,muted);
    const selection = draw('rect', {fill:ink,'fill-opacity':0.085, y:top, height:base-top});
    const cursor = line(0,top,0,base,ink,'3 4');
    const highlight = () => {
      const a = U(state.selectedK), b = U(state.selectedK+1);
      selection.setAttribute('x',a);
      selection.setAttribute('width',b-a);
      cursor.setAttribute('x1',(a+b)/2);
      cursor.setAttribute('x2',(a+b)/2);
    };
    draw('circle', {cx:U(u),cy:top,r:5,fill:ink,stroke:'white','stroke-width':1.25});
    dom.globalCurveHint.textContent = large ?
      (zh ? '每列显示区间均值，黑点标出真实峰值。' : 'Columns show interval averages. The dot marks the actual peak.') :
      (zh ? '在图上选择区间，查看下方的精确计算。' : 'Choose an interval on the curve to see the exact calculation below.');
    lastPlot = {r,lang,zoom,width,highlight};
    highlight();
  }

  function renderLocalCurve(info) {
    const svg = dom.localCurveSvg;
    const c = chart(svg, 223, 56, 18);
    const {X, draw, line, text, base, top, ink, muted} = c;
    const r = state.result;
    const leftLoad = {n:info.Lk,d:1n};
    // Subtract the baseline as a rational first. A peak can be many orders
    // of magnitude smaller than a single unit of the displayed load.
    const lo = fracToNumber(subFrac(info.localMin,leftLoad));
    const hi = fracToNumber(subFrac(info.localMax,leftLoad));
    const D = fracToNumber(r.peak), spread = hi-lo;
    const absolute = D <= 1000 && (spread === 0 || spread > 0.01);
    const relative = !absolute && spread < 0.005*D;
    const label = relative ? 'Q(x) − Lₖ' : absolute ? 'Q(x)' : 'Q(x) / D';
    const raw = x => relative ? x : (Number(info.Lk)+x)/(absolute ? 1 : D);
    const Y = delta => spread === 0 ? (top+base)/2 :
      top + 9 + (hi-delta)*(base-top-18)/spread;
    function tickLabel(delta) {
      const x = raw(delta);
      if (x === 0) return '0';
      return Math.abs(x) >= 1e4 || Math.abs(x) < 1e-3 ? x.toExponential(1).replace('+','') :
        String(Number(x.toPrecision(4)));
    }
    text(1,16,label,'start',true);
    const labelX = shortFraction(info.xStar);
    text(c.width-1,16,(labelX.startsWith('≈') ? 'x* ' : 'x* = ') + labelX,'end',true);
    for (const delta of spread === 0 ? [0] : [lo, (lo+hi)/2, hi]) {
      c.yTick(Y(delta),tickLabel(delta));
    }
    for (const x of [0,0.25,0.5,0.75,1]) c.xTick(x,String(x));
    const y0 = Y(0), y1 = Y(Number(info.Lk1-info.Lk));
    const path = 'M' + X(0) + ' ' + y0 + 'Q' + X(0.5) + ' ' +
                 Y(Number(info.s)/2) + ' ' + X(1) + ' ' + y1;
    draw('path', {d:path+'Z',fill:ink,'fill-opacity':0.1});
    line(X(0),y0,X(1),y1,muted,'4 4');
    draw('path', {d:path,stroke:ink,'stroke-width':2,fill:'none'});
    for (const [x,y] of [[0,y0],[1,y1]]) {
      draw('circle',{cx:X(x),cy:y,r:3.5,stroke:ink,fill:'white'});
    }
    const x = fracToNumber(info.xStar);
    line(X(x),Y(hi),X(x),base,ink,'3 4');
    draw('circle',{cx:X(x),cy:Y(hi),r:4.8,stroke:'white',fill:ink});
    line(X(0),base,X(1),base,muted);
  }

  function clientXToIntervalK(clientX) {
    const svg = dom.globalCurveSvg, box = svg.getBoundingClientRect();
    const x = (clientX-box.left)*svg.viewBox.baseVal.width/box.width;
    const left = Number(svg.dataset.left), right = Number(svg.dataset.right);
    const k = Math.floor(state.result.span*(x-left)/(right-left));
    return Math.max(0, Math.min(state.result.span-1,k));
  }

  function renderIntervalSection() {
    var s = t();
    if (!isDisplayableVerified()) {
      dom.curveUnverified.textContent = state.dirty ? s.dirtySectionNote : s.unverifiedCurve;
      dom.curveUnverified.classList.remove('hidden');
      dom.curveBody.classList.add('hidden');
      return;
    }

    dom.curveUnverified.classList.add('hidden');
    dom.curveBody.classList.remove('hidden');

    var res = state.result;
    var maxK = res.span - 1;
    if (state.selectedK < 0) state.selectedK = 0;
    if (state.selectedK > maxK) state.selectedK = maxK;

    dom.btnScaleFull.setAttribute('aria-pressed', String(state.scaleMode === 'full'));
    dom.btnScaleTop.setAttribute('aria-pressed', String(state.scaleMode === 'top'));

    dom.intervalInput.min = '0';
    dom.intervalInput.max = String(maxK);
    dom.intervalInput.value = String(state.selectedK);
    dom.intervalSlider.min = '0';
    dom.intervalSlider.max = String(maxK);
    dom.intervalSlider.value = String(state.selectedK);
    dom.btnKPrev.disabled = state.selectedK <= 0;
    dom.btnKNext.disabled = state.selectedK >= maxK;
    dom.btnJumpInterior.disabled = !state.special || state.special.bestInteriorK === null;
    dom.btnJumpInterior.title = dom.btnJumpInterior.disabled ? s.noInteriorBump : '';

    var info = analyzeInterval(res, state.selectedK);

    renderGlobalCurve();
    renderLocalCurve(info);
    showPeakRule(info);

    dom.globalCurveHover.textContent = s.hoverFmt(info.k, fracToNumber(info.ratioToPeak));

    // Exact interval polynomial
    var sSign = info.s >= 0n ? ' + ' + info.s.toString() : ' − ' + (-info.s).toString();
    var qTerm = info.q >= 0n ? ' − ' + info.q.toString() : ' + ' + (-info.q).toString();
    clearNode(dom.intervalFormulaBox);
    var symLine = document.createElement('div');
    setRichText(symLine, 'Q_{' + info.k + '}(x) = (1 − x)L_{' + info.k + '} + xL_{' + (info.k + 1) + '} + x(1 − x)(A_{' + (info.k + 1) + '} − A_{' + info.k + '})');
    var expLine = document.createElement('div');
    setRichText(expLine, '= ' + info.Lk.toString() + sSign + '·x' + qTerm + '·x^{2}');
    dom.intervalFormulaBox.appendChild(symLine);
    dom.intervalFormulaBox.appendChild(expLine);

    dom.optFilterGapK.textContent = s.optFilterGapK + ' (' + info.k + ')';
    dom.optFilterGapK1.textContent = s.optFilterGapK1 + ' (' + (info.k + 1) + ')';

    // Concise 6-row interval table
    clearNode(dom.intervalTbody);
    var lLeft = info.Lk.toString() + (info.k === 0 ? s.doubledTag : '');
    var lRight = info.Lk1.toString() + (info.k + 1 === res.span ? s.doubledTag : '');
    var critVal = (info.hasInteriorMax ? s.yesInteriorShort : s.noInteriorShort) +
      formatFrac(info.xStar) +
      (info.hasInteriorMax ? ' (≈ ' + fracToNumber(info.xStar).toFixed(6) + ')' : '');
    var ratioVal = fracToTruncatedDecimal(info.ratioToPeak, 9) +
      ' (' + formatFrac(info.ratioToPeak) + ')' +
      (info.isGlobalPeak ? s.globalPeakYes : '');

    var rows = [
      [s.intLRow, lLeft + ',  ' + lRight],
      [s.intARow, info.Ak.toString() + ',  ' + info.Ak1.toString()],
      [s.intQSRow, 'q = ' + info.q.toString() + ',  s = ' + info.s.toString()],
      [s.intCritRow, critVal],
      [s.intMaxRow, formatFrac(info.localMax)],
      [s.intRatioRow, ratioVal]
    ];

    for (var i = 0; i < rows.length; i++) {
      var tr = document.createElement('tr');
      tr.appendChild(richEl('td', '', rows[i][0]));
      tr.appendChild(el('td', 'mono', rows[i][1]));
      dom.intervalTbody.appendChild(tr);
    }

    dom.btnFilterByK.textContent = s.btnFilterByK + info.k;
  }

  /* ---------- Pattern Browser, Ruler SVG & Clickable Differences ---------- */

  function renderPatternList() {
    var s = t();
    var items = state.filteredItems;
    var total = items.length;
    var allCount = state.patternIndex ? state.patternIndex.items.length : 0;
    var totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    if (state.page > totalPages) state.page = totalPages;

    var start = (state.page - 1) * PAGE_SIZE;
    var end = Math.min(total, start + PAGE_SIZE);
    var slice = items.slice(start, end);

    dom.patternCountLabel.textContent = s.showingPatterns(slice.length, total, allCount);
    dom.pageIndicator.textContent = state.page + ' / ' + totalPages;
    dom.btnPagePrev.disabled = state.page <= 1;
    dom.btnPageNext.disabled = state.page >= totalPages;

    clearNode(dom.patternListTbody);
    if (slice.length === 0) {
      var trEmpty = document.createElement('tr');
      var tdEmpty = el('td', '', s.noPatternsMatch);
      tdEmpty.colSpan = 5;
      trEmpty.appendChild(tdEmpty);
      dom.patternListTbody.appendChild(trEmpty);
      return;
    }

    for (var i = 0; i < slice.length; i++) {
      var it = slice[i];
      var tr = document.createElement('tr');
      if (it.idx === state.selectedPatternIdx) tr.className = 'row-selected';

      var tdBtn = document.createElement('td');
      var btn = el('button', 'row-pick-btn', '#' + it.num);
      btn.type = 'button';
      btn.dataset.patIdx = String(it.idx);
      btn.setAttribute('aria-pressed', String(it.idx === state.selectedPatternIdx));
      tdBtn.appendChild(btn);
      tr.appendChild(tdBtn);

      tr.appendChild(el('td', 'mono', '[' + it.marksText + ']'));
      tr.appendChild(el('td', 'num', it.weight.toString()));
      tr.appendChild(el('td', 'num', String(it.span)));
      tr.appendChild(el('td', '', it.isFull ? s.typeFull : s.typeShort));
      dom.patternListTbody.appendChild(tr);
    }
  }

  function renderRulerSvg(item, decomp) {
    var svg = dom.rulerSvg;
    clearNode(svg);
    if (!state.result || !item) return;

    var res = state.result;
    var N = res.span;
    var p = item.pattern;
    var W = Math.max(230, Math.round(svg.getBoundingClientRect().width));
    var H = 172, padL = N > 99999 ? 31 : 22, padR = padL;
    var axisY = 93;
    svg.setAttribute('viewBox', '0 0 '+W+' '+H);
    var rulerW = W - padL - padR;

    function xPos(val) {
      return padL + (N > 0 ? (val / N) * rulerW : 0);
    }

    // Track
    svg.appendChild(svgEl('line', {
      x1: padL, y1: axisY, x2: padL + rulerW, y2: axisY,
      stroke: '#c8c2b6', 'stroke-width': 2, 'stroke-dasharray': item.isFull ? 'none' : '4,3'
    }));

    svg.appendChild(svgEl('line', {
      x1: xPos(0), y1: axisY, x2: xPos(item.span), y2: axisY,
      stroke: '#141413', 'stroke-width': 2.2
    }));

    // Ruler scale ticks
    var ticks = [];
    if (N <= (W < 500 ? 6 : 16)) {
      for (var tk = 0; tk <= N; tk++) ticks.push(tk);
    } else {
      var rulerTicks = W < 330 && N > 9999 ? 2 : 4;
      for (var tj=0; tj<=rulerTicks; tj++) ticks.push(Math.round(tj*N/rulerTicks));
    }
    for (var ti = 0; ti < ticks.length; ti++) {
      var tv = ticks[ti];
      var tx = xPos(tv);
      svg.appendChild(svgEl('line', {
        x1: tx, y1: axisY, x2: tx, y2: axisY + 8,
        stroke: '#706d65', 'stroke-width': 1
      }));
      svg.appendChild(svgEl('text', {
        x: tx, y: H - 7,
        'text-anchor': 'middle',
        'font-family': 'ui-monospace, SFMono-Regular, Menlo, monospace',
        'font-size': 10.5,
        fill: '#706d65'
      }, String(tv)));
    }

    // Determine highlighted pairs & participating mark indices
    var hlGap = state.highlightedGap;
    var pairsToDraw = [];
    var activeMarkIndices = new Set();
    if (hlGap !== null) {
      for (var pi = 0; pi < decomp.pairs.length; pi++) {
        var pair = decomp.pairs[pi];
        if (pair.gap === hlGap) {
          pairsToDraw.push(pair);
          activeMarkIndices.add(pair.i);
          activeMarkIndices.add(pair.j);
        }
      }
    } else if (item.isFull) {
      for (var pi2 = 0; pi2 < decomp.pairs.length; pi2++) {
        if (decomp.pairs[pi2].isEndpointLink) pairsToDraw.push(decomp.pairs[pi2]);
      }
    }

    // Pairwise arcs above ruler
    for (var ai = 0; ai < pairsToDraw.length; ai++) {
      var pr = pairsToDraw[ai];
      var ax1 = xPos(pr.bi);
      var ax2 = xPos(pr.bj);
      var isHl = hlGap !== null;
      var strokeCol = isHl ? '#141413' : '#a8a296';
      var strokeW = isHl ? 1.85 : 1.0;
      if (pr.gap === 0) {
        var loopH = 26 + (ai % 4) * 9;
        var dLoop = 'M' + (ax1 - 6).toFixed(1) + ',' + (axisY - 12) +
          ' C' + (ax1 - 20).toFixed(1) + ',' + (axisY - 12 - loopH) +
          ' ' + (ax1 + 20).toFixed(1) + ',' + (axisY - 12 - loopH) +
          ' ' + (ax1 + 6).toFixed(1) + ',' + (axisY - 12);
        svg.appendChild(svgEl('path', {
          d: dLoop, fill: 'none', stroke: strokeCol, 'stroke-width': strokeW
        }));
      } else {
        var spanPx = Math.abs(ax2 - ax1);
        var arcH = Math.min(96, Math.max(22, 18 + Math.sqrt(spanPx) * 2.8 + (ai % 3) * 8));
        var midX = (ax1 + ax2) / 2;
        var ctrlY = axisY - arcH * 1.45;
        var dArc = 'M' + ax1.toFixed(1) + ',' + axisY +
          ' Q' + midX.toFixed(1) + ',' + ctrlY.toFixed(1) +
          ' ' + ax2.toFixed(1) + ',' + axisY;
        svg.appendChild(svgEl('path', {
          d: dArc,
          fill: 'none',
          stroke: strokeCol,
          'stroke-width': strokeW,
          'stroke-dasharray': pr.isEndpointLink && !isHl ? '3,2' : 'none'
        }));
      }
    }

    // Group marks by coordinate value
    var groups = [];
    for (var mi = 0; mi < p.length; mi++) {
      var v = p[mi];
      if (groups.length > 0 && groups[groups.length - 1].val === v) {
        groups[groups.length - 1].indices.push(mi);
      } else {
        groups.push({ val: v, indices: [mi] });
      }
    }

    var rowLastX = Array(7).fill(-1e9);
    for (var gi = 0; gi < groups.length; gi++) {
      var g = groups[gi];
      var gx = xPos(g.val);
      var count = g.indices.length;
      var groupActive = hlGap === null;
      if (!groupActive) {
        for (var ai2 = 0; ai2 < count; ai2++) {
          if (activeMarkIndices.has(g.indices[ai2])) {
            groupActive = true;
            break;
          }
        }
      }

      svg.appendChild(svgEl('line', {
        x1: gx, y1: axisY - 6 - (count - 1) * 10, x2: gx, y2: axisY + 5,
        stroke: groupActive ? '#141413' : '#b8b2a6',
        'stroke-width': groupActive ? 1.5 : 1.1
      }));

      for (var ci = 0; ci < count; ci++) {
        var cy = axisY - ci * 10;
        var markActive = hlGap === null || activeMarkIndices.has(g.indices[ci]);
        if (hlGap !== null && markActive) {
          svg.appendChild(svgEl('circle', {
            cx: gx, cy: cy, r: 6.8,
            fill: 'none', stroke: '#141413', 'stroke-width': 1.2
          }));
        }
        svg.appendChild(svgEl('circle', {
          cx: gx, cy: cy, r: 4,
          fill: markActive ? '#141413' : '#c8c2b6',
          stroke: '#faf8f4', 'stroke-width': 1.2
        }));
      }

      if (count > 1) {
        svg.appendChild(svgEl('text', {
          x: gx,
          y: axisY - (count - 1) * 10 - 10,
          'text-anchor': 'middle',
          'font-family': 'ui-monospace, SFMono-Regular, Menlo, monospace',
          'font-size': 10.5,
          'font-weight': '700',
          fill: groupActive ? '#141413' : '#9c968b'
        }, '×' + count));
      }

      // Collision-free 3-row label staggering
      var chosenRow = 0;
      var bestGap = -1;
      for (var rIdx = 0; rIdx < rowLastX.length; rIdx++) {
        var gapPx = gx - rowLastX[rIdx];
        if (gapPx >= (N > 99999 ? 59 : 38)) {
          chosenRow = rIdx;
          bestGap = gapPx;
          break;
        }
        if (gapPx > bestGap) {
          bestGap = gapPx;
          chosenRow = rIdx;
        }
      }
      rowLastX[chosenRow] = gx;
      if (chosenRow > 2) svg.setAttribute('viewBox','0 0 '+W+' '+(H+65));
      var lblY = axisY + 21 + chosenRow * 14;
      if (chosenRow > 0) {
        svg.appendChild(svgEl('line', {
          x1: gx, y1: axisY + 5, x2: gx, y2: lblY - 10,
          stroke: '#c0bab0', 'stroke-width': 0.75, 'stroke-dasharray': '2,2'
        }));
      }
      svg.appendChild(svgEl('text', {
        x: gx,
        y: lblY,
        'text-anchor': 'middle',
        'font-family': 'ui-monospace, SFMono-Regular, Menlo, monospace',
        'font-size': 11,
        'font-weight': groupActive ? '700' : '400',
        fill: groupActive ? '#141413' : '#8a857b'
      }, String(g.val)));
    }
  }

  function renderGapReadout(decomp) {
    var s = t();
    if (state.highlightedGap === null) {
      dom.gapReadout.classList.add('hidden');
      return;
    }
    var found = null;
    for (var i = 0; i < decomp.gaps.length; i++) {
      if (decomp.gaps[i].gap === state.highlightedGap) {
        found = decomp.gaps[i];
        break;
      }
    }
    if (!found) {
      dom.gapReadout.classList.add('hidden');
      return;
    }

    dom.gapReadout.classList.remove('hidden');
    clearNode(dom.gapReadoutLines);

    var pairStrs = [];
    for (var pi = 0; pi < found.pairs.length; pi++) {
      pairStrs.push('(' + found.pairs[pi][0] + ',' + found.pairs[pi][1] + ')');
    }

    var spPairs = el('span', 'mono');
    spPairs.appendChild(document.createTextNode(s.readoutPairs + pairStrs.join(' ')));
    dom.gapReadoutLines.appendChild(spPairs);

    var spLoad = el('span', 'mono');
    setRichText(spLoad, s.readoutLoad + found.effLoad.toString() + (found.doubled ? s.doubledBadge : ''));
    dom.gapReadoutLines.appendChild(spLoad);

    var spShare = el('span', 'mono');
    setRichText(spShare, s.readoutShare + (found.shareOfL * 100).toFixed(3) + '%');
    dom.gapReadoutLines.appendChild(spShare);

    var spLink = el('span', 'mono');
    setRichText(spLink, s.readoutLink + (found.linkWeight > 0n ? found.linkWeight.toString() + ' (×' + found.linkCount + ')' : '0'));
    dom.gapReadoutLines.appendChild(spLink);

    dom.btnGapToCurve.textContent = s.btnGapToCurve + found.gap;
    dom.btnGapToCurve.dataset.inspectGap = String(found.gap);
  }

  function renderSelectedPattern() {
    var s = t();
    if (!state.result || !state.patternIndex) return;
    var items = state.patternIndex.items;
    if (items.length === 0) return;

    if (state.selectedPatternIdx < 0 || state.selectedPatternIdx >= items.length) {
      state.selectedPatternIdx = 0;
    }
    var item = items[state.selectedPatternIdx];
    var res = state.result;
    var decomp = decomposePattern(res, item);
    previewRow(item, decomp);

    if (state.highlightedGap !== null && !item.gaps.has(state.highlightedGap)) {
      state.highlightedGap = null;
    }

    dom.patternJump.max = String(items.length);
    dom.patternJump.value = String(item.num);
    dom.patternTotalLabel.textContent = '/ ' + formatIntGrouped(items.length);
    dom.btnPatPrev.disabled = state.selectedPatternIdx <= 0;
    dom.btnPatNext.disabled = state.selectedPatternIdx >= items.length - 1;
    dom.rulerTitle.textContent = s.rulerTitleFmt(item.num, item.pattern);

    if (state.highlightedGap !== null) {
      dom.btnClearGapHl.classList.remove('hidden');
      dom.rulerHlInfo.textContent = s.rulerHlPrefix + state.highlightedGap;
    } else {
      dom.btnClearGapHl.classList.add('hidden');
      dom.rulerHlInfo.textContent = '';
    }

    var shareMass = fracToNumber(reduceFrac(item.weight, res.mass));
    clearNode(dom.rulerMeta);
    dom.rulerMeta.appendChild(richEl('span', 'mono', s.rulerMetaWeight + item.weight.toString()));
    dom.rulerMeta.appendChild(richEl('span', 'mono', s.rulerMetaShare + (shareMass * 100).toFixed(4) + '%'));
    dom.rulerMeta.appendChild(el('span', 'mono', s.rulerMetaSpan + item.span + ' / ' + res.span));
    dom.rulerMeta.appendChild(el('span', '', s.rulerMetaType + (item.isFull ? s.rulerFullNote : s.rulerShortNote)));

    renderRulerSvg(item, decomp);

    // Clickable difference chips directly under ruler
    clearNode(dom.gapChips);
    for (var ci = 0; ci < decomp.gaps.length; ci++) {
      var geChip = decomp.gaps[ci];
      var chip = el('button', 'gap-chip');
      chip.type = 'button';
      chip.dataset.hlGap = String(geChip.gap);
      chip.setAttribute('aria-pressed', String(state.highlightedGap === geChip.gap));
      chip.appendChild(document.createTextNode(String(geChip.gap)));
      if (geChip.mult > 1) {
        chip.appendChild(el('span', 'gap-chip-mult', '×' + geChip.mult));
      }
      dom.gapChips.appendChild(chip);
    }

    renderGapReadout(decomp);

    // Folded full contribution table
    clearNode(dom.decompTbody);
    for (var i = 0; i < decomp.gaps.length; i++) {
      var ge = decomp.gaps[i];
      var tr = document.createElement('tr');
      if (state.highlightedGap === ge.gap) tr.className = 'row-selected';

      var tdGap = document.createElement('td');
      var gapBtn = el('button', 'gap-link-btn', String(ge.gap));
      gapBtn.type = 'button';
      gapBtn.dataset.hlGap = String(ge.gap);
      gapBtn.setAttribute('aria-pressed', String(state.highlightedGap === ge.gap));
      tdGap.appendChild(gapBtn);
      tr.appendChild(tdGap);

      var pairStrs = [];
      for (var pi = 0; pi < ge.pairs.length; pi++) {
        pairStrs.push('(' + ge.pairs[pi][0] + ',' + ge.pairs[pi][1] + ')');
      }
      tr.appendChild(el('td', 'mono', pairStrs.join(' ')));
      tr.appendChild(el('td', 'num', String(ge.mult)));
      tr.appendChild(el('td', 'num', ge.effLoad.toString() + (ge.doubled ? s.doubledBadge : '')));
      tr.appendChild(el('td', 'num', (ge.shareOfL * 100).toFixed(3) + '%'));
      tr.appendChild(el('td', 'num', ge.linkWeight > 0n ? ge.linkWeight.toString() + ' (×' + ge.linkCount + ')' : '0'));

      var tdInspect = document.createElement('td');
      var inspBtn = el('button', 'btn btn-quiet', s.inspectBtn);
      inspBtn.type = 'button';
      inspBtn.dataset.inspectGap = String(ge.gap);
      tdInspect.appendChild(inspBtn);
      tr.appendChild(tdInspect);

      dom.decompTbody.appendChild(tr);
    }

    // Folded all-pairs table
    clearNode(dom.allPairsTbody);
    for (var j = 0; j < decomp.pairs.length; j++) {
      var pr = decomp.pairs[j];
      var trp = document.createElement('tr');
      trp.appendChild(el('td', 'mono', '(' + pr.i + ', ' + pr.j + ')'));
      trp.appendChild(el('td', 'mono', '(' + pr.bi + ', ' + pr.bj + ')'));
      trp.appendChild(el('td', 'num', String(pr.gap)));

      var roleText;
      if (pr.gap === 0) roleText = s.roleZero;
      else if (pr.isOuterFull) roleText = s.roleFullSpanPair;
      else if (pr.isEndpointLink) roleText = s.roleEndpointLink;
      else roleText = s.roleStandard;
      trp.appendChild(richEl('td', '', roleText));
      dom.allPairsTbody.appendChild(trp);
    }
  }

  function renderPatternSection() {
    var s = t();
    if (!isDisplayableVerified()) {
      dom.patternUnverified.textContent = state.dirty ? s.dirtySectionNote : s.unverifiedPattern;
      dom.patternUnverified.classList.remove('hidden');
      dom.patternBody.classList.add('hidden');
      dom.patternStepBar.classList.add('hidden');
      return;
    }
    dom.patternUnverified.classList.add('hidden');
    dom.patternBody.classList.remove('hidden');
    dom.patternStepBar.classList.remove('hidden');
    renderPatternList();
    renderSelectedPattern();
  }

  function renderAll() {
    renderStaticCopy();
    renderSummary();
    renderIntervalSection();
    renderPatternSection();
  }

  /* ---------- Interactive Handlers ---------- */

  function setSelectedK(newK) {
    if (!isDisplayableVerified()) return;
    var clamped = Math.max(0, Math.min(state.result.span - 1, Math.floor(newK)));
    if (Number.isNaN(clamped)) return;
    state.selectedK = clamped;
    renderIntervalSection();
    if (state.filterMode === 'gap-k' || state.filterMode === 'gap-k1') {
      recomputeFilteredPatterns();
      renderPatternList();
    }
  }

  function setSelectedPatternIdx(idx) {
    if (!state.patternIndex) return;
    var clamped = Math.max(0, Math.min(state.patternIndex.items.length - 1, Math.floor(idx)));
    if (Number.isNaN(clamped)) return;
    state.selectedPatternIdx = clamped;
    state.highlightedGap = null;
    renderPatternSection();
  }

  function jumpToGapOnCurve(gap) {
    if (!isDisplayableVerified()) return;
    setSelectedK(Math.min(gap, state.result.span - 1));
    var sec = document.getElementById('sec-curve');
    if (sec && typeof sec.scrollIntoView === 'function') sec.scrollIntoView({ behavior: 'smooth' });
  }

  function switchLanguage(lang) {
    if (lang !== 'en' && lang !== 'zh') return;
    if (state.lang === lang) return;
    state.lang = lang;
    if (state.status === 'invalid') {
      if (state.uploadErrorKey && t()[state.uploadErrorKey]) {
        state.errorMessage = t()[state.uploadErrorKey];
      } else if (state.editorText.length > 0 && globalThis.Golomb && typeof globalThis.Golomb.verify === 'function') {
        try {
          globalThis.Golomb.verify(state.editorText, state.lang);
        } catch (err) {
          state.errorMessage = err && err.message ? String(err.message) : String(err);
        }
      }
    }
    renderAll();
  }

  function downloadJson() {
    var content = dom.jsonEditor.value;
    var name = 'golomb-witness-' + (state.activePreset === 'custom' ? 'custom' : state.activePreset) + '.json';
    var blob = new Blob([content], { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.setAttribute('href', url);
    a.setAttribute('download', name);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  function decodeStrictUtf8(bytes) {
    if (typeof TextDecoder !== 'undefined') {
      var dec = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
      return dec.decode(bytes);
    }
    // Strict UTF-8 fallback when TextDecoder is unavailable
    var out = '';
    var i = 0;
    while (i < bytes.length) {
      var b0 = bytes[i++];
      if (b0 < 0x80) {
        out += String.fromCharCode(b0);
      } else if ((b0 & 0xe0) === 0xc0) {
        if (i >= bytes.length) throw new TypeError('truncated');
        var b1 = bytes[i++];
        if ((b1 & 0xc0) !== 0x80) throw new TypeError('cont');
        var cp2 = ((b0 & 0x1f) << 6) | (b1 & 0x3f);
        if (cp2 < 0x80) throw new TypeError('overlong');
        out += String.fromCharCode(cp2);
      } else if ((b0 & 0xf0) === 0xe0) {
        if (i + 1 >= bytes.length) throw new TypeError('truncated');
        var c1 = bytes[i++];
        var c2 = bytes[i++];
        if ((c1 & 0xc0) !== 0x80 || (c2 & 0xc0) !== 0x80) throw new TypeError('cont');
        var cp3 = ((b0 & 0x0f) << 12) | ((c1 & 0x3f) << 6) | (c2 & 0x3f);
        if (cp3 < 0x800 || (cp3 >= 0xd800 && cp3 <= 0xdfff)) throw new TypeError('surrogate/overlong');
        out += String.fromCharCode(cp3);
      } else if ((b0 & 0xf8) === 0xf0) {
        if (i + 2 >= bytes.length) throw new TypeError('truncated');
        var d1 = bytes[i++];
        var d2 = bytes[i++];
        var d3 = bytes[i++];
        if ((d1 & 0xc0) !== 0x80 || (d2 & 0xc0) !== 0x80 || (d3 & 0xc0) !== 0x80) throw new TypeError('cont');
        var cp4 = ((b0 & 0x07) << 18) | ((d1 & 0x3f) << 12) | ((d2 & 0x3f) << 6) | (d3 & 0x3f);
        if (cp4 < 0x10000 || cp4 > 0x10ffff) throw new TypeError('range');
        cp4 -= 0x10000;
        out += String.fromCharCode(0xd800 | (cp4 >> 10), 0xdc00 | (cp4 & 0x3ff));
      } else {
        throw new TypeError('lead');
      }
    }
    return out;
  }

  function processUploadedBytes(buf) {
    var bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    state.activePreset = 'custom';
    setEditorOpen(true);

    if (bytes.byteLength > MAX_JSON_BYTES) {
      state.editorText = '';
      dom.jsonEditor.value = '';
      updateByteCounter();
      setInvalidState(t().errFileTooBig, 'errFileTooBig');
      return;
    }

    var hasBom = bytes.byteLength >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;
    var decoded;
    try {
      decoded = decodeStrictUtf8(bytes);
    } catch (_e) {
      state.editorText = '';
      dom.jsonEditor.value = '';
      updateByteCounter();
      setInvalidState(t().errInvalidUtf8, 'errInvalidUtf8');
      return;
    }

    if (hasBom) {
      // Preserve exact BOM text in editor and verify (exact.js rejects BOM with localized message).
      // If a custom verifier accepts BOM, enforce strict rejection here as well.
      var ok = verifyText(decoded, false);
      if (ok) {
        setInvalidState(t().errUtf8Bom, 'errUtf8Bom');
      }
      return;
    }

    verifyText(decoded, false);
  }

  function handleFileUpload(file) {
    if (!file) return;
    if (typeof file.size === 'number' && file.size > MAX_JSON_BYTES) {
      state.activePreset = 'custom';
      setEditorOpen(true);
      state.editorText = '';
      dom.jsonEditor.value = '';
      updateByteCounter();
      setInvalidState(t().errFileTooBig, 'errFileTooBig');
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      processUploadedBytes(reader.result);
    };
    reader.onerror = function () {
      state.activePreset = 'custom';
      setEditorOpen(true);
      setInvalidState(t().errFileRead, 'errFileRead');
    };
    reader.readAsArrayBuffer(file);
  }

  /* ---------- Wiring & Boot ---------- */

  function cacheDom() {
    var ids = [
      'skip-link', 'page-title', 'lang-group', 'btn-lang-en', 'btn-lang-zh', 'intro-p1',
      'control-bar', 'preset-t6', 'preset-t7', 'preset-example', 'btn-toggle-json',
      'sec-editor', 'btn-verify', 'btn-upload', 'file-upload', 'btn-download', 'btn-reset',
      'editor-meta', 'lbl-json-editor', 'json-editor', 'editor-error', 'editor-error-title', 'editor-error-msg',
      'sec-summary', 'status-badge', 'preset-desc', 'verify-error', 'error-title', 'error-msg',
      'summary-dirty', 'verified-metrics', 'val-score', 'lbl-ppb', 'val-decimal',
      'lbl-exact-frac', 'val-coverage',
      'lbl-meta-marks', 'val-marks', 'lbl-meta-pairs', 'val-pairs', 'lbl-meta-span', 'val-span',
      'lbl-meta-patterns', 'val-patterns', 'lbl-meta-mass', 'val-mass',
      'lbl-exact-peak', 'val-peak', 'lbl-meta-bytes', 'val-bytes', 'lbl-exact-argmax', 'val-argmax',
      'h-curve', 'scale-group', 'btn-scale-full', 'btn-scale-top',
      'curve-unverified', 'curve-body', 'global-curve-svg', 'global-curve-hint', 'global-curve-hover',
      'lbl-interval-k', 'btn-k-prev', 'interval-input', 'btn-k-next',
      'lbl-interval-slider', 'interval-slider', 'btn-jump-peak', 'btn-jump-interior', 'btn-jump-min',
      'h-local-plot', 'local-curve-svg', 'local-legend', 'h-local-algebra', 'interval-formula-box',
      'th-int-qty', 'th-int-val', 'interval-tbody', 'btn-filter-by-k',
      'h-pattern', 'pattern-step-bar', 'btn-pat-prev', 'lbl-pat-jump', 'pattern-jump', 'pattern-total-label', 'btn-pat-jump', 'btn-pat-next',
      'pattern-unverified', 'pattern-body', 'ruler-title', 'btn-clear-gap-hl', 'ruler-meta',
      'ruler-svg', 'ruler-hint', 'ruler-hl-info',
      'lbl-gap-chips', 'gap-chips', 'gap-readout', 'gap-readout-lines', 'btn-gap-to-curve',
      'contributors-details', 'summary-contributors',
      'lbl-pat-filter', 'pattern-filter', 'opt-filter-all', 'opt-filter-full', 'opt-filter-short', 'opt-filter-gap-k', 'opt-filter-gap-k1',
      'lbl-pat-sort', 'pattern-sort', 'opt-sort-index', 'opt-sort-weight', 'opt-sort-span',
      'lbl-pat-search', 'pattern-search', 'pattern-count-label', 'btn-page-prev', 'page-indicator', 'btn-page-next',
      'th-p-idx', 'th-p-marks', 'th-p-weight', 'th-p-span', 'th-p-type', 'pattern-list-tbody',
      'decomp-details', 'summary-decomp', 'th-d-gap', 'th-d-pairs', 'th-d-mult', 'th-d-load', 'th-d-share', 'th-d-link', 'th-d-inspect', 'decomp-tbody',
      'all-pairs-details', 'summary-all-pairs', 'th-ap-pair', 'th-ap-marks', 'th-ap-diff', 'th-ap-role', 'all-pairs-tbody',
      'h-proof', 'proof-p1', 'proof-p2', 'proof-p3', 'proof-p4',
      'h-scope-box', 'scope-list', 'h-attr-box', 'attr-list', 'footer-left', 'footer-link'
    ];
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i];
      var camel = id.replace(/-([a-z0-9])/g, function (_, c) { return c.toUpperCase(); });
      dom[camel] = document.getElementById(id);
    }
  }

  function bindEvents() {
    dom.btnLangEn.addEventListener('click', function () { switchLanguage('en'); });
    dom.btnLangZh.addEventListener('click', function () { switchLanguage('zh'); });

    dom.presetT6.addEventListener('click', function () { loadPreset('t6'); });
    dom.presetT7.addEventListener('click', function () { loadPreset('t7'); });
    dom.presetExample.addEventListener('click', function () { loadPreset('example'); });
    dom.btnToggleJson.addEventListener('click', function () {
      setEditorOpen(!state.editorOpen);
    });

    dom.btnScaleFull.addEventListener('click', function () {
      state.scaleMode = 'full';
      renderIntervalSection();
    });
    dom.btnScaleTop.addEventListener('click', function () {
      state.scaleMode = 'top';
      renderIntervalSection();
    });

    dom.globalCurveSvg.addEventListener('pointerdown', function (e) {
      if (!isDisplayableVerified()) return;
      state.isDraggingCurve = true;
      setSelectedK(clientXToIntervalK(e.clientX));
    });
    window.addEventListener('pointerup', function () {
      state.isDraggingCurve = false;
    });
    dom.globalCurveSvg.addEventListener('pointermove', function (e) {
      if (!isDisplayableVerified()) return;
      var kHover = clientXToIntervalK(e.clientX);
      if (state.isDraggingCurve) {
        setSelectedK(kHover);
      } else {
        var inf = analyzeInterval(state.result, kHover);
        dom.globalCurveHover.textContent = t().hoverFmt(kHover, fracToNumber(inf.ratioToPeak));
      }
    });
    dom.globalCurveSvg.addEventListener('pointerleave', function () {
      if (!isDisplayableVerified()) return;
      var inf = analyzeInterval(state.result, state.selectedK);
      dom.globalCurveHover.textContent = t().hoverFmt(state.selectedK, fracToNumber(inf.ratioToPeak));
    });

    dom.btnKPrev.addEventListener('click', function () { setSelectedK(state.selectedK - 1); });
    dom.btnKNext.addEventListener('click', function () { setSelectedK(state.selectedK + 1); });
    dom.intervalInput.addEventListener('change', function () {
      setSelectedK(parseInt(dom.intervalInput.value, 10));
    });
    dom.intervalSlider.addEventListener('input', function () {
      setSelectedK(parseInt(dom.intervalSlider.value, 10));
    });
    dom.btnJumpPeak.addEventListener('click', function () {
      if (state.special) setSelectedK(state.special.peakK);
    });
    dom.btnJumpInterior.addEventListener('click', function () {
      if (state.special && state.special.bestInteriorK !== null) {
        setSelectedK(state.special.bestInteriorK);
      }
    });
    dom.btnJumpMin.addEventListener('click', function () {
      if (state.special) setSelectedK(state.special.minK);
    });
    dom.btnFilterByK.addEventListener('click', function () {
      if (!isDisplayableVerified()) return;
      state.filterMode = 'gap-k';
      dom.patternFilter.value = 'gap-k';
      state.page = 1;
      recomputeFilteredPatterns();
      if (state.filteredItems.length > 0) {
        state.selectedPatternIdx = state.filteredItems[0].idx;
        state.highlightedGap = state.selectedK;
      }
      if (dom.contributorsDetails) dom.contributorsDetails.open = true;
      renderPatternSection();
      var sec = document.getElementById('sec-pattern');
      if (sec && typeof sec.scrollIntoView === 'function') sec.scrollIntoView({ behavior: 'smooth' });
    });

    // Exposed pattern step & jump controls
    dom.btnPatPrev.addEventListener('click', function () {
      setSelectedPatternIdx(state.selectedPatternIdx - 1);
    });
    dom.btnPatNext.addEventListener('click', function () {
      setSelectedPatternIdx(state.selectedPatternIdx + 1);
    });
    dom.btnPatJump.addEventListener('click', function () {
      var num = parseInt(dom.patternJump.value, 10);
      if (!Number.isNaN(num)) setSelectedPatternIdx(num - 1);
    });
    dom.patternJump.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        dom.btnPatJump.click();
      }
    });

    // Clickable difference chips under ruler
    dom.gapChips.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-hl-gap]');
      if (!btn) return;
      var g = parseInt(btn.dataset.hlGap, 10);
      state.highlightedGap = state.highlightedGap === g ? null : g;
      renderSelectedPattern();
    });
    dom.btnGapToCurve.addEventListener('click', function () {
      var g = parseInt(dom.btnGapToCurve.dataset.inspectGap, 10);
      if (!Number.isNaN(g)) jumpToGapOnCurve(g);
    });
    dom.btnClearGapHl.addEventListener('click', function () {
      state.highlightedGap = null;
      renderSelectedPattern();
    });

    // Pattern browser inside disclosure
    dom.patternFilter.addEventListener('change', function () {
      state.filterMode = dom.patternFilter.value;
      state.page = 1;
      recomputeFilteredPatterns();
      renderPatternList();
    });
    dom.patternSort.addEventListener('change', function () {
      state.sortMode = dom.patternSort.value;
      state.page = 1;
      recomputeFilteredPatterns();
      renderPatternList();
    });
    dom.patternSearch.addEventListener('input', function () {
      state.searchQuery = dom.patternSearch.value;
      state.page = 1;
      recomputeFilteredPatterns();
      renderPatternList();
    });
    dom.btnPagePrev.addEventListener('click', function () {
      if (state.page > 1) {
        state.page--;
        renderPatternList();
      }
    });
    dom.btnPageNext.addEventListener('click', function () {
      var totalPages = Math.max(1, Math.ceil(state.filteredItems.length / PAGE_SIZE));
      if (state.page < totalPages) {
        state.page++;
        renderPatternList();
      }
    });
    dom.patternListTbody.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-pat-idx]');
      if (!btn) return;
      var idx = parseInt(btn.dataset.patIdx, 10);
      if (!Number.isNaN(idx)) setSelectedPatternIdx(idx);
    });

    dom.decompTbody.addEventListener('click', function (e) {
      var hlBtn = e.target.closest('button[data-hl-gap]');
      if (hlBtn) {
        var g = parseInt(hlBtn.dataset.hlGap, 10);
        state.highlightedGap = state.highlightedGap === g ? null : g;
        renderSelectedPattern();
        return;
      }
      var inspBtn = e.target.closest('button[data-inspect-gap]');
      if (inspBtn) {
        var gap = parseInt(inspBtn.dataset.inspectGap, 10);
        if (!Number.isNaN(gap)) jumpToGapOnCurve(gap);
      }
    });

    // JSON editor controls
    dom.jsonEditor.addEventListener('input', function () {
      state.editorText = dom.jsonEditor.value;
      state.uploadErrorKey = null;
      updateByteCounter();
      if (state.status === 'verified') {
        var nowDirty = state.editorText !== state.verifiedText;
        if (nowDirty !== state.dirty) {
          state.dirty = nowDirty;
          renderSummary();
          renderIntervalSection();
          renderPatternSection();
        }
      }
    });
    dom.jsonEditor.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        if (dom.jsonEditor.value !== getPresetText(state.activePreset)) {
          state.activePreset = 'custom';
        }
        verifyText(dom.jsonEditor.value, false);
      }
    });
    dom.btnVerify.addEventListener('click', function () {
      if (dom.jsonEditor.value !== getPresetText(state.activePreset)) {
        state.activePreset = 'custom';
      }
      verifyText(dom.jsonEditor.value, false);
    });
    dom.btnUpload.addEventListener('click', function () {
      dom.fileUpload.value = '';
      dom.fileUpload.click();
    });
    dom.fileUpload.addEventListener('change', function () {
      if (dom.fileUpload.files && dom.fileUpload.files[0]) {
        handleFileUpload(dom.fileUpload.files[0]);
      }
    });
    dom.btnDownload.addEventListener('click', downloadJson);
    dom.btnReset.addEventListener('click', function () {
      var target = state.activePreset === 'custom' ? 't6' : state.activePreset;
      loadPreset(target);
    });
  }

  function init() {
    cacheDom();
    let lastWidth = window.innerWidth;
    window.addEventListener('resize', () => {
      if (window.innerWidth === lastWidth) return;
      lastWidth = window.innerWidth;
      if (state.result && !state.dirty) {
        renderIntervalSection();
        renderSelectedPattern();
      }
    });
    bindEvents();
    bindReaderLinks();
    const options = new URLSearchParams(location.search);
    if (options.get('lang') === 'zh') state.lang = 'zh';
    setEditorOpen(false);
    if (options.get('t') === '7') {
      loadPreset('t7');
    } else if (options.get('t') === 'example') {
      loadPreset('example');
    } else if (getPresetText('t6') !== null) {
      loadPreset('t6');
    } else if (getPresetText('t7') !== null) {
      loadPreset('t7');
    } else {
      loadPreset('example');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
