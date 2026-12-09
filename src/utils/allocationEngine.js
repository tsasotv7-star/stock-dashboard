const clampInt = (val, min, max) => Math.max(min, Math.min(max, Math.round(Number.isFinite(val) ? val : min)));

const fmtSignedPct = (v) => {
  const n = Number(v ?? 0);
  const safe = Number.isFinite(n) ? n : 0;
  return (safe > 0 ? "+" : "") + safe.toFixed(2) + "%";
};

export function detectMarketRegime(metrics = {}, sectorStats = {}) {
  const nasdaq = Number(metrics.nasdaqFutures ?? 0);
  const kospiNight = Number(metrics.kospiNight ?? 0);
  const vix = Number(metrics.vix ?? 18);
  const usdKrwChange = Number(metrics.usdkrwChange ?? 0);
  const above240Ratio = Number(sectorStats.above240Ratio ?? 0.4);
  const avgMomentum = Number(sectorStats.avgMomentum ?? 60);

  if (vix >= 23 || (nasdaq < -1.0 && kospiNight < -0.8) || above240Ratio < 0.3) {
    return {
      id: "theme_defense",
      badge: "\uB2E8\uAE30 \uD14C\uB9C8\u00B7\uBC29\uC5B4 \uAD6D\uBA74",
      summary: "\uC9C0\uC218\u00B7240\uC77C\uC120 \uD558\uD68C \uBE44\uC911\uC774 \uB192\uAC70\uB098 \uBCC0\uB3D9\uC131 \uACBD\uACC4 \uAD6C\uAC04\uC785\uB2C8\uB2E4. \uD604\uAE08 \uBC84\uD37C\uB97C \uD655\uBCF4\uD558\uC138\uC694.",
      cashBias: 10,
      roleFocus: "\uD604\uAE08 \uBC29\uC5B4 \u00B7 \uC218\uAE09 \uD655\uC778 \uC885\uBAA9 \uC120\uBCC4",
    };
  }

  if (above240Ratio >= 0.65 && avgMomentum >= 72 && vix < 18) {
    return {
      id: "catchup_rotation",
      badge: "\uD655\uC0B0\u00B7\uB099\uD3ED\uACFC\uB300 \uD0A4\uB9DE\uCD94\uAE30 \uAD6D\uBA74",
      summary: "\uC8FC\uB3C4 \uC139\uD130 \uBC18\uB4F1 \uD6C4 \uD0A4\uB9DE\uCD94\uAE30 \uD750\uB984\uC774\uB2C8 \uBD84\uD560 \uC811\uADFC\uD558\uC138\uC694.",
      cashBias: -2,
      roleFocus: "\uC8FC\uB3C4\uC8FC \uCC28\uC775 \uC815\uB9AC \u00B7 \uB099\uD3ED\uACFC\uB300 \uBD84\uD560 \uB9E4\uC218",
    };
  }

  return {
    id: "flow_lead",
    badge: "\uC218\uAE09 \uC8FC\uB3C4 \uBC18\uB4F1 \uAD6D\uBA74",
    summary: "\uC9C0\uC218\u00B7\uC120\uBB3C \uD750\uB984\uACFC \uC218\uAE09 \uBAA8\uBA58\uD140\uC774 \uC0B4\uC544\uB098\uB294 \uAD6C\uAC04\uC785\uB2C8\uB2E4.",
    cashBias: -5,
    roleFocus: "\uC218\uAE09\u00B7\uC2E4\uC801 \uC8FC\uB3C4 \uC139\uD130 \uC911\uC2EC \uBC30\uBD84",
  };
}

export function calculateAllocation(metrics = {}, activePolicies = {}, calendarEvents = {}, sectorLiveMap = {}) {
  const nasdaq = Number(metrics.nasdaqFutures ?? 0);
  const kospiNight = Number(metrics.kospiNight ?? 0);
  const vix = Number(metrics.vix ?? 18);
  const us10y = Number(metrics.us10y ?? 4.1);
  const usdKrwChange = Number(metrics.usdkrwChange ?? 0);

  let rawScore = 55;
  rawScore += nasdaq * 8;
  rawScore += kospiNight * 7;
  rawScore -= Math.max(0, vix - 16) * 2.2;
  rawScore -= Math.max(0, us10y - 4.2) * 10;
  rawScore -= Math.max(0, usdKrwChange) * 6;

  let policyCashDelta = 0;
  let activePolicyCount = 0;
  Object.values(activePolicies || {}).forEach((isOn) => {
    if (isOn) {
      rawScore += 3;
      policyCashDelta -= 1;
      activePolicyCount += 1;
    }
  });

  let eventBuffer = 0;
  if (calendarEvents?.cpi) { rawScore -= 3; eventBuffer += 3; }
  if (calendarEvents?.fomc) { rawScore -= 4; eventBuffer += 4; }
  if (calendarEvents?.expiry) { rawScore -= 2; eventBuffer += 2; }

  const sectorEntries = Object.values(sectorLiveMap || {});
  const valid240 = sectorEntries.filter((s) => typeof s?.above240 === "boolean");
  const above240Count = valid240.filter((s) => s.above240).length;
  const above240Ratio = valid240.length > 0 ? above240Count / valid240.length : 0.45;
  const regime = detectMarketRegime(metrics, { above240Ratio, avgMomentum: rawScore });

  const sentimentScore = clampInt(rawScore, 10, 95);
  const baseCash = 42 - ((sentimentScore - 50) * 0.45) + policyCashDelta + regime.cashBias + eventBuffer;
  const recommendedCash = clampInt(baseCash, 10, 60);
  const recommendedStock = 100 - recommendedCash;
  const recommendedEquity = recommendedStock;

  return {
    sentimentScore,
    recommendedCash,
    recommendedStock,
    recommendedEquity,
    eventBuffer,
    activePolicyCount,
    regime,
    above240Ratio,
    above240Count,
    total240Checked: valid240.length,
  };
}

export function buildIndicatorCards(metrics = {}, liveMacro = {}) {
  const nqVal = Number(liveMacro?.nasdaqFut?.changePct ?? metrics.nasdaqFutures ?? 0);
  const ksVal = Number(liveMacro?.kospi?.changePct ?? metrics.kospiNight ?? 0);
  const vixVal = Number(liveMacro?.vix?.price ?? metrics.vix ?? 17);
  const tnVal = Number(liveMacro?.us10y?.price ?? metrics.us10y ?? 4.1);
  const fxVal = Number(liveMacro?.usdkrw?.changePct ?? metrics.usdkrwChange ?? 0);

  const items = [
    {
      key: "nasdaqFutures",
      symbol: liveMacro?.nasdaqFut?.symbol || "NQ=F",
      title: "\uB098\uC2A4\uB2E5100 \uC120\uBB3C",
      subtitle: "\uBBF8\uAD6D \uC131\uC7A5\uC8FC\u00B7\uAE30\uC220\uC8FC \uC7A5\uC804 \uC704\uD5D8\uC120\uD638",
      value: Number((Number.isFinite(nqVal) ? nqVal : 0).toFixed(2)),
      valueText: fmtSignedPct(nqVal),
      status: nqVal >= 0.5 ? "positive" : nqVal <= -0.5 ? "danger" : "warning",
      statusLabel: nqVal >= 0.5 ? "\uC6B0\uD638" : nqVal <= -0.5 ? "\uC8FC\uC758" : "\uC911\uB9BD",
    },
    {
      key: "kospiNight",
      symbol: liveMacro?.kospi?.symbol || "^KS11",
      title: "\uAD6D\uB0B4 \uC99D\uC2DC \uCD94\uC138",
      subtitle: "\uAD6D\uB0B4 \uC9C0\uC218 \uBC29\uD5A5\uC131 \uBC0F \uC218\uAE09 \uD658\uACBD",
      value: Number((Number.isFinite(ksVal) ? ksVal : 0).toFixed(2)),
      valueText: fmtSignedPct(ksVal),
      status: ksVal >= 0.5 ? "positive" : ksVal <= -0.5 ? "danger" : "warning",
      statusLabel: ksVal >= 0.5 ? "\uC6B0\uD638" : ksVal <= -0.5 ? "\uC8FC\uC758" : "\uC911\uB9BD",
    },
    {
      key: "vix",
      symbol: liveMacro?.vix?.symbol || "^VIX",
      title: "VIX \uBCC0\uB3D9\uC131",
      subtitle: "20pt \uC774\uC0C1 \uACBD\uACC4, 25pt \uC774\uC0C1 \uBC29\uC5B4 \uAC15\uD654",
      value: Number((Number.isFinite(vixVal) ? vixVal : 17).toFixed(2)),
      valueText: (Number.isFinite(vixVal) ? vixVal : 17).toFixed(2) + "pt",
      status: vixVal >= 22 ? "danger" : vixVal <= 15 ? "positive" : "warning",
      statusLabel: vixVal >= 22 ? "\uACBD\uACC4" : vixVal <= 15 ? "\uC548\uC815" : "\uC911\uB9BD",
    },
    {
      key: "us10y",
      symbol: liveMacro?.us10y?.symbol || "^TNX",
      title: "\uBBF8 \uAD6D\uCC44 10\uB144\uBB3C",
      subtitle: "\uD560\uC778\uC728\u00B7\uC131\uC7A5\uC8FC \uBC38\uB958\uC5D0\uC774\uC158 \uBBFC\uAC10\uB3C4",
      value: Number((Number.isFinite(tnVal) ? tnVal : 4.1).toFixed(2)),
      valueText: (Number.isFinite(tnVal) ? tnVal : 4.1).toFixed(2) + "%",
      status: tnVal >= 4.5 ? "danger" : tnVal <= 3.8 ? "positive" : "warning",
      statusLabel: tnVal >= 4.5 ? "\uBD80\uB2F4" : tnVal <= 3.8 ? "\uC6B0\uD638" : "\uC911\uB9BD",
    },
    {
      key: "usdkrwChange",
      symbol: liveMacro?.usdkrw?.symbol || "KRW=X",
      title: "\uC6D0/\uB2EC\uB7EC \uD658\uC728 \uBCC0\uB3D9",
      subtitle: "\uC218\uCD9C\uC8FC \uD658\uCC28\uC775 vs \uC678\uAD6D\uC778 \uC218\uAE09 \uBD80\uB2F4",
      value: Number((Number.isFinite(fxVal) ? fxVal : 0).toFixed(2)),
      valueText: fmtSignedPct(fxVal),
      status: fxVal <= -0.5 ? "positive" : fxVal >= 0.5 ? "danger" : "warning",
      statusLabel: fxVal <= -0.5 ? "\uC6B0\uD638" : fxVal >= 0.5 ? "\uC8FC\uC758" : "\uC911\uB9BD",
    },
  ];

  return items.map((c) => ({
    ...c,
    name: c.title,
    note: c.subtitle,
    signal: c.statusLabel,
    color: c.status === "positive" ? "#10b981" : c.status === "danger" ? "#f43f5e" : "#f59e0b",
  }));
}

const SECTOR_CATALOG = [
  { id: "power", liveKey: "power", name: "\uC804\uB825\uAE30\uAE30\u00B7\uC804\uC120 \uC778\uD504\uB77C", keywords: ["\uCD08\uACE0\uC555\uBCC0\uC555\uAE30", "\uC804\uB825\uB9DD\uAD50\uCCB4", "AI\uC804\uB825\uC218\uC694"], policyKey: "us_grid", baseScore: 78, capBelow240: 14, watchMetrics: "\uBBF8\uAD6D \uBCC0\uC555\uAE30 \uB9AC\uB4DC\uD0C0\uC784\u00B7\uC218\uCD9C \uB2E8\uAC00", flowSignal: "\uAE30\uAD00\u00B7\uC678\uAD6D\uC778 \uC218\uAE09 \uC720\uC785" },
  { id: "semi", liveKey: "semiconductor", name: "\uBC18\uB3C4\uCCB4\u00B7AI \uC778\uD504\uB77C", keywords: ["HBM\u00B7\uBA54\uBAA8\uB9AC", "AI\uC11C\uBC84", "\uC804\uB7B5\uC0B0\uC5C5"], policyKey: "k_chips", baseScore: 76, capBelow240: 16, watchMetrics: "HBM \uCD9C\uD558\u00B7\uD544\uB77C\uB378\uD53C\uC544 \uBC18\uB3C4\uCCB4", flowSignal: "\uC678\uAD6D\uC778 \uC21C\uB9E4\uC218 \uCD94\uC774" },
  { id: "finance", liveKey: "finance", name: "\uAE08\uC735\u00B7\uC9C0\uC8FC\u00B7\uBC38\uB958\uC5C5", keywords: ["\uC8FC\uC8FC\uD658\uC6D0", "\uC790\uC0AC\uC8FC\uC18C\uAC01", "\uACE0\uBC30\uB2F9"], policyKey: "valueup", baseScore: 73, capBelow240: 15, watchMetrics: "\uBC30\uB2F9\uC131\uD5A5\u00B7\uC790\uC0AC\uC8FC \uC18C\uAC01 \uACF5\uC2DC", flowSignal: "\uC7A5\uAE30 \uAE30\uAD00\u00B7\uBC30\uB2F9 \uC218\uAE09" },
  { id: "auto", liveKey: "auto", name: "\uC790\uB3D9\uCC28\u00B7\uC218\uCD9C \uBC38\uB958\uC5C5", keywords: ["\uC218\uCD9C\uBAA8\uBA58\uD140", "\uD658\uC728\uD6A8\uACFC", "\uC8FC\uC8FC\uD658\uC6D0"], policyKey: "valueup", baseScore: 69, capBelow240: 12, watchMetrics: "\uBBF8\uAD6D \uD310\uB9E4\u00B7\uD558\uC774\uBE0C\uB9AC\uB4DC \uB9AD\uC2A4", flowSignal: "\uC218\uCD9C\uC8FC \uC218\uAE09 \uB85C\uD14C\uC774\uC158" },
  { id: "defense", liveKey: "defense", name: "\uBC29\uC0B0\u00B7\uC548\uBCF4 \uC218\uCD9C", keywords: ["\uC218\uC8FC\uC794\uACE0", "\uAE00\uB85C\uBC8C\uBC29\uC0B0", "\uC9C0\uC815\uD559"], policyKey: "defense_tariff", baseScore: 68, capBelow240: 12, watchMetrics: "\uC2E0\uADDC \uC218\uC8FC\u00B7\uC778\uB3C4 \uC77C\uC815", flowSignal: "\uD14C\uB9C8\u00B7\uC218\uC8FC \uBAA8\uBA58\uD140 \uC218\uAE09" },
  { id: "solid_battery", liveKey: "battery", name: "2\uCC28\uC804\uC9C0\u00B7\uCC28\uC138\uB300 \uBC30\uD130\uB9AC", keywords: ["ESS\uC218\uC694", "\uC804\uACE0\uCCB4\u00B7\uC18C\uC7AC", "\uB099\uD3ED\uACFC\uB300\uC810\uAC80"], policyKey: "k_chips", baseScore: 64, capBelow240: 10, watchMetrics: "\uC591\uADF9\uC7AC \uC2A4\uD504\uB808\uB4DC\u00B7ESS \uBC1C\uC8FC", flowSignal: "\uB099\uD3ED\uACFC\uB300 \uB2E8\uAE30 \uC218\uAE09" },
  { id: "robot", liveKey: "semiconductor", name: "\uB85C\uBD07\u00B7\uD53C\uC9C0\uCEEC AI", keywords: ["\uAD6C\uB3D9\uBD80\u00B7\uC561\uCD94\uC5D0\uC774\uD130", "\uC790\uB3D9\uD654", "\uC131\uC7A5\uD14C\uB9C8"], policyKey: "fed_cut", baseScore: 63, capBelow240: 9, watchMetrics: "\uD734\uBA38\uB178\uC774\uB4DC\u00B7\uC790\uB3D9\uD654 \uD22C\uC790", flowSignal: "\uC131\uC7A5 \uD14C\uB9C8 \uC218\uAE09" },
  { id: "bio", liveKey: "finance", name: "\uC81C\uC57D\u00B7\uBC14\uC774\uC624", keywords: ["\uAE08\uB9AC\uBBFC\uAC10\uB3C4", "\uAE30\uC220\uC218\uCD9C", "\uD0A4\uB9DE\uCD94\uAE30\uD6C4\uBCF4"], policyKey: "fed_cut", baseScore: 61, capBelow240: 10, watchMetrics: "\uC784\uC0C1 \uB9C8\uC77C\uC2A4\uD1A4\u00B7\uAE08\uB9AC \uBC29\uD5A5", flowSignal: "\uC21C\uD658\uB9E4 \uC218\uAE09 \uC810\uAC80" },
  { id: "foldable", liveKey: "semiconductor", name: "IT\uBD80\uD488\u00B7\uD3F4\uB354\uBE14 \uBC38\uB958\uCCB4\uC778", keywords: ["\uD78C\uC9C0\u00B7FPCB", "\uC2E0\uC81C\uD488\uC0AC\uC774\uD074", "\uC21C\uD658\uB9E4"], policyKey: "tax_abolish", baseScore: 59, capBelow240: 8, watchMetrics: "\uC2E0\uC81C\uD488 \uCD9C\uD558\u00B7\uBD80\uD488 \uB2E8\uAC00", flowSignal: "\uC911\uC18C\uD615 \uBD80\uD488 \uC218\uAE09" },
  { id: "battery_ess", liveKey: "battery", name: "\uC5D0\uB108\uC9C0\uC800\uC7A5\u00B7\uADF8\uB9B0\uC804\uD658", keywords: ["ESS", "\uC804\uB825\uACC4\uD1B5", "\uC911\uC7A5\uAE30\uD14C\uB9C8"], policyKey: "us_grid", baseScore: 58, capBelow240: 8, watchMetrics: "\uC804\uB825\uACC4\uD1B5 \uC5F0\uACC4\u00B7ESS \uC218\uC694", flowSignal: "\uC911\uC7A5\uAE30 \uC218\uAE09 \uC810\uAC80" },
];

export function calculateSectorRotation({
  metrics = {},
  activePolicies = {},
  mySectorWeights = {},
  pinnedSectors = [],
  sectorCalcMode = "total",
  recommendedStock,
  recommendedEquity,
  liveSectors = {},
  regimeId = "flow_lead",
} = {}) {
  const baseEquity = Number(recommendedStock ?? recommendedEquity ?? 75);
  const safeEquity = Number.isFinite(baseEquity) ? baseEquity : 75;
  const poolBudget = sectorCalcMode === "stockOnly" ? 100 : clampInt(safeEquity, 20, 90);

  const scored = SECTOR_CATALOG.map((sec) => {
    const live = liveSectors?.[sec.liveKey] || null;
    const has240 = typeof live?.above240 === "boolean";
    const above240 = has240 ? live.above240 : null;
    const ma240Diff = typeof live?.ma240DiffPct === "number" && Number.isFinite(live.ma240DiffPct) ? live.ma240DiffPct : 0;
    const rawChange = typeof live?.changePct === "number" && Number.isFinite(live.changePct) ? live.changePct : Number(metrics.kospiNight ?? 0);
    const changePct = Number.isFinite(rawChange) ? rawChange : 0;

    let score = sec.baseScore + changePct * 4;
    if (activePolicies?.[sec.policyKey]) score += 5;
    if (activePolicies?.tax_abolish) score += 2;

    const reasons = [];
    if (has240) {
      if (above240) {
        score += 7;
        reasons.push("240\uC77C\uC120 \uC0C1\uD68C(" + (ma240Diff >= 0 ? "+" : "") + ma240Diff.toFixed(1) + "%)\uB85C \uC7A5\uAE30 \uCD94\uC138 \uC9C0\uC9C0");
      } else {
        score -= 5;
        reasons.push("240\uC77C\uC120 \uD558\uD68C(" + ma240Diff.toFixed(1) + "%)\uB85C \uCD94\uC138 \uD68C\uBCF5\u00B7\uC218\uAE09 \uD655\uC778 \uD544\uC694");
      }
    } else {
      reasons.push("\uAE30\uC900 \uC9C0\uD45C \uCD94\uC138\u00B7\uC218\uAE09 \uC2E0\uD638 \uBC18\uC601");
    }

    if (activePolicies?.[sec.policyKey]) reasons.push("\uD65C\uC131\uD654 \uC815\uCC45 \uC218\uD61C \uBC18\uC601");
    if (regimeId === "catchup_rotation" && has240 && !above240 && ma240Diff > -18) {
      score += 4;
      reasons.push("\uBC18\uB4F1 \uD655\uC0B0\uAE30 \uB099\uD3ED\uACFC\uB300 \uD0A4\uB9DE\uCD94\uAE30 \uD6C4\uBCF4 \uC810\uAC80");
    }

    const momentumScore = clampInt(score, 30, 99);
    const isPinned = Array.isArray(pinnedSectors) && pinnedSectors.includes(sec.id);
    const policyTags = activePolicies?.[sec.policyKey] ? [sec.policyKey] : [];

    return {
      ...sec,
      tags: sec.keywords,
      policyTags,
      score: momentumScore,
      momentumScore,
      above240,
      ma240DiffPct: Number(ma240Diff.toFixed(1)),
      changePct: Number(changePct.toFixed(2)),
      isPinned,
      isNewLeader: false,
      rationale: reasons.slice(0, 2).join(" \u00B7 "),
    };
  });

  scored.sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    return b.score - a.score;
  });

  const top6Raw = scored.slice(0, 6);
  const totalScore = top6Raw.reduce((sum, item) => sum + item.score, 0) || 1;

  let rawWeights = top6Raw.map((item) => {
    const exact = (item.score / totalScore) * poolBudget;
    const capped = item.above240 === false ? Math.min(exact, item.capBelow240) : exact;
    return clampInt(capped, 2, 35);
  });

  let diff = poolBudget - rawWeights.reduce((a, b) => a + b, 0);
  let guard = 0;
  while (diff !== 0 && guard < 100) {
    for (let i = 0; i < rawWeights.length && diff !== 0; i++) {
      const item = top6Raw[i];
      if (diff > 0) {
        const maxAllowed = item.above240 === false ? item.capBelow240 : 35;
        if (rawWeights[i] < maxAllowed) { rawWeights[i] += 1; diff -= 1; }
      } else if (diff < 0 && rawWeights[i] > 2) {
        rawWeights[i] -= 1; diff += 1;
      }
    }
    guard += 1;
  }

  const top6 = top6Raw.map((item, idx) => {
    const recommendedPct = rawWeights[idx];
    const myPct = clampInt(mySectorWeights?.[item.id] ?? 0, 0, 100);
    const diffPct = recommendedPct - myPct;
    const action = diffPct >= 3 ? "\uBE44\uC911 \uD655\uB300" : diffPct <= -3 ? "\uBE44\uC911 \uCD95\uC18C" : "\uBE44\uC911 \uC720\uC9C0";
    const actionLabel = diffPct >= 3 ? "+" + diffPct + "%p \uD655\uB300" : diffPct <= -3 ? diffPct + "%p \uCD95\uC18C" : (diffPct >= 0 ? "+" : "") + diffPct + "%p \uC720\uC9C0";
    return {
      ...item,
      rank: idx + 1,
      recommendedPct,
      recommendedWeight: recommendedPct,
      myPct,
      currentWeight: myPct,
      diffPct,
      gapPctp: diffPct,
      action,
      actionLabel,
      cappedBy240: item.above240 === false && recommendedPct >= item.capBelow240,
    };
  });

  const outsideTop6 = scored.slice(6).map((item, idx) => {
    const myPct = clampInt(mySectorWeights?.[item.id] ?? 0, 0, 100);
    return {
      ...item,
      rank: idx + 7,
      recommendedPct: 0,
      recommendedWeight: 0,
      myPct,
      currentWeight: myPct,
      diffPct: -myPct,
      gapPctp: -myPct,
      action: "\uBE44\uC911 \uC720\uC9C0",
      actionLabel: "\uD6C4\uC21C\uC704 \uAD00\uCC30",
      cappedBy240: false,
    };
  });

  return {
    top6,
    outsideTop6,
    allSectors: [...top6, ...outsideTop6],
  };
}

export function buildAdvisorGuidance(arg1 = {}, arg2 = [], arg3 = 15) {
  const hasAllocationObj = arg1 && typeof arg1 === "object" && "recommendedCash" in arg1;
  const allocation = hasAllocationObj ? arg1 : (arg1?.allocation || {});
  const topSectors = Array.isArray(arg1?.topSectors) ? arg1.topSectors : (Array.isArray(arg2) ? arg2 : []);
  const currentCash = clampInt(arg1?.myCashPct ?? arg3 ?? 15, 0, 100);
  const targetCash = clampInt(allocation.recommendedCash ?? 25, 10, 60);
  const targetEquity = 100 - targetCash;
  const cashGap = targetCash - currentCash;
  const regimeId = allocation.regime?.id || "flow_lead";
  const tone = regimeId === "theme_defense" ? "danger" : regimeId === "catchup_rotation" ? "warning" : "positive";
  const subline =
    regimeId === "theme_defense"
      ? "Defensive Cash Buffer · Volatility Watch"
      : regimeId === "catchup_rotation"
        ? "Broadening Rotation · Catch-up Balance"
        : "Liquidity & Flow-Led Rebound";

  const leaders = topSectors
    .slice(0, 3)
    .map((s) => s.name + "(" + (s.recommendedPct ?? s.recommendedWeight ?? 0) + "%)")
    .join(", ");

  const reasons = [
    "\uD604\uC7AC \uAD6D\uBA74(" + (allocation.regime?.badge || "\uC218\uAE09 \uC8FC\uB3C4 \uBC18\uB4F1 \uAD6D\uBA74") + ") \uAE30\uC900 \uAD8C\uC7A5 \uD604\uAE08 " + targetCash + "% \u00B7 \uC8FC\uC2DD " + targetEquity + "%",
    leaders ? "\uC6B0\uC120 \uC810\uAC80 \uC139\uD130 TOP 3: " + leaders : "\uC0C1\uC704 \uC139\uD130 240\uC77C\uC120 \uCD94\uC138\uC640 \uC218\uAE09 \uC720\uC785 \uC810\uAC80",
    cashGap >= 3
      ? "\uD604\uAE08 \uBE44\uC911 \uAD8C\uC7A5\uCE58 \uB300\uBE44 -" + cashGap + "%p \uBD80\uC871 (\uBC18\uB4F1 \uC2DC \uBD84\uD560 \uD604\uAE08\uD654 \uAD8C\uC7A5)"
      : cashGap <= -3
        ? "\uD604\uAE08 \uBE44\uC911 \uAD8C\uC7A5\uCE58 \uB300\uBE44 +" + Math.abs(cashGap) + "%p \uC5EC\uC720 (1% \uB2E8\uC704 \uBD84\uD560 \uB9E4\uC218 \uAC00\uB2A5)"
        : "\uD604\uAE08 \uBE44\uC911 \uAD8C\uC7A5 \uBC94\uC704 \uC548\uC815 (\uC139\uD130 \uD3B8\uCC28 \u00B13%p\uB9CC \uC870\uC808)",
  ];

  const holderMsg =
    regimeId === "theme_defense"
      ? "\uBCC0\uB3D9\uC131 \uACBD\uACC4 \uAD6C\uAC04\uC785\uB2C8\uB2E4. 240\uC77C\uC120 \uD558\uD68C \uC139\uD130\uC640 \uACFC\uB300 \uBCF4\uC720 \uC885\uBAA9\uC740 \uBC18\uB4F1 \uC2DC \uBD84\uD560 \uCD95\uC18C\uD574 \uD604\uAE08 " + targetCash + "% \uBC84\uD37C\uB97C \uBA3C\uC800 \uD655\uBCF4\uD558\uC138\uC694."
      : regimeId === "catchup_rotation"
        ? "\uAE09\uB4F1\uD55C \uC8FC\uB3C4 \uC139\uD130\uB294 \uBAA9\uD45C \uBE44\uC911 \uCD08\uACFC\uBD84(+3%p \uC774\uC0C1)\uB9CC \uC77C\uBD80 \uCC28\uC775 \uC2E4\uD604\uD558\uACE0, 240\uC77C\uC120 \uC9C0\uC9C0\uAC00 \uD655\uC778\uB418\uB294 \uD0A4\uB9DE\uCD94\uAE30 \uC139\uD130\uB85C \uADE0\uD615\uC744 \uB9DE\uCD94\uC138\uC694."
        : "\uC218\uAE09\u00B7\uC2E4\uC801 \uC8FC\uB3C4 \uC139\uD130(" + (leaders || "TOP 3") + ") \uC911\uC2EC \uBCF4\uC720\uB97C \uC720\uC9C0\uD558\uB418, \uBAA9\uD45C \uBE44\uC911\uBCF4\uB2E4 \uD06C\uAC8C \uBC8C\uC5B4\uC9C4 \uC139\uD130\uB9CC 1~2% \uB2E8\uC704\uB85C \uB9AC\uBC38\uB7F0\uC2F1\uD558\uC138\uC694.";

  const waiterMsg =
    cashGap <= -3
      ? "\uAD8C\uC7A5 \uD604\uAE08(" + targetCash + "%)\uBCF4\uB2E4 \uB300\uAE30 \uD604\uAE08\uC774 " + Math.abs(cashGap) + "%p \uB9CE\uC2B5\uB2C8\uB2E4. \uCD94\uACA9 \uB9E4\uC218\uB294 \uD53C\uD558\uACE0 240\uC77C\uC120 \uC0C1\uD68C \uC0C1\uC704 \uC139\uD130\uBD80\uD130 2~3\uD68C\uC5D0 \uB098\uB220 \uBD84\uD560 \uC9C4\uC785\uD558\uC138\uC694."
      : "\uD604\uC7AC \uD604\uAE08(" + currentCash + "%) \uC218\uC900\uC5D0\uC11C\uB294 \uBB34\uB9AC\uD55C \uCD94\uAC00 \uB9E4\uC218\uBCF4\uB2E4 \uC8FC\uC694 \uAC70\uC2DC \uC77C\uC815(CPI\u00B7FOMC) \uD1B5\uACFC\uC640 \uC678\uAD6D\uC778\u00B7\uAE30\uAD00 \uC218급 \uC5F0\uC18D\uC131\uC744 \uD655\uC778\uD55C \uB4A4 \uC9C4\uC785\uD558\uC138\uC694.";

  return {
    headline: allocation.regime?.badge || "\uB370\uC774\uD130 \uAE30\uBC18 \uD3EC\uD2B8\uD3F4\uB9AC\uC624 \uAC00\uC774\uB4DC",
    subline,
    tone,
    summary: allocation.regime?.summary || "\uC7A5\uC804 \uB9E4\uD06C\uB85C \uC9C0\uD45C\uC640 \uAD6D\uB0B4 \uC139\uD130 \uCD94\uC138\uB97C \uBC18\uC601\uD55C \uBC30\uBD84 \uAE30\uC900\uC785\uB2C8\uB2E4.",
    holderMsg,
    waiterMsg,
    actions: reasons,
    reasons,
  };
}

export function buildRebalancingGuide(arg1 = {}, arg2 = 15) {
  let currentCash;
  let targetCash;
  if (typeof arg1 === "number") {
    targetCash = clampInt(arg1, 10, 60);
    currentCash = clampInt(arg2, 0, 100);
  } else {
    currentCash = clampInt(arg1?.myCashPct ?? 15, 0, 100);
    targetCash = clampInt(arg1?.recommendedCash ?? 25, 10, 60);
  }

  const targetEquity = Math.max(0, 100 - targetCash);
  const currentEquity = Math.max(0, 100 - currentCash);
  const diff = targetCash - currentCash;

  if (Math.abs(diff) < 3) {
    return {
      status: "optimal",
      title: "\uD604\uC7AC \uD604\uAE08 \uBE44\uC911\uC774 \uAD8C\uC7A5 \uBC94\uC704 \uB0B4\uC5D0 \uC788\uC2B5\uB2C8\uB2E4",
      detail: "\uB0B4 \uD604\uAE08 \uBE44\uC911(" + currentCash + "%)\uACFC \uAD8C\uC7A5 \uD604\uAE08 \uBE44\uC911(" + targetCash + "%) \uCC28\uC774\uAC00 " + Math.abs(diff) + "%p\uB85C \uC548\uC815\uC801\uC785\uB2C8\uB2E4. \uC7A6\uC740 \uB9E4\uB9E4 \uB300\uC2E0 \uC139\uD130 \uD3B8\uCC28(\u00B13%p \uC774\uC0C1)\uB9CC \uD655\uC778\uD558\uC138\uC694.",
    };
  }

  if (diff > 0) {
    const sellStockShare = currentEquity > 0 ? Math.min(100, Math.round((diff / currentEquity) * 100)) : 0;
    return {
      status: "raise_cash",
      title: "\uD604\uAE08 \uBE44\uC911\uC744 +" + diff + "%p \uD655\uB300\uD558\uC138\uC694 (" + currentCash + "% \u2192 " + targetCash + "%)",
      detail: "\uBCF4\uC720 \uC8FC\uC2DD\uC758 \uC57D " + sellStockShare + "% \uC218\uC900\uC744 \uBD84\uD560 \uD604\uAE08\uD654\uD574 \uBAA9\uD45C \uD604\uAE08(" + targetCash + "%)\u00B7\uC8FC\uC2DD(" + targetEquity + "%) \uAD6C\uC870\uC5D0 \uB9DE\uCD94\uB294 \uAE30\uC900\uC785\uB2C8\uB2E4.",
    };
  }

  const deployCashShare = currentCash > 0 ? Math.min(100, Math.round((Math.abs(diff) / currentCash) * 100)) : 0;
  return {
    status: "deploy_cash",
    title: "\uB300\uAE30 \uD604\uAE08\uC758 \uC57D " + deployCashShare + "%\uB97C \uBD84\uD560 \uD65C\uC6A9\uD560 \uC218 \uC785\uB2C8\uB2E4 (" + currentCash + "% \u2192 " + targetCash + "%)",
    detail: "\uAD8C\uC7A5 \uD604\uAE08(" + targetCash + "%) \uB300\uBE44 \uC5EC\uC720 \uD604\uAE08\uC774 " + Math.abs(diff) + "%p \uC788\uC2B5\uB2C8\uB2E4. 240\uC77C\uC120 \uC9C0\uC9C0\u00B7\uC218\uAE09 \uC720\uC785\uC774 \uD655\uC778\uB418\uB294 \uC0C1\uC704 \uC139\uD130\uBD80\uD130 1% \uB2E8\uC704\uB85C \uB098\uB204\uC5B4 \uAC80\uD1A0\uD558\uC138\uC694.",
  };
}
