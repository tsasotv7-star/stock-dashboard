const clampInt = (val, min, max) => Math.max(min, Math.min(max, Math.round(Number.isFinite(val) ? val : min)));

const fmtNum = (v, dec = 2) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return "0.00";
  return n.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });
};

const fmtSignedPct = (v) => {
  const n = Number(v ?? 0);
  const safe = Number.isFinite(n) ? n : 0;
  return (safe > 0 ? "+" : "") + safe.toFixed(2) + "%";
};

const fmtPriceAndPct = (price, changePct, { dec = 2, suffix = "", pctOnly = false } = {}) => {
  const pctText = fmtSignedPct(changePct);
  if (pctOnly || price === null || price === undefined || !Number.isFinite(Number(price))) {
    return pctText;
  }
  return fmtNum(price, dec) + suffix + " (" + pctText + ")";
};

export function stabilizeAllocationWithHysteresis(prevCommitted, candidate, { minCashDelta = 3, force = false } = {}) {
  if (!candidate) return prevCommitted;
  if (force || !prevCommitted) {
    return {
      ...candidate,
      committedAt: new Date().toISOString(),
      wasHeldByThreshold: false,
    };
  }

  const prevCash = Number(prevCommitted.recommendedCash ?? 25);
  const nextCash = Number(candidate.recommendedCash ?? 25);
  const cashDelta = Math.abs(nextCash - prevCash);
  const regimeChanged = prevCommitted.regime?.id !== candidate.regime?.id;

  if (cashDelta >= minCashDelta || regimeChanged) {
    return {
      ...candidate,
      committedAt: new Date().toISOString(),
      wasHeldByThreshold: false,
    };
  }

  const keptCash = prevCash;
  const keptStock = 100 - keptCash;
  return {
    ...prevCommitted,
    sentimentScore: candidate.sentimentScore,
    eventBuffer: candidate.eventBuffer,
    activePolicyCount: candidate.activePolicyCount,
    above240Ratio: candidate.above240Ratio,
    above240Count: candidate.above240Count,
    total240Checked: candidate.total240Checked,
    recommendedCash: keptCash,
    recommendedStock: keptStock,
    recommendedEquity: keptStock,
    wasHeldByThreshold: true,
    pendingCashCandidate: nextCash,
  };
}

export function detectMarketRegime(metrics = {}, sectorStats = {}) {
  const nasdaq = Number(metrics.nasdaqFutures ?? 0);
  const kospiNight = Number(metrics.kospiNight ?? 0);
  const vix = Number(metrics.vix ?? 18);
  const above240Ratio = Number(sectorStats.above240Ratio ?? 0.4);
  const avgMomentum = Number(sectorStats.avgMomentum ?? 60);

      if (vix >= 26 && above240Ratio < 0.25) {
    return {
      id: "oversold_split_buy",
      badge: "단기 낙폭과대 · 분할매수 검토",
      summary: "단기 급락으로 낙폭과대 구간에 진입했습니다. 한 번에 큰 금액을 넣기보다 3~4회 나누어 분할매수를 검토하세요.",
      cashBias: 5,
      roleFocus: "3~4회 분할매수 · 240일선 안정 섹터 선별",
    };
  }

  if (vix >= 25 || (nasdaq < -1.0 && kospiNight < -0.8) || above240Ratio < 0.25) {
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

export function calculateAllocation(metrics = {}, activePolicies = {}, calendarEvents = {}, sectorLiveMap = {}, baseCashAnchor = 20) {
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
  const safeAnchor = Number.isFinite(Number(baseCashAnchor)) ? Number(baseCashAnchor) : 20;
  const anchorOffset = safeAnchor - 20;
  const baseCash = (safeAnchor + 22) - ((sentimentScore - 50) * 0.45) + policyCashDelta + regime.cashBias + eventBuffer + anchorOffset * 0.25;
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
  const kospiObj = liveMacro?.kospi || {};
  const kosdaqObj = liveMacro?.kosdaq || {};
  const nqObj = liveMacro?.nasdaqFut || {};
  const spObj = liveMacro?.sp500 || liveMacro?.sp500Fut || {};
  const soxObj = liveMacro?.sox || liveMacro?.semiconductor || {};
  const vixObj = liveMacro?.vix || {};
  const tnObj = liveMacro?.us10y || {};
  const fxObj = liveMacro?.usdkrw || {};
  const wtiObj = liveMacro?.wti || liveMacro?.oil || {};
  const goldObj = liveMacro?.gold || {};

  const kospiPct = Number(kospiObj.changePct ?? metrics.kospiNight ?? 0);
  const kospiPrice = kospiObj.price ?? null;

  const kosdaqPct = Number(kosdaqObj.changePct ?? (kospiPct * 0.85));
  const kosdaqPrice = kosdaqObj.price ?? null;

  const nqPct = Number(nqObj.changePct ?? metrics.nasdaqFutures ?? 0);
  const nqPrice = nqObj.price ?? null;

  const spPct = Number(spObj.changePct ?? (nqPct * 0.72));
  const spPrice = spObj.price ?? null;

  const soxPct = Number(soxObj.changePct ?? (nqPct * 1.15));
  const soxPrice = soxObj.price ?? null;

  const vixPrice = Number(vixObj.price ?? metrics.vix ?? 17);
  const vixPct = Number(vixObj.changePct ?? 0);

  const tnPrice = Number(tnObj.price ?? metrics.us10y ?? 4.1);
  const tnPct = Number(tnObj.changePct ?? 0);

  const fxPct = Number(fxObj.changePct ?? metrics.usdkrwChange ?? 0);
  const fxPrice = fxObj.price ?? null;

  const wtiPct = Number(wtiObj.changePct ?? 0);
  const wtiPrice = wtiObj.price ?? null;

  const goldPct = Number(goldObj.changePct ?? 0);
  const goldPrice = goldObj.price ?? null;

  const rawCards = [
    {
      key: "kospiIndex",
      symbol: kospiObj.symbol || "^KS11",
      title: "\uCF54\uC2A4\uD53C (KOSPI)",
      subtitle: "\uB300\uD615\uC8FC \u00B7 \uC678\uAD6D\uC778\u00B7\uAE30\uAD00 \uC218\uAE09 \uAE30\uC900",
      value: Number(kospiPct.toFixed(2)),
      valueText: fmtPriceAndPct(kospiPrice, kospiPct, { dec: 2 }),
      status: kospiPct >= 0.5 ? "positive" : kospiPct <= -0.5 ? "danger" : "warning",
      statusLabel: kospiPct >= 0.5 ? "\uC6B0\uD638" : kospiPct <= -0.5 ? "\uC8FC\uC758" : "\uC911\uB9BD",
    },
    {
      key: "kosdaqIndex",
      symbol: kosdaqObj.symbol || "^KQ11",
      title: "\uCF54\uC2A4\uB2E5 (KOSDAQ)",
      subtitle: "\uC131\uC7A5\uC8FC \u00B7 \uCF54\uC2A4\uB2E5 \uC218\uAE09 \uD14C\uC774\uB514 \uC2EC\uB9AC",
      value: Number(kosdaqPct.toFixed(2)),
      valueText: fmtPriceAndPct(kosdaqPrice, kosdaqPct, { dec: 2 }),
      status: kosdaqPct >= 0.6 ? "positive" : kosdaqPct <= -0.6 ? "danger" : "warning",
      statusLabel: kosdaqPct >= 0.6 ? "\uC6B0\uD638" : kosdaqPct <= -0.6 ? "\uC8FC\uC758" : "\uC911\uB9BD",
    },
    {
      key: "nasdaqFutures",
      symbol: nqObj.symbol || "NQ=F",
      title: "\uB098\uC2A4\uB2E5100 \uC120\uBB3C",
      subtitle: "\uBBF8\uAD6D \uAE30\uC220\uC8FC \u00B7 \uC57C\uAC04 \uC704\uD5D8\uC120\uD638",
      value: Number(nqPct.toFixed(2)),
      valueText: fmtPriceAndPct(nqPrice, nqPct, { dec: 2 }),
      status: nqPct >= 0.5 ? "positive" : nqPct <= -0.5 ? "danger" : "warning",
      statusLabel: nqPct >= 0.5 ? "\uC6B0\uD638" : nqPct <= -0.5 ? "\uC8FC\uC758" : "\uC911\uB9BD",
    },
    {
      key: "sp500Futures",
      symbol: spObj.symbol || "^GSPC",
      title: "S&P 500 \uC9C0\uC218",
      subtitle: "\uBBF8\uAD6D \uB300\uD615\uC9C0\uC218 \u00B7 \uB9E4\uD06C\uB85C \uD3EC\uC9C0\uC158",
      value: Number(spPct.toFixed(2)),
      valueText: fmtPriceAndPct(spPrice, spPct, { dec: 2 }),
      status: spPct >= 0.4 ? "positive" : spPct <= -0.4 ? "danger" : "warning",
      statusLabel: spPct >= 0.4 ? "\uC6B0\uD638" : spPct <= -0.4 ? "\uC8FC\uC758" : "\uC911\uB9BD",
    },
    {
      key: "soxIndex",
      symbol: soxObj.symbol || "^SOX",
      title: "\uD544\uB77C\uB378\uD53C\uC544 \uBC18\uB3C4\uCCB4",
      subtitle: "AI\u00B7HBM \uBC18\uB3C4\uCCB4 \uC139\uD130 \uC218\uAE09 \uD575\uC2EC",
      value: Number(soxPct.toFixed(2)),
      valueText: fmtPriceAndPct(soxPrice, soxPct, { dec: 2 }),
      status: soxPct >= 0.8 ? "positive" : soxPct <= -0.8 ? "danger" : "warning",
      statusLabel: soxPct >= 0.8 ? "\uC6B0\uD638" : soxPct <= -0.8 ? "\uC8FC\uC758" : "\uC911\uB9BD",
    },
    {
      key: "vix",
      symbol: vixObj.symbol || "^VIX",
      title: "VIX \uBCC0\uB3D9\uC131",
      subtitle: "20pt \uC774\uC0C1 \uACBD\uACC4, 25pt \uC774\uC0C1 \uBC29\uC5B4",
      value: Number(vixPrice.toFixed(2)),
      valueText: fmtPriceAndPct(vixPrice, vixPct, { dec: 2, suffix: "pt" }),
      status: vixPrice >= 22 ? "danger" : vixPrice <= 15 ? "positive" : "warning",
      statusLabel: vixPrice >= 22 ? "\uACBD\uACC4" : vixPrice <= 15 ? "\uC548\uC815" : "\uC911\uB9BD",
    },
    {
      key: "us10y",
      symbol: tnObj.symbol || "^TNX",
      title: "\uBBF8 \uAD6D\uCC44 10\uB144\uBB3C",
      subtitle: "\uC2DC\uC7A5\uAE08\uB9AC \u00B7 \uC131\uC7A5\uC8FC \uD560\uC778\uC728 \uBD80\uB2F4",
      value: Number(tnPrice.toFixed(2)),
      valueText: fmtPriceAndPct(tnPrice, tnPct, { dec: 2, suffix: "%" }),
      status: tnPrice >= 4.5 ? "danger" : tnPrice <= 3.8 ? "positive" : "warning",
      statusLabel: tnPrice >= 4.5 ? "\uBD80\uB2F4" : tnPrice <= 3.8 ? "\uC6B0\uD638" : "\uC911\uB9BD",
    },
    {
      key: "usdkrwChange",
      symbol: fxObj.symbol || "KRW=X",
      title: "\uC6D0/\uB2EC\uB7EC \uD658\uC728",
      subtitle: "\uC678\uAD6D\uC778 \uC218\uAE09 \uBC0F \uC218\uCD9C\uC8FC \uD658\uCC28\uC775",
      value: Number(fxPct.toFixed(2)),
      valueText: fmtPriceAndPct(fxPrice, fxPct, { dec: 2, suffix: "\uC6D0" }),
      status: fxPct <= -0.5 ? "positive" : fxPct >= 0.5 ? "danger" : "warning",
      statusLabel: fxPct <= -0.5 ? "\uC6B0\uD638" : fxPct >= 0.5 ? "\uC8FC\uC758" : "\uC911\uB9BD",
    },
    {
      key: "wtiCrude",
      symbol: wtiObj.symbol || "CL=F",
      title: "WTI \uC6D0\uC720",
      subtitle: "\uC6D0\uC790\uC7AC\u00B7\uC778\uD50C\uB808 \u00B7 \uC815\uC81C/\uC5D0\uB108\uC9C0",
      value: Number(wtiPct.toFixed(2)),
      valueText: fmtPriceAndPct(wtiPrice, wtiPct, { dec: 2, suffix: "$" }),
      status: wtiPct >= 2.5 ? "danger" : wtiPct <= -1.5 ? "positive" : "warning",
      statusLabel: wtiPct >= 2.5 ? "\uC778\uD50C\uB808\uC8FC\uC758" : wtiPct <= -1.5 ? "\uC548\uC815" : "\uC911\uB9BD",
    },
    {
      key: "goldFutures",
      symbol: goldObj.symbol || "GC=F",
      title: "\uAE08 \uC120\uBB3C (Gold)",
      subtitle: "\uC548\uC804\uC790\uC0B0 \uC218\uC694 \u00B7 \uC2E4\uC9C8\uAE08\uB9AC \uC2E0\uD638",
      value: Number(goldPct.toFixed(2)),
      valueText: fmtPriceAndPct(goldPrice, goldPct, { dec: 2, suffix: "$" }),
      status: goldPct >= 2.0 ? "warning" : goldPct <= -1.0 ? "positive" : "warning",
      statusLabel: goldPct >= 2.0 ? "\uBC29\uC5B4" : goldPct <= -1.0 ? "\uC704\uD5D8\uC120\uD638" : "\uC911\uB9BD",
    },
  ];

  return rawCards.map((c) => ({
    ...c,
    name: c.title,
    note: c.subtitle,
    signal: c.statusLabel,
    color: c.status === "positive" ? "#10b981" : c.status === "danger" ? "#f43f5e" : "#f59e0b",
  }));
}

const SECTOR_CATALOG = [
  { id: "information_tech", liveKey: "information_tech", name: "정보기술 (IT·반도체)", keywords: ["반도체·AI", "소프트웨어", "하드웨어"], policyKey: "k_chips", baseScore: 60, capBelow240: 15, watchMetrics: "XLK 추세·AI 설비투자", flowSignal: "글로벌 성장·기술 수급" , desc: "글로벌 성장·기술 수급 흐름과 장기 추세(240일선) 및 상대강도(RS) 100선 안착 여부를 함께 확인하며 분할 접근"},
  { id: "financials", liveKey: "financials", name: "금융 (은행·보험·캐피탈)", keywords: ["금리·순이자마진", "주주환원", "자본시장"], policyKey: "valueup", baseScore: 60, capBelow240: 14, watchMetrics: "XLF 추세·장단기 금리차", flowSignal: "배당·밸류업 수급" , desc: "배당·밸류업 수급 흐름과 장기 추세(240일선) 및 상대강도(RS) 100선 안착 여부를 함께 확인하며 분할 접근"},
  { id: "health_care", liveKey: "health_care", name: "헬스케어 (제약·바이오·의료기기)", keywords: ["신약·임상", "의료기기", "방어·성장"], policyKey: "fed_cut", baseScore: 60, capBelow240: 13, watchMetrics: "XLV 추세·금리 민감도", flowSignal: "기관·방어/성장 수급" , desc: "기관·방어/성장 수급 흐름과 장기 추세(240일선) 및 상대강도(RS) 100선 안착 여부를 함께 확인하며 분할 접근"},
  { id: "consumer_discretionary", liveKey: "consumer_discretionary", name: "경기소비재 (자동차·리테일·레저)", keywords: ["소비심리", "자동차·가전", "유통·레저"], policyKey: "valueup", baseScore: 60, capBelow240: 12, watchMetrics: "XLY 추세·고용/소비 지표", flowSignal: "경기 민감 소비 수급" , desc: "경기 민감 소비 수급 흐름과 장기 추세(240일선) 및 상대강도(RS) 100선 안착 여부를 함께 확인하며 분할 접근"},
  { id: "consumer_staples", liveKey: "consumer_staples", name: "필수소비재 (식음료·생활용품)", keywords: ["방어주", "가격전가력", "생활필수품"], policyKey: "tax_abolish", baseScore: 60, capBelow240: 12, watchMetrics: "XLP 추세·인플레이션 방어력", flowSignal: "변동성 회피 방어 수급" , desc: "변동성 회피 방어 수급 흐름과 장기 추세(240일선) 및 상대강도(RS) 100선 안착 여부를 함께 확인하며 분할 접근"},
  { id: "industrials", liveKey: "industrials", name: "산업재 (전력기기·방산·항공·기계)", keywords: ["인프라·전력망", "방산·수주", "기계·운송"], policyKey: "us_grid", baseScore: 60, capBelow240: 15, watchMetrics: "XLI 추세·설비투자/수주잔고", flowSignal: "실물 경기·인프라 수급" , desc: "실물 경기·인프라 수급 흐름과 장기 추세(240일선) 및 상대강도(RS) 100선 안착 여부를 함께 확인하며 분할 접근"},
  { id: "energy", liveKey: "energy", name: "에너지 (원유·가스·정제)", keywords: ["유가·원자재", "현금흐름·배당", "지정학"], policyKey: "defense_tariff", baseScore: 60, capBelow240: 12, watchMetrics: "XLE 추세·WTI 유가 흐름", flowSignal: "인플레 헤지·원자재 수급" , desc: "인플레 헤지·원자재 수급 흐름과 장기 추세(240일선) 및 상대강도(RS) 100선 안착 여부를 함께 확인하며 분할 접근"},
  { id: "utilities", liveKey: "utilities", name: "유틸리티 (전력·가스·수도)", keywords: ["AI 전력수요", "배당·방어", "규제사업"], policyKey: "us_grid", baseScore: 60, capBelow240: 11, watchMetrics: "XLU 추세·국채금리 민감도", flowSignal: "안정 배당·전력 인프라 수급" , desc: "안정 배당·전력 인프라 수급 흐름과 장기 추세(240일선) 및 상대강도(RS) 100선 안착 여부를 함께 확인하며 분할 접근"},
  { id: "real_estate", liveKey: "real_estate", name: "부동산 (리츠·상업/물류부동산)", keywords: ["금리 민감", "배당·임대수익", "리츠"], policyKey: "fed_cut", baseScore: 60, capBelow240: 10, watchMetrics: "XLRE 추세·금리 방향성", flowSignal: "금리 인하 기대 수급" , desc: "금리 인하 기대 수급 흐름과 장기 추세(240일선) 및 상대강도(RS) 100선 안착 여부를 함께 확인하며 분할 접근"},
  { id: "materials", liveKey: "materials", name: "소재 (화학·철강·광물·배터리소재)", keywords: ["원자재 사이클", "중국 경기", "소재 스프레드"], policyKey: "k_chips", baseScore: 60, capBelow240: 12, watchMetrics: "XLB 추세·글로벌 제조업 PMI", flowSignal: "경기 순환 소재 수급" , desc: "경기 순환 소재 수급 흐름과 장기 추세(240일선) 및 상대강도(RS) 100선 안착 여부를 함께 확인하며 분할 접근"},
  { id: "communication_services", liveKey: "communication_services", name: "커뮤니케이션 서비스 (미디어·플랫폼·통신)", keywords: ["디지털 광고·AI", "플랫폼·콘텐츠", "통신"], policyKey: "kr_ai_semi_2027", baseScore: 60, capBelow240: 13, watchMetrics: "XLC 추세·광고/구독 성장률", flowSignal: "플랫폼·성장/배당 수급" , desc: "플랫폼·성장/배당 수급 흐름과 장기 추세(240일선) 및 상대강도(RS) 100선 안착 여부를 함께 확인하며 분할 접근"},
  { id: "robot", liveKey: "information_tech", name: "\uB85C\uBD07\u00B7\uD53C\uC9C0\uCEEC AI", keywords: ["\uAD6C\uB3D9\uBD80\u00B7\uC561\uCD94\uC5D0\uC774\uD130", "\uD734\uBA38\uB178\uC774\uB4DC", "\uC790\uB3D9\uD654"], policyKey: "fed_cut", baseScore: 61, capBelow240: 11, watchMetrics: "\uB85C\uBD07\u00B7AI \uC124\uBE44\uD22C\uC790", flowSignal: "\uC131\uC7A5\u00B7\uD14C\uB9C8 \uC218\uAE09" , desc: "\uC131\uC7A5\u00B7\uD14C\uB9C8 \uC218\uAE09 흐름과 장기 추세(240일선) 및 상대강도(RS) 100선 안착 여부를 함께 확인하며 분할 접근"},
  { id: "software", liveKey: "information_tech", name: "\uC18C\uD504\uD2B8\uC6E8\uC5B4\u00B7AI \uD50C\uB7AB\uD3FC", keywords: ["\uC5D4\uD130\uD504\uB77C\uC774\uC988 SW", "\uD074\uB77C\uC6B0\uB4DC\u00B7SaaS", "AI \uC194\uB8E8\uC158"], policyKey: "k_chips", baseScore: 60, capBelow240: 11, watchMetrics: "SW·AI 도입률·클라우드 매출", flowSignal: "성장·SW 수급 로테이션" , desc: "성장·SW 수급 로테이션 흐름과 장기 추세(240일선) 및 상대강도(RS) 100선 안착 여부를 함께 확인하며 분할 접근"},
  { id: "battery", liveKey: "materials", name: "2\uCC28\uC804\uC9C0\u00B7\uC804\uACE0\uCCB4\u00B7ESS", keywords: ["\uC591\uADF9\uC7AC\u00B7\uC18C\uBD80\uC7A5", "\uC804\uACE0\uCCB4 \uBC30\uD130\uB9AC", "ESS\u00B7\uC804\uB825\uC800\uC7A5"], policyKey: "k_chips", baseScore: 60, capBelow240: 11, watchMetrics: "ESS\u00B7전고체 양산·소재 스프레드", flowSignal: "2차전지·소부장 수급 로테이션" , desc: "2차전지·소부장 수급 로테이션 흐름과 장기 추세(240일선) 및 상대강도(RS) 100선 안착 여부를 함께 확인하며 분할 접근"},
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
  const poolBudget = (sectorCalcMode === "equity" || sectorCalcMode === "stockOnly") ? 100 : clampInt(safeEquity, 20, 100);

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
      ? "Defensive Cash Buffer \u00B7 Volatility Watch"
      : regimeId === "catchup_rotation"
        ? "Broadening Rotation \u00B7 Catch-up Balance"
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
      ? "\uBCC0\uB3D9\uC131 \uACBD\uACC4 \uAD6C\uAC04\uC785\uB2C8\uB2E4. 240\uC77C\uC120 \uD558\uD68C \uC139\uD130\uC640 \uACFC\uB300 \uBCF4\uC720 \uC885\uBAA9\uC740 \uBC18\uB4F1 \uC2DC \uB098\uB204\uC5B4 \uC904\uC774\uACE0, \uBAA9\uD45C \uD604\uAE08 " + targetCash + "% \uC218\uC900\uAE4C\uC9C0 \uB2E8\uACC4\uC801\uC73C\uB855 \uD604\uAE08\uC744 \uD655\uBCF4\uD558\uC138\uC694."
      : regimeId === "oversold_split_buy"
        ? "\uB2E8\uAE30 \uB099\uD3ED\uACFC\uB300 \uAD6C\uAC04\uC785\uB2C8\uB2E4. \uACF5\uD3EC \uB9E4\uB3C4\uBCF4\uB2E4 3~4\uCC28 \uBD84\uD560\uB9E4\uC218\uB97C \uAC80\uD1A0\uD558\uB418, \uD55C \uBC88\uC5D0 \uD070 \uBE44\uC911\uC744 \uC2E3\uC9C0 \uB9D0\uACE0 \uBAA9\uD45C \uD600\uAE08(" + targetCash + "%) \uC5EC\uB825\uB9CC \uB098\uB204\uC5B4 \uC6C0\uC9C1\uC774\uC138\uC694."
      : regimeId === "catchup_rotation"
        ? "\uAE09\uB4F1\uD55C \uC8FC\uB3C4 \uC139\uD130\uB294 \uBAA9\uD45C \uBE44\uC911 \uCD08\uACFC\uBD84(+3%p \uC774\uC0C1)\uB9CC \uC77C\uBD80 \uCC28\uC775 \uC2E4\uD604\uD558\uACE0, 240\uC77C\uC120 \uC9C0\uC9C0\uAC00 \uD655\uC778\uB418\uB294 \uD0A4\uB9DE\uCD94\uAE30 \uC139\uD130\uB85C \uADE0\uD615\uC744 \uB9DE\uCD94\uC138\uC694."
        : "\uC218\uAE09\u00B7\uC2E4\uC801 \uC8FC\uB3C4 \uC139\uD130(" + (leaders || "TOP 3") + ") \uC911\uC2EC \uBCF4\uC720\uB97C \uC720\uC9C0\uD558\uB418, \uBAA9\uD45C \uBE44\uC911\uBCF4\uB2E4 \uD06C\uAC8C \uBC8C\uC5B4\uC9C4 \uC139\uD130\uB9CC 1~2% \uB2E8\uC704\uB85C \uB9AC\uBC38\uB7F0\uC2F1\uD558\uC138\uC694.";

  const waiterMsg =
    cashGap <= -3
      ? "\uAD8C\uC7A5 \uD604\uAE08(" + targetCash + "%)\uBCF4\uB2E4 \uB300\uAE30 \uD604\uAE08\uC774 " + Math.abs(cashGap) + "%p \uB9CE\uC2B5\uB2C8\uB2E4. \uCD94\uACA9 \uB9E4\uC218\uB294 \uD53C\uD558\uACE0 240\uC77C\uC120 \uC0C1\uD68C \uC0C1\uC704 \uC139\uD130\uBD80\uD130 2~3\uD68C\uC5D0 \uB098\uB220 \uBD84\uD560 \uC9C4\uC785\uD558\uC138\uC694."
      : "\uD604\uC7AC \uD604\uAE08(" + currentCash + "%) \uC218\uC900\uC5D0\uC11C\uB294 \uBB34\uB9AC\uD55C \uCD94\uAC00 \uB9E4\uC218\uBCF4\uB2E4 \uC8FC\uC694 \uAC70\uC2DC \uC77C\uC815(CPI\u00B7FOMC) \uD1B5\uACFC\uC640 \uC678\uAD6D\uC778\u00B7\uAE30\uAD00 \uC218\uAE09 \uC5F0\uC18D\uC131\uC744 \uD655\uC778\uD55C \uB4A4 \uC9C4\uC785\uD558\uC138\uC694.";

  return {
    headline: allocation.regime?.badge || "\uB370\uC774\uD130 \uAE30\uBC18 \uD3EC\uD2B8\uD3F4\uB9AC\uC624 \uAC00\uC774\uB4DC",
    subline,
    tone,
    summary: allocation.regime?.summary || "\uC7A5\uC804 \uB9E4\uD06C\uB85C \uC9C0\uD45C\uC640 \uAD6D\uB0B4 \uC139\uD130 \uCD94\uC138\uB97C \uD568\uAED8 \uBC18\uC601\uD55C \uBC30\uBD84 \uAE30\uC900\uC785\uB2C8\uB2E4.",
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
