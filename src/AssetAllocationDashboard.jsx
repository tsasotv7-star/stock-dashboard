import React, { useState, useMemo, useEffect } from 'react';
import GuideView from './GuideView';
import PolicyView from './PolicyView';
import { UI_THEMES, SCENARIOS, POLICY_DEFINITIONS } from './data/marketConfig';
import { computeAutoMacroCalendar, checkScheduleUpdateNeeded } from './utils/macroCalendar';
import {
  calculateAllocation,
  buildAdvisorGuidance,
  buildIndicatorCards,
  calculateSectorRotation,
  buildRebalancingGuide,
  stabilizeAllocationWithHysteresis,
} from './utils/allocationEngine';
import { buildMetricSeries, buildSectorRsSeries } from './utils/seriesGenerator';
import {
  IconActivity,
  IconSliders,
  IconShield,
  IconAlert,
  IconCheckCircle,
  IconCalendar,
  IconPalette,
  IconPin,
} from './components/icons/DashboardIcons';
import SentimentGauge from './components/charts/SentimentGauge';
import MetricChartModal from './components/modals/MetricChartModal';
import SectorChartModal from './components/modals/SectorChartModal';

const STORAGE_KEY = 'macro_dashboard_prefs_v1';

const DEFAULT_PREFS = {
  themeKey: 'darkNavy',
  myCashPct: 15,
  baseCashBaseline: 20,
  sectorCalcMode: 'total',
  pinnedSectors: ['semi', 'solid_battery'],
  mySectorWeights: {
    semi: 25,
    power: 10,
    solid_battery: 15,
    robot: 10,
    defense: 5,
    finance: 10,
    auto: 5,
    bio: 5,
    foldable: 3,
    battery_ess: 2,
  },
  activePolicies: {
    valueup: true,
    tax_abolish: true,
    k_chips: true,
    fed_cut: false,
    us_grid: true,
    defense_tariff: false,
  },
  calendarEvents: {
    cpi: true,
    fomc: false,
    expiry: false,
  },
};

function loadSavedPrefs() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw);
    const allowedBaselines = [5, 10, 20, 30, 40, 50];
    const parsedBaseline = Number(parsed?.baseCashBaseline);
    const safeBaseline = allowedBaselines.includes(parsedBaseline)
      ? parsedBaseline
      : DEFAULT_PREFS.baseCashBaseline;

    return {
      ...DEFAULT_PREFS,
      ...parsed,
      baseCashBaseline: safeBaseline,
      mySectorWeights: { ...DEFAULT_PREFS.mySectorWeights, ...(parsed.mySectorWeights || {}) },
      activePolicies: { ...DEFAULT_PREFS.activePolicies, ...(parsed.activePolicies || {}) },
      calendarEvents: { ...DEFAULT_PREFS.calendarEvents, ...(parsed.calendarEvents || {}) },
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

const POLICY_KOREAN_LABELS = {
  fed_cut: "\uBBF8 연준 금리 인하",
  k_chips: "\uBC18도체·AI 지원",
  valueup: "\uAE30업 밸류업",
  tax_abolish: "\uC138제 혜택",
  us_grid: "\uBBF8 전력망·투자",
  defense_tariff: "\uBC29산·통상 변수",
  kr_ai_semi_2027: "2027 AI·반도체 예산",
};
const formatPolicyTag = (tag) => POLICY_KOREAN_LABELS[tag] || tag;

export default function AssetAllocationDashboard() {
  const initialPrefs = useMemo(() => loadSavedPrefs(), []);

  const [marketFeed, setMarketFeed] = useState({
    isLive: false,
    source: "Simulation / Baseline Mode",
    updatedAt: null,
    macro: {},
    sectors: {},
  });
  const [liveSyncEnabled, setLiveSyncEnabled] = useState(true);

  useEffect(() => {
    if (!liveSyncEnabled) {
      setMarketFeed((prev) => ({ ...prev, isLive: false, source: "Simulation / Baseline Mode" }));
      return;
    }
    let alive = true;
    const fetchMarketFeed = async () => {
      try {
        const res = await fetch("/api/market");
        if (!res.ok) return;
        const data = await res.json();
        if (alive && data) {
          let aux = data.auxiliaryIndicators || null;
          if (!aux) {
            try {
              const jsonRes = await fetch("./latest-market.json", { cache: "no-store" });
              if (jsonRes.ok) {
                const jsonData = await jsonRes.json();
                aux = jsonData?.auxiliaryIndicators || null;
              }
            } catch (_) {}
          }
          try {
            const nfRes = await fetch("https://yagan.picjjang.com/api/quotes.php?action=nightfutures", {
              cache: "no-store",
            });
            if (nfRes.ok) {
              const nfJson = await nfRes.json();
              if (typeof nfJson?.changePct === "number" && Number.isFinite(nfJson.changePct)) {
                aux = {
                  ...(aux || {}),
                  kospiNightFuture: {
                    ...(aux?.kospiNightFuture || {}),
                    price: typeof nfJson.price === "number" ? Number(nfJson.price.toFixed(2)) : aux?.kospiNightFuture?.price ?? null,
                    change: typeof nfJson.change === "number" ? Number(nfJson.change.toFixed(2)) : aux?.kospiNightFuture?.change ?? null,
                    valuePct: Number(nfJson.changePct.toFixed(2)),
                    updatedAt: typeof nfJson.updated === "string" ? nfJson.updated + " KST" : aux?.kospiNightFuture?.updatedAt,
                    intervalLabel: "5분 단위 갱신",
                    sourceNote: "실시간 반영",
                  },
                };
              }
            }
          } catch (_) {}
          setMarketFeed({
            isLive: Boolean(data.isLive),
            source: data.source || (data.isLive ? "Yahoo Finance Market Feed" : "Simulation / Baseline Mode"),
            updatedAt: data.updatedAt || new Date().toISOString(),
            macro: data.macro || {},
            sectors: data.sectors || {},
            auxiliaryIndicators: aux,
          });
        }
      } catch (_) {}
    };
    fetchMarketFeed();
    const timer = setInterval(fetchMarketFeed, 300000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [liveSyncEnabled]);

  const liveMetricsPatch = useMemo(() => {
    const m = marketFeed.macro || {};
    const patch = {};
    if (typeof m.nasdaqFut?.changePct === "number") patch.nasdaqFutures = m.nasdaqFut.changePct;
    if (typeof m.kospi?.changePct === "number") patch.kospiNight = m.kospi.changePct;
    if (typeof m.vix?.price === "number") patch.vix = m.vix.price;
    if (typeof m.us10y?.price === "number") patch.us10y = m.us10y.price;
    if (typeof m.usdkrw?.changePct === "number") patch.usdkrwChange = m.usdkrw.changePct;
    return patch;
  }, [marketFeed]);

  const [activeTab, setActiveTab] = useState('macro');
  const [pageView, setPageView] = useState('dashboard');
  const [infoSubTab, setInfoSubTab] = useState("schedule");
  const [themeKey, setThemeKey] = useState(initialPrefs.themeKey);
  const [showThemeMenu, setShowThemeMenu] = useState(false);

  const [activeScenario, setActiveScenario] = useState('neutral');
  const [metrics, setMetrics] = useState(SCENARIOS.neutral.metrics);
  const activeMetrics = useMemo(
    () => ({ ...metrics, ...(liveSyncEnabled ? liveMetricsPatch : {}) }),
    [metrics, liveSyncEnabled, liveMetricsPatch]
  );

  const [calendarEvents, setCalendarEvents] = useState(initialPrefs.calendarEvents);
  const autoMacroCalendar = useMemo(() => computeAutoMacroCalendar(new Date(), 3), []);
  const scheduleUpdateStatus = useMemo(() => checkScheduleUpdateNeeded(new Date(), 60), []);
  useEffect(() => {
    setCalendarEvents((prev) => {
      const next = autoMacroCalendar.autoEvents;
      if (
        prev?.cpi === next.cpi &&
        prev?.fomc === next.fomc &&
        prev?.expiry === next.expiry
      ) {
        return prev;
      }
      return { ...prev, ...next };
    });
  }, [autoMacroCalendar]);
  const [activePolicies, setActivePolicies] = useState(initialPrefs.activePolicies);
  const [myCashPct, setMyCashPct] = useState(initialPrefs.myCashPct);
  const [baseCashBaseline, setBaseCashBaseline] = useState(initialPrefs.baseCashBaseline ?? 20);

  const [selectedMetricKey, setSelectedMetricKey] = useState(null);
  const [chartTimeframe, setChartTimeframe] = useState('daily');
  const [chartStyle, setChartStyle] = useState('candle');

  const [sectorCalcMode, setSectorCalcMode] = useState(initialPrefs.sectorCalcMode);
  const [sectorViewMode, setSectorViewMode] = useState(() => {
    try {
      const saved = window.localStorage.getItem('stock_sector_view_mode');
      return saved === 'pie' || saved === 'card' ? saved : 'card';
    } catch {
      return 'card';
    }
  });
  const [pinnedSectors, setPinnedSectors] = useState(initialPrefs.pinnedSectors);
  const [mySectorWeights, setMySectorWeights] = useState(initialPrefs.mySectorWeights);
  const [selectedSectorId, setSelectedSectorId] = useState(null);
  const [sectorChartTimeframe, setSectorChartTimeframe] = useState('daily');

  useEffect(() => {
    try {
      const payload = {
        themeKey,
        myCashPct,
        baseCashBaseline,
        sectorCalcMode,
        pinnedSectors,
        mySectorWeights,
        activePolicies,
        calendarEvents,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // 스토리지 접근 제한 환경 무시
    }
  }, [
    themeKey,
    myCashPct,
    sectorCalcMode,
    pinnedSectors,
    mySectorWeights,
    activePolicies,
    calendarEvents,,
    baseCashBaseline
  ]);

  const handleResetPrefs = () => {
    window.localStorage.removeItem(STORAGE_KEY);
    setThemeKey(DEFAULT_PREFS.themeKey);
    setMyCashPct(DEFAULT_PREFS.myCashPct);
    setSectorCalcMode(DEFAULT_PREFS.sectorCalcMode);
    setPinnedSectors(DEFAULT_PREFS.pinnedSectors);
    setMySectorWeights(DEFAULT_PREFS.mySectorWeights);
    setActivePolicies(DEFAULT_PREFS.activePolicies);
    setCalendarEvents(DEFAULT_PREFS.calendarEvents);
    setShowThemeMenu(false);
  };

  const theme = UI_THEMES[themeKey] || UI_THEMES.darkNavy;
  const isLightTheme = theme.isLight;

  const handleSelectScenario = (key) => {
    setActiveScenario(key);
    setMetrics(SCENARIOS[key].metrics);
  };

  const handleMetricChange = (key, value) => {
    setActiveScenario('custom');
    setMetrics((prev) => ({ ...prev, [key]: Number(value) }));
  };

  const togglePolicy = (id) => {
    setActivePolicies((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleCalendarEvent = (key) => {
    setCalendarEvents((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const togglePinSector = (id, e) => {
    e.stopPropagation();
    setPinnedSectors((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const [manualTick, setManualTick] = useState(0);
  const [hourlyTick, setHourlyTick] = useState(0);
  const [stabilizedAllocation, setStabilizedAllocation] = useState(null);

  useEffect(() => {
    const hTimer = setInterval(() => {
      setHourlyTick((t) => t + 1);
    }, 3300000);
    return () => clearInterval(hTimer);
  }, []);

  const rawAllocationCandidate = useMemo(
    () =>
      calculateAllocation(
        activeMetrics,
        activePolicies,
        calendarEvents,
        liveSyncEnabled ? marketFeed.sectors : {},
        baseCashBaseline
      ),
    [activeMetrics, activePolicies, calendarEvents, liveSyncEnabled, marketFeed.sectors, baseCashBaseline]
  );

  useEffect(() => {
    const forceUpdate = manualTick > 0 || stabilizedAllocation === null;
    setStabilizedAllocation((prev) =>
      stabilizeAllocationWithHysteresis(prev, rawAllocationCandidate, {
        minCashDelta: 3,
        force: forceUpdate,
      })
    );
  }, [rawAllocationCandidate, hourlyTick, manualTick]);

  const allocationResult = stabilizedAllocation || rawAllocationCandidate;

  const reboundBoostInfo = useMemo(() => {
    const nf = typeof marketFeed !== "undefined" ? marketFeed?.auxiliaryIndicators?.kospiNightFuture : null;
    const adr = typeof marketFeed !== "undefined" ? marketFeed?.auxiliaryIndicators?.adrRatio : null;
    const credit = typeof marketFeed !== "undefined" ? marketFeed?.auxiliaryIndicators?.creditRatio : null;
    const metrics = typeof activeMetrics !== "undefined" ? activeMetrics : null;

    const disp240 = typeof metrics?.kospi240Disparity === "number" ? metrics.kospi240Disparity : 84.7;
    const vixVal = typeof metrics?.vix === "number" ? metrics.vix : 21.6;
    const nfPct = typeof nf?.valuePct === "number" ? nf.valuePct : null;
    const adrVal = typeof adr?.valuePct === "number" ? adr.valuePct : null;
    const creditVal = typeof credit?.valuePct === "number" ? credit.valuePct : null;

    const isOversold = disp240 <= 92;
    const reasons = [];
    let rawBonus = 0;

    if (isOversold && nfPct !== null && nfPct >= 0.5) {
      rawBonus += 2;
      reasons.push("야간선물 반등 (" + (nfPct >= 0 ? "+" : "") + nfPct.toFixed(2) + "%)");
    }
    if (isOversold && adrVal !== null && adrVal <= 90) {
      rawBonus += 2;
      reasons.push("ADR 과매도권 (" + adrVal.toFixed(1) + "%)");
    }
    if (isOversold && creditVal !== null && creditVal <= 36) {
      rawBonus += 1;
      reasons.push("신용비율 부담 완화 (" + creditVal.toFixed(1) + "%)");
    }

    if (rawBonus > 0 && vixVal >= 32) {
      rawBonus = Math.max(1, Math.floor(rawBonus / 2));
      reasons.push("VIX 경계로 가산 일부 조절");
    }

    const boostPct = isOversold ? Math.min(5, rawBonus) : 0;
    const summaryText = isOversold
      ? reasons.length > 0
        ? "근거: 240일 이격 " + disp240.toFixed(1) + "% (낙폭과대) · " + reasons.join(" · ")
        : "근거: 240일 이격 " + disp240.toFixed(1) + "% (낙폭과대) · 반등 신호 확인 중 (현금 완충 유지)"
      : "근거: 240일 이격 " + disp240.toFixed(1) + "% (일반 구간 · 반등 가산 미적용)";

    return {
      isOversold,
      boostPct,
      reasons,
      summaryText,
      disp240,
      nfPct,
      adrVal,
      creditVal,
    };
  }, [activeMetrics, marketFeed]);

  const adjustedAllocation = useMemo(() => {
    const base = typeof allocationResult !== "undefined" ? allocationResult : null;
    if (!base || !reboundBoostInfo || reboundBoostInfo.boostPct <= 0) {
      return base;
    }
    const bonus = reboundBoostInfo.boostPct;
    const nextEquity = Math.min(95, Number((base.recommendedEquity + bonus).toFixed(1)));
    const actualAdded = Math.max(0, Number((nextEquity - base.recommendedEquity).toFixed(1)));
    const nextCash = Math.max(0, Number(((base.recommendedCash ?? 0) - actualAdded).toFixed(1)));
    return {
      ...base,
      recommendedEquity: nextEquity,
      recommendedCash: nextCash,
      reboundAddedPct: actualAdded,
    };
  }, [allocationResult, reboundBoostInfo]);

  const indicatorCards = useMemo(
    () => buildIndicatorCards(activeMetrics, liveSyncEnabled ? marketFeed.macro : {}),
[activeMetrics, liveSyncEnabled, marketFeed.macro]
  );

  const sectorAnalysis = useMemo(
    () =>
      calculateSectorRotation({
        metrics: activeMetrics,
        liveSectors: liveSyncEnabled ? marketFeed.sectors : {},

        regimeId: adjustedAllocation?.regime?.id,
        activePolicies,
        pinnedSectors,
        recommendedEquity: adjustedAllocation.recommendedEquity,
        sectorCalcMode,
        mySectorWeights,
      }),
    [
      activeMetrics,
      activePolicies,
      adjustedAllocation.recommendedEquity,
      adjustedAllocation.recommendedCash,
      adjustedAllocation?.regime?.id,
      sectorCalcMode,
      mySectorWeights,
      pinnedSectors,
      liveSyncEnabled,
      marketFeed.sectors,
    ]
  );

  const advisorGuidance = useMemo(
    () => buildAdvisorGuidance(allocationResult, sectorAnalysis?.top6 || [], myCashPct),
    [allocationResult, sectorAnalysis, myCashPct]
  );

  const rebalancingGuide = useMemo(
    () => buildRebalancingGuide(adjustedAllocation.recommendedCash, myCashPct),
    [adjustedAllocation.recommendedCash, myCashPct]
  );

  const [remoteChartState, setRemoteChartState] = useState({ series: [], isLive: false });

  useEffect(() => {
    if (!selectedMetricKey) {
      setRemoteChartState({ series: [], isLive: false });
      return;
    }
    const meta = indicatorCards.find((c) => c.key === selectedMetricKey);
    if (!meta?.symbol) return;

    let alive = true;
    const loadChart = async () => {
      try {
        const res = await fetch(
          `/api/chart?symbol=${encodeURIComponent(meta.symbol)}&timeframe=${encodeURIComponent(chartTimeframe)}`
        );
        if (!res.ok) return;
        const data = await res.json();
        if (alive && data?.ok && Array.isArray(data.series) && data.series.length > 0) {
          setRemoteChartState({ series: data.series, isLive: true });
        } else if (alive) {
          setRemoteChartState({ series: [], isLive: false });
        }
      } catch (_) {
        if (alive) setRemoteChartState({ series: [], isLive: false });
      }
    };



loadChart();
    return () => {
      alive = false;
    };
  }, [selectedMetricKey, chartTimeframe, indicatorCards]);

  const selectedChartData = useMemo(() => {
    if (!selectedMetricKey) return null;
    const meta = indicatorCards.find((c) => c.key === selectedMetricKey);
    if (!meta) return null;
    const lastLiveClose =
      remoteChartState.isLive && remoteChartState.series.length > 0
        ? remoteChartState.series[remoteChartState.series.length - 1]?.close
        : null;
    const rawVal =
      typeof lastLiveClose === "number" && Number.isFinite(lastLiveClose)
        ? lastLiveClose
        : typeof meta.chartValue === "number" && Number.isFinite(meta.chartValue)
          ? meta.chartValue
          : typeof meta.value === "number" && Number.isFinite(meta.value)
            ? meta.value
            : activeMetrics[selectedMetricKey];
    const currentVal = typeof rawVal === "number" && Number.isFinite(rawVal) ? rawVal : 0;
    return {
      meta,
      currentVal,
      isLiveSeries: Boolean(remoteChartState.isLive && remoteChartState.series.length > 0),
      series:
        remoteChartState.isLive && remoteChartState.series.length > 0
          ? remoteChartState.series
          : buildMetricSeries(currentVal, chartTimeframe),
    };
  }, [selectedMetricKey, indicatorCards, activeMetrics, chartTimeframe, remoteChartState]);

  const selectedSectorChart = useMemo(() => {
    if (!selectedSectorId) return null;
    const pool = [
      ...(sectorAnalysis?.allRanked ?? []),
      ...(sectorAnalysis?.top6 ?? []),
      ...(sectorAnalysis?.outsideTop6 ?? []),
    ];
    const sec = pool.find((s) => s.id === selectedSectorId);
    if (!sec) return null;
    return {
      sector: sec,
      series: buildSectorRsSeries(sec.score, sectorChartTimeframe, sec.changePct),
    };
  }, [selectedSectorId, sectorAnalysis, sectorChartTimeframe]);





  return (
    <div className={`min-h-screen transition-colors duration-200 ${theme.pageBg}`}>
      <header className={`sticky top-0 z-30 border-b backdrop-blur-md ${theme.headerBg}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1.5">
            <nav className="inline-flex items-center gap-1 bg-slate-800/60 p-1 rounded-xl border border-slate-700/60">
              <button
                type="button"
                onClick={() => setPageView("dashboard")}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${
                  pageView === "dashboard"
                    ? "bg-emerald-600 text-white shadow-xs"
                    : `${theme.mutedText} hover:text-white`
                }`}
              >
                자산배분 대시보드
              </button>
              <button
                type="button"
                onClick={() => setPageView("guide")}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${
                  pageView === "guide"
                    ? "bg-emerald-600 text-white shadow-xs"
                    : `${theme.mutedText} hover:text-white`
                }`}
              >
                지표 해설·가이드
              </button>
              <button
                type="button"
                onClick={() => setPageView("policy")}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${
                  pageView === "policy"
                    ? "bg-emerald-600 text-white shadow-xs"
                    : `${theme.mutedText} hover:text-white`
                }`}
              >
                사이트 소개·정책
              </button>
            </nav>

            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white shadow-md">
                <IconActivity className="w-5 h-5" />
              </div>


              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className={`text-base sm:text-lg font-extrabold tracking-tight ${theme.strongText}`}>
                    매크로 비중관리 프로
                  </h1>
                  <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                    100% 비중 기준 · 자동저장 ON
                  </span>
                </div>
                <p className={`${theme.mutedText} text-xs`}>
                  글로벌 지표 · 이격도 · 매크로 · 국내외 정책 기반 동적 현금 & 섹터 배분
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 bg-slate-800/60 p-1 rounded-xl border border-slate-700/60">
              <button
                type="button"
                onClick={() => {
                  setPageView("dashboard");
                  setActiveTab("macro");
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${
                  pageView === "dashboard" && activeTab === "macro"
                    ? "bg-cyan-500 text-slate-950 shadow-xs"
                    : `${theme.mutedText} hover:text-white`
                }`}
              >
                매크로 & 현금비중
              </button>
              <button
                type="button"
                onClick={() => {
                  setPageView("dashboard");
                  setActiveTab("sector");
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${
                  pageView === "dashboard" && activeTab === "sector"
                    ? "bg-cyan-500 text-slate-950 shadow-xs"
                    : `${theme.mutedText} hover:text-white`
                }`}
              >
                <span>주요 섹터별 비중조절</span>
                <span className="px-1.5 py-0.2 rounded text-[10px] font-black bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                  TOP 6
                </span>
              </button>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowThemeMenu((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition ${theme.chipIdle}`}
              >
                <IconPalette className="w-3.5 h-3.5 text-cyan-500" />
                <span>화면 설정</span>
              </button>

              {showThemeMenu && (
                <div
                  className={`absolute right-0 mt-2 w-60 rounded-2xl border p-2 shadow-xl z-40 space-y-1 ${theme.cardBg}`}
                >
                  <div className={`px-2.5 py-1 text-[11px] font-bold ${theme.mutedText}`}>
                    배경 테마 선택 (자동 저장됨)
                  </div>
                  {Object.entries(UI_THEMES).map(([k, item]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => {
                        setThemeKey(k);
                        setShowThemeMenu(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition ${
                        themeKey === k
                          ? "bg-cyan-500/20 text-cyan-500 font-bold"
                          : `${theme.mutedText} hover:bg-slate-500/10`
                      }`}
                    >
                      <span>{item.name}</span>
                      {themeKey === k && <span>✓</span>}
                    </button>
                  ))}
                  <div className="pt-1 mt-1 border-t border-slate-500/15">
                    <button
                      type="button"
                      onClick={handleResetPrefs}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-500/10 transition"
                    >
                      저장된 내 비중/설정 초기화
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>
      <div id="trust-regime-bar" className="max-w-7xl mx-auto px-4 sm:px-6 pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-700/70 bg-slate-900/65 px-3.5 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`px-2 py-0.5 rounded font-semibold ${liveSyncEnabled && marketFeed.isLive ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40" : "bg-sky-500/15 text-sky-300 border border-sky-500/30"}`}>
              {liveSyncEnabled && marketFeed.isLive ? "실제 시세 연동 중" : "기준 시세 반영 중"}
            </span>
            <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 font-semibold">
              {adjustedAllocation?.regime?.badge || "수급 주도 반등 국면"}
            </span>
            <span className="text-slate-300">
              {allocationResult?.regime?.roleFocus || "수급·실적 주도 섹터 중심 배분"}
            </span>
          </div>
          <div className="text-[11px] text-slate-400">
            권장 비중 계산 : {marketFeed.updatedAt ? new Date(marketFeed.updatedAt).toLocaleTimeString("ko-KR", { hour12: false }) + " KST 반영" : "초기 기준값 반영"} (1% 단위 · ±3%p 차이 시 점검)</div>
        
          <div className="w-full pt-2 mt-1 border-t border-slate-700/60">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className={`rounded-xl border p-3 space-y-1 ${theme.cardBg}`}>
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-cyan-600 dark:text-cyan-400">
                <IconShield className="w-4 h-4" />
                <span>기존 주식 보유자 전략 (Holder Guide)</span>
              </div>
              <p className={`text-xs leading-relaxed ${isLightTheme ? 'text-slate-700' : 'text-slate-300'}`}>
                {advisorGuidance.holderMsg}
              </p>
            </div>
            <div className={`rounded-xl border p-3 space-y-1 ${theme.cardBg}`}>
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-600 dark:text-amber-400">
                <IconAlert className="w-4 h-4" />
                <span>현금 대기자 · 변동성 대응 전략 (Sentiment Guide)</span>
              </div>
              <p className={`text-xs leading-relaxed ${isLightTheme ? 'text-slate-700' : 'text-slate-300'}`}>
                {advisorGuidance.waiterMsg}
              </p>
            </div>
          </div>
          </div>
        </div>
      </div>

      
        
        
      

        {pageView === "guide" ? (
        <GuideView theme={theme} onGoDashboard={() => setPageView("dashboard")} />
      ) : pageView === "policy" ? (
        <PolicyView theme={theme} onGoDashboard={() => setPageView("dashboard")} />
      ) : (
        <>
        {activeTab === 'macro' && (
        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
                <section className={`rounded-2xl border p-3.5 sm:p-4 space-y-3 ${theme.cardBg}`}>
          <div className={`flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b ${isLightTheme ? 'border-slate-200 bg-slate-50/90 -mx-3.5 -mt-3.5 px-3.5 pt-3 rounded-t-2xl' : 'border-slate-800 bg-slate-900/50 -mx-3.5 -mt-3.5 px-3.5 pt-3 rounded-t-2xl'}`}>
            <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="일정 및 정책 시그널 탭">
              <button
                type="button"
                role="tab"
                aria-selected={infoSubTab === "schedule"}
                onClick={() => setInfoSubTab("schedule")}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                  infoSubTab === "schedule"
                    ? isLightTheme
                      ? 'bg-cyan-600 text-white shadow-xs'
                      : 'bg-cyan-500 text-slate-950 shadow-xs'
                    : isLightTheme
                    ? 'text-slate-600 hover:bg-slate-200/70'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                주요 일정 · 국면 요약
              </button>
              <span className="text-slate-500/50 text-xs select-none">/</span>
              <button
                type="button"
                role="tab"
                aria-selected={infoSubTab === "policy"}
                onClick={() => setInfoSubTab("policy")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                  infoSubTab === "policy"
                    ? isLightTheme
                      ? 'bg-cyan-600 text-white shadow-xs'
                      : 'bg-cyan-500 text-slate-950 shadow-xs'
                    : isLightTheme
                    ? 'text-slate-600 hover:bg-slate-200/70'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <span>국내외 주요 정책</span>
                
              </button>
            </div>
            <span className={`text-[11px] ${theme.mutedText}`}>
              {infoSubTab === "schedule"
                ? "주요 거시 일정 비상 현금 버퍼 및 현재 시장 국면 요약"
                : ""}
            </span>
          </div>

          {infoSubTab === "schedule" ? (
            <section
          className={`rounded-2xl border p-4 sm:p-5 space-y-4 transition-colors ${
            advisorGuidance.tone === 'danger'
              ? isLightTheme
                ? 'bg-rose-50 border-rose-200'
                : 'bg-rose-950/30 border-rose-800/60'
              : advisorGuidance.tone === 'positive'
              ? isLightTheme
                ? 'bg-emerald-50 border-emerald-200'
                : 'bg-emerald-950/30 border-emerald-800/60'
              : isLightTheme
              ? 'bg-amber-50 border-amber-200'
              : 'bg-amber-950/25 border-amber-800/60'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-500/15">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 text-xs font-extrabold ${theme.strongText}`}>
                <IconCalendar className="w-4 h-4 text-rose-500" />
                주요 일정 전 비상 현금 추가:
              </span>
              {autoMacroCalendar.eventItems.map((ev) => {
                const active = !!calendarEvents[ev.key];
                return (
                  <div
                    key={ev.key}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${
                      active
                        ? isLightTheme
                          ? 'bg-rose-100 text-rose-900 border-rose-300'
                          : 'bg-rose-500/20 text-rose-200 border-rose-500/40'
                        : isLightTheme
                        ? 'bg-white text-slate-500 border-slate-300'
                        : 'bg-slate-900/70 text-slate-400 border-slate-700'
                    }`}
                  >
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-rose-600 text-white">
                      {ev.dday}
                    </span>
                    <span>{ev.label}</span>
                    <span className="opacity-80">({active ? ev.buf : '대기'})</span>
                  </div>
                );
              })}
            </div>
            {allocationResult.eventBuffer > 0 && (
              <span className="text-xs font-extrabold text-rose-600 dark:text-rose-400">
                큰 발표 앞둔 출렁임 대비 · 현금 비중 +{allocationResult.eventBuffer}%p 추가 확보 중
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`text-sm font-extrabold ${
                  advisorGuidance.tone === 'danger'
                    ? isLightTheme
                      ? 'text-rose-700'
                      : 'text-rose-300'
                    : advisorGuidance.tone === 'positive'
                    ? isLightTheme
                      ? 'text-emerald-700'
                      : 'text-emerald-300'
                    : isLightTheme
                    ? 'text-amber-700'
                    : 'text-amber-300'
                }`}
              >
                {advisorGuidance.headline}
              </span>
              <span className={`text-xs font-semibold ${theme.mutedText}`}>({advisorGuidance.subline})</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {advisorGuidance.reasons.map((r, i) => (
                <span
                  key={i}
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-md border ${
                    isLightTheme
                      ? 'bg-white text-slate-900 border-slate-300 shadow-2xs'
                      : 'bg-slate-900/85 text-slate-100 border-slate-700'
                  }`}
                >
                  #{r}
                </span>
              ))}
            </div>
          </div>
        </section>
          ) : (
            <section className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${theme.cardBg}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className={`text-sm font-extrabold ${theme.strongText}`}>
                국내외 주요 정책
              </h2>
              <p className={`text-xs ${theme.mutedText}`}>
                국내외 주요 정책 흐름을 참고용으로 확인합니다.
              </p>
            </div>
            
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {POLICY_DEFINITIONS.map((p) => {
              const isOn = !!activePolicies[p.id];
              return (
                <div
                  key={p.id}
                  className={`text-left p-3 rounded-xl border flex items-start justify-between gap-2 ${
                    isOn
                      ? isLightTheme
                        ? 'bg-cyan-50 border-cyan-300 text-slate-900'
                        : 'bg-cyan-950/40 border-cyan-500/50 text-white'
                      : theme.subCardBg
                  }`}
                >
                  <div className="space-y-0.5 max-h-[420px] overflow-y-auto pr-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-slate-500/15">
                        {p.region}
                      </span>
                      <span className={`text-xs font-extrabold ${isOn ? '' : theme.mutedText}`}>
                        {p.label || p.name}
                      </span>
                    </div>
                    <p className={`text-[11px] leading-relaxed ${theme.mutedText}`}>{p.impactDesc || p.summary}</p>
                    {Array.isArray(p.impactSectors) && p.impactSectors.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {p.impactSectors.map((secName, idx) => (
                          <span
                            key={idx}
                            className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-400 border border-cyan-500/25"
                          >
                            {secName}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  
                </div>
              );
            })}
          </div>
        </section>
          )}
        </section>

            <section className="max-h-[420px] overflow-y-auto pr-1 grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className={`lg:col-span-4 rounded-2xl border p-5 flex flex-col items-center justify-center ${theme.cardBg}`}>
                <div className={`text-xs font-extrabold mb-2 ${theme.mutedText}`}>
                  종합 시장 컨디션 인디케이터
                </div>
                <SentimentGauge score={allocationResult.sentimentScore} isLightTheme={isLightTheme} />
              </div>

              <div className={`lg:col-span-8 rounded-2xl border p-3.5 flex flex-col justify-between space-y-3 ${theme.cardBg}`}>
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`text-sm font-extrabold ${theme.strongText}`}>
                      가용 투자원금(100%) 대비 권장 자산배분 비율
                    </span>
                    <span className={`text-xs font-semibold ${theme.mutedText}`}>
<div className="flex items-center gap-2 text-xs">
                  <span className={theme.mutedText}>평상시 기본 현금 기준:</span>
                  <select
                    value={baseCashBaseline}
                    onChange={(e) => {
                      setBaseCashBaseline(Number(e.target.value));
                      setManualTick((n) => n + 1);
                    }}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-bold outline-none cursor-pointer ${theme.subCardBg} ${theme.strongText}`}
                  >
                    {[5, 10, 20, 30, 40, 50].map((opt) => (
                      <option key={opt} value={opt}>
                        {opt === 20 ? "기본 20%" : `${opt}%`}
                      </option>
                    ))}
                  </select>
                </div>
                    </span>
                  </div>

                  <div className="h-8 w-full rounded-xl overflow-hidden flex font-extrabold text-xs shadow-inner">
                    <div
                      style={{ width: `${adjustedAllocation.recommendedEquity}%` }}
                      className="bg-gradient-to-r from-cyan-500 to-blue-600 text-white flex items-center justify-center transition-all duration-300"
                    >
                      주식 {adjustedAllocation.recommendedEquity}%
                    </div>


                    <div
                      style={{ width: `${adjustedAllocation.recommendedCash}%` }}
                      className="bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 flex items-center justify-center transition-all duration-300"
                    >
                      현금 {adjustedAllocation.recommendedCash}%
                    </div>
                  </div>
                </div>

                <div className={`rounded-xl border p-4 space-y-3 ${theme.subCardBg}`}>

      {/* REBOUND_BASIS_BANNER_START */}
      {typeof reboundBoostInfo !== "undefined" && (
        <div className="w-full mt-3 rounded-xl border border-slate-700/70 bg-slate-900/60 px-3.5 py-2.5 text-xs flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-slate-100">낙폭과대 반등 반영</span>
              <span
                className={
                  reboundBoostInfo.boostPct > 0
                    ? "px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40"
                    : "px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-700/70 text-slate-300 border border-slate-600/60"
                }
              >
                {reboundBoostInfo.boostPct > 0
                  ? `주식 +${reboundBoostInfo.boostPct}%p 자동 가산`
                  : reboundBoostInfo.isOversold
                    ? "낙폭과대 구간 · 가산 +0%p (신호 대기)"
                    : "가산 +0%p (일반 구간)"}
              </span>
            </div>
            <span className="text-[11px] text-slate-400">
              {typeof adjustedAllocation?.reboundAddedPct === "number" && adjustedAllocation.reboundAddedPct > 0
                ? `주식 +${adjustedAllocation.reboundAddedPct}%p (현금 -${adjustedAllocation.reboundAddedPct}%p)`
                : "기준 배분 유지 중"}
            </span>
          </div>
          <div className="text-[11px] text-slate-300 leading-relaxed">
            {reboundBoostInfo.summaryText}
          </div>
        </div>
      )}
      {/* REBOUND_BASIS_BANNER_END */}

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className={`text-xs font-extrabold ${theme.strongText}`}>
                      내 계좌의 현재 현금 비중 조절 (자동 저장):
                    </label>
                    <div className="flex items-center gap-3 text-xs font-extrabold">
                      <span className="text-amber-500">내 현금 {myCashPct}%</span>
                      <span>:</span>
                      <span className="text-cyan-500">내 주식 {100 - myCashPct}%</span>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-extrabold">
                      <span className="text-amber-500"><span className="inline-flex items-center gap-1.5 align-middle"><svg className="w-4 h-4 shrink-0 text-amber-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5" /><path d="M11 18l-6-6 6-6" /></svg><span>현금비중 증가</span></span></span>
                      <span className="text-cyan-500"><span className="inline-flex items-center gap-1.5 align-middle"><span>주식비중 증가</span><svg className="w-4 h-4 shrink-0 text-sky-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14" /><path d="M13 6l6 6-6 6" /></svg></span></span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={100 - myCashPct}
                      onChange={(e) => {
                        const nextEquity = Math.max(0, Math.min(100, Number(e.target.value)));
                        setMyCashPct(100 - nextEquity);
                        setManualTick((n) => n + 1);
                      }}
                      className="w-full h-[9px] rounded-full accent-amber-500 cursor-pointer"
                    />
                  </div>

                  <div
                    className={`rounded-xl p-3 border text-xs space-y-1 ${
                      rebalancingGuide.status === 'raise_cash'
                        ? isLightTheme
                          ? 'bg-rose-50 border-rose-200 text-rose-900'
                          : 'bg-rose-950/40 border-rose-800/60 text-rose-200'
                        : rebalancingGuide.status === 'deploy_cash'
                        ? isLightTheme
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-emerald-950/40 border-emerald-800/60 text-emerald-200'
                        : isLightTheme
                        ? 'bg-white border-slate-200 text-slate-800'
                        : 'bg-slate-900/90 border-slate-700 text-slate-200'
                    }`}
                  >
                    <div className="font-extrabold flex items-center gap-1.5">
                      <IconCheckCircle className="w-4 h-4 shrink-0" />
                      <span>{rebalancingGuide.title}</span>
                    </div>
                    <p className="opacity-90 leading-relaxed">{rebalancingGuide.detail}</p>
                  </div>
                </div>
              </div>
            </section>

            <section className="space-y-3">
      {/* METRIC_AGGREGATION_NOTICE_START */}
      <div className="text-[11px] text-slate-400">
        시장 지표는 {marketFeed?.dataTimestamp || "2026-12-09 01:30"} 기준 일간·정기 집계값입니다
      </div>
      {/* METRIC_AGGREGATION_NOTICE_END */}
              <div className="flex items-center justify-between">
                <h2 className={`text-sm font-extrabold ${theme.strongText}`}>
                  10대 핵심 매크로 인디케이터
                </h2>
                <span className={`text-xs ${theme.mutedText}`}>신호등 모니터링(5분간격)</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                {indicatorCards.map((card) => {
                  const badgeStyle =
                    card.status === 'danger'
                      ? isLightTheme
                        ? 'bg-rose-100 text-rose-800 border-rose-300'
                        : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                      : card.status === 'positive'
                      ? isLightTheme
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                        : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : isLightTheme
                      ? 'bg-amber-100 text-amber-800 border-amber-300'
                      : 'bg-amber-500/20 text-amber-300 border-amber-500/40';

                  return (
                    <button
                      key={card.key}
                      type="button"
                      onClick={() => setSelectedMetricKey(card.key)}
                      className={`text-left rounded-2xl border px-3.5 py-2.5 transition hover:-translate-y-0.5 hover:border-cyan-500/60 flex flex-col justify-between space-y-2 ${theme.cardBg}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className={`text-sm font-extrabold ${theme.strongText}`}>{card.title}</div>
                          <div className={`text-xs mt-0.5 leading-snug ${theme.mutedText}`}>{card.subtitle}</div>
                        </div>
                        <span className={`shrink-0 text-xs font-extrabold px-2.5 py-0.5 rounded-full border ${badgeStyle}`}>
                          {card.statusLabel}
                        </span>
                      </div>

                      <div className="text-base sm:text-lg font-black tracking-tight leading-tight whitespace-nowrap">
                        {(() => {
                          const m = String(card.valueText || "").match(/\(([+-]?\d+(?:\.\d+)?)%\)/);
                          const pct = m ? parseFloat(m[1]) : null;
                          const colorClass =
                            typeof pct === "number" && Number.isFinite(pct)
                              ? pct > 0
                                ? "text-rose-400"
                                : pct < 0
                                  ? "text-sky-400"
                                  : "text-white"
                              : "text-white";
                          return <span className={colorClass}>{card.valueText}</span>;
                        })()}
                      </div>

                      <div className="flex items-center justify-between pt-1.5 border-t border-slate-500/15 text-xs">
                        <span className={theme.mutedText}>{card.note}</span>
                        <span className="font-bold text-cyan-500">차트 ›</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            
                                                                      <div id="aux-investor-indicators" className="mt-1.5 pt-1.5 border-t border-slate-700/50 mb-0">
            {(() => {
              const cards = Array.isArray(indicatorCards) ? indicatorCards : [];

              const parsePctFromText = (txt) => {
                if (typeof txt !== "string") return null;
                const m = txt.match(/(([+-]?d+(?:.d+)?)%)/);
                if (!m) return null;
                const n = parseFloat(m[1]);
                return Number.isFinite(n) ? n : null;
              };

              const pickPct = (keys) => {
                const list = Array.isArray(keys) ? keys : [keys];
                const found = cards.find((c) => {
                  if (!c || typeof c !== "object") return false;
                  const k = String(c.key || "").toLowerCase();
                  const t = String(c.title || "").toLowerCase();
                  return list.some((item) => {
                    const low = String(item).toLowerCase();
                    return k.includes(low) || t.includes(low);
                  });
                });
                if (!found) return null;
                const fromText = parsePctFromText(found.valueText);
                if (typeof fromText === "number") return fromText;
                if (typeof found.value === "number" && Number.isFinite(found.value)) return found.value;
                return null;
              };

              const nq = pickPct(["nasdaqfutures", "nasdaq", "나스닥100"]);
              const sp = pickPct(["sp500futures", "sp500", "s&p 500"]);
              const sox = pickPct(["soxindex", "sox", "필라델피아 반도체", "반도체"]);
              const fx = pickPct(["usdkrw", "fx", "원/달러", "환율"]);

              const weighted =
                (typeof nq === "number" ? nq * 0.35 : 0) +
                (typeof sp === "number" ? sp * 0.25 : 0) +
                (typeof sox === "number" ? sox * 0.25 : 0) +
                (typeof fx === "number" ? -fx * 0.15 : 0);

              const hasAny = [nq, sp, sox, fx].some((v) => typeof v === "number");
              const estPct = hasAny ? Number(weighted.toFixed(2)) : null;
              const sign = typeof estPct === "number" && estPct >= 0 ? "+" : "";
              const valueColorClass =
                typeof estPct !== "number"
                  ? "text-amber-300"
                  : estPct > 0 ? "text-rose-400 drop-shadow-[0_0_6px_rgba(251,113,133,0.35)]"
                    : estPct < 0 ? "text-sky-400 drop-shadow-[0_0_6px_rgba(56,189,248,0.35)]"
                      : "text-white";

              return (
                <div className={`rounded-xl border border-sky-500/25 px-3.5 py-2.5 space-y-1.5 ${theme.subCardBg}`}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      <span className={`text-sm font-extrabold tracking-tight ${theme.strongText}`}>코스피200 야간선물 추정치</span>
                      <span className={`text-base sm:text-lg font-extrabold tracking-tight tabular-nums ${valueColorClass}`}>
                        {typeof estPct === "number" ? `${sign}${estPct.toFixed(2)}% (참고용)` : "지표 대기 중"}
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-400/15 text-amber-300 border border-amber-400/35">
                      매크로 가중 추정
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs opacity-90">
                    <span>차트 확인:</span>
                    <a
                      href="https://kr.tradingview.com/chart/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-sky-300 underline underline-offset-2 hover:text-sky-200"
                    >
                      트레이딩뷰 ↗
                    </a>
                  </div>
                </div>
              );
            })()}
          </div>
        </section>
        </main>
        )}
        {activeTab === 'sector' && (
          <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
          <section className="space-y-4">
            <div className={`rounded-2xl border p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 ${theme.cardBg}`}>
              <div>
                <h2 className={`text-base font-extrabold ${theme.strongText}`}>
                  매크로 · 정책 연동 주도 섹터 TOP 6 자동 로테이션
                </h2>
                <p className={`text-xs mt-0.5 ${theme.mutedText}`}>
                  전체 섹터 풀 중 현재 금리·유가·야간선물·정책 수혜 점수가 가장 높은 상위 6개 섹터가 자동 편성됩니다.
                </p>
              </div>

          <div className="flex items-center gap-2">
                <span className={`text-xs font-bold ${theme.mutedText}`}>비중 계산 기준:</span>
                <div className={`inline-flex rounded-xl p-1 border ${theme.subCardBg}`}>
                  <button
                    type="button"
                    onClick={() => setSectorCalcMode('total')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                      sectorCalcMode === 'total'
                        ? 'bg-cyan-500 text-white'
                        : `${theme.mutedText}`
                    }`}
                  >
                    전체원금 기준 (주식 {adjustedAllocation.recommendedEquity}% 내 배분)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSectorCalcMode('equity')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                      sectorCalcMode === 'equity'
                        ? 'bg-cyan-500 text-white'
                        : `${theme.mutedText}`
                    }`}
                  >
                    주식예산 100% 기준
                  </button>
</div>
                <div className={`inline-flex rounded-xl border p-1 ${theme.subCardBg}`}>
                  <button
                    type="button"
                    onClick={() => { setSectorViewMode('card'); try { window.localStorage.setItem('stock_sector_view_mode', 'card'); } catch {} }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                      sectorViewMode === 'card'
                        ? 'bg-emerald-500 text-white'
                        : `${theme.mutedText}`
                    }`}
                  >
                    카드 보기
                  </button>
                  <button
                    type="button"
                    onClick={() => { setSectorViewMode('pie'); try { window.localStorage.setItem('stock_sector_view_mode', 'pie'); } catch {} }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                      sectorViewMode === 'pie'
                        ? 'bg-emerald-500 text-white'
                        : `${theme.mutedText}`
                    }`}
                  >
                    파이그래프
                  </button>
                </div>
              </div>
            </div>

            {sectorViewMode === 'pie' ? (() => {
              const pieColors = ['#06b6d4', '#10b981', '#f59e0b', '#8b5cf6', '#f43f5e', '#3b82f6'];
              const items = sectorAnalysis.top6 || [];
              const totalPct = items.reduce((s, x) => s + Number(x.recommendedPct || 0), 0) || 1;
              const radius = 84;
              const circumference = 2 * Math.PI * radius;
              let accOffset = 0;

              return (
                <div className={`rounded-2xl border p-5 sm:p-6 ${theme.cardBg}`}>
                  <div className="flex flex-col lg:flex-row items-center gap-8">
                    <div className="relative w-56 h-56 shrink-0">
                      <svg viewBox="0 0 220 220" className="w-full h-full -rotate-90">
                        <circle
                          cx="110"
                          cy="110"
                          r={radius}
                          fill="transparent"
                          stroke="rgba(148,163,184,0.18)"
                          strokeWidth="32"
                        />
                        {items.map((sec, idx) => {
                          const val = Number(sec.recommendedPct || 0);
                          const ratio = val / totalPct;
                          const dash = ratio * circumference;
                          const dashOffset = -accOffset;
                          accOffset += dash;
                          return (
                            <circle
                              key={sec.id}
                              cx="110"
                              cy="110"
                              r={radius}
                              fill="transparent"
                              stroke={pieColors[idx % pieColors.length]}
                              strokeWidth="32"
                              strokeDasharray={`${dash} ${circumference}`}
                              strokeDashoffset={dashOffset}
                              className="cursor-pointer transition-opacity hover:opacity-80"
                              onClick={() => setSelectedSectorId(sec.id)}
                            />
                          );
                        })}
                        {(() => {
                          let labelAccDeg = 0;
                          return items.map((sec, idx) => {
                            const val = Number(sec.recommendedPct || 0);
                            const ratio = val / totalPct;
                            const sweepDeg = ratio * 360;
                            const midDeg = labelAccDeg + sweepDeg / 2;
                            labelAccDeg += sweepDeg;

                            const pctLabel = Math.round(val);
                            if (pctLabel < 6) return null;

                            const rad = (midDeg * Math.PI) / 180;
                            const lx = 110 + radius * Math.cos(rad);
                            const ly = 110 + radius * Math.sin(rad);

                            return (
                              <text
                                key={`lbl-${sec.id}-${idx}`}
                                x={lx}
                                y={ly}
                                transform={`rotate(90 ${lx} ${ly})`}
                                textAnchor="middle"
                                dominantBaseline="central"
                                fill="#ffffff"
                                fontSize="11.5"
                                fontWeight="900"
                                className="pointer-events-none select-none"
                                style={{ paintOrder: "stroke", stroke: "rgba(15,23,42,0.85)", strokeWidth: "3px", strokeLinejoin: "round" }}
                              >
                                {pctLabel}%
                              </text>
                            );
                          });
                        })()}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <span className={`text-xs font-extrabold ${theme.mutedText}`}>
                          섹터비중 합계
                        </span>
                        <span className={`text-2xl font-black ${theme.strongText}`}>
                          {Math.round(totalPct)}%
                        </span>
                      </div>
                    </div>

                    <div className="w-full flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {items.map((sec, idx) => {
                        const color = pieColors[idx % pieColors.length];
                        const pctVal = Number(sec.changePct);
                        const hasPct = Number.isFinite(pctVal);
                        return (
                          <button
                            key={sec.id}
                            type="button"
                            onClick={() => setSelectedSectorId(sec.id)}
                            className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition hover:border-cyan-500/60 ${theme.subCardBg}`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className="w-3.5 h-3.5 rounded-full shrink-0"
                                style={{ backgroundColor: color }}
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[11px] font-black text-cyan-500">{sec.rank}위</span>
                                  {hasPct && (
                                    <span className={`text-[11px] font-bold ${pctVal >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                      {pctVal >= 0 ? '+' : ''}{pctVal.toFixed(2)}%
                                    </span>
                                  )}
                                </div>
                                <div className={`text-sm font-extrabold truncate ${theme.strongText}`}>
                                  {sec.name}
                                </div>
                                <div className={`text-[11px] ${theme.mutedText}`}>
                                  모멘텀 스코어: {sec.score}점
                                </div>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="text-base font-black text-cyan-400">
                                {Math.round(sec.recommendedPct)}%
                              </div>
                              <div className={`text-[11px] font-semibold ${theme.mutedText}`}>
                                파이 점유 {Math.round((Number(sec.recommendedPct || 0) / totalPct) * 100)}%
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })() : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {sectorAnalysis.top6.map((sec) => {
                const pctVal = Number(sec.changePct);
                const hasPct = Number.isFinite(pctVal);
                const pctText = hasPct ? (pctVal > 0 ? "+" : "") + pctVal.toFixed(2) + "%" : null;
                const pctClass = !hasPct
                  ? "bg-slate-800 text-slate-300 border-slate-700"
                  : pctVal > 0
                    ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                    : pctVal < 0
                      ? "bg-rose-500/15 text-rose-300 border-rose-500/30"
                      : "bg-slate-800 text-slate-300 border-slate-700";
                const isPinned = pinnedSectors.includes(sec.id);
                return (
                  <div
                    key={sec.id}
                    onClick={() => setSelectedSectorId(sec.id)}
                    className={`cursor-pointer rounded-2xl border p-4 sm:p-5 space-y-3.5 transition hover:border-cyan-500/60 ${
                      isPinned ? 'ring-2 ring-cyan-500/40' : ''
                    } ${theme.cardBg}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-black bg-cyan-500 text-white">
                            {sec.rank}위
                          </span>
                          {pctText && (
                            <span className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold border ${pctClass}`}>
                              {pctText}
                            </span>
                          )}
                          {sec.isNewLeader && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-rose-500/15 text-rose-500 border border-rose-500/30">
                              NEW 주도주 진입
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              sec.action === '비중 확대'
                                ? 'bg-emerald-500/15 text-emerald-500'
                                : sec.action === '비중 축소'
                                ? 'bg-rose-500/15 text-rose-500'
                                : 'bg-amber-500/15 text-amber-500'
                            }`}
                          >
                            {sec.isNewLeader ? (
  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-200">
    신규 진입
  </span>
) : sec.above240 === true ? (
  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-200">
    240일선 상회
  </span>
) : sec.above240 === false ? (
  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-200">
    240일선 하회
  </span>
) : null}
                          </span>
                        </div>
                        <h3 className={`text-sm font-extrabold ${theme.strongText}`}>{sec.name}</h3>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => togglePinSector(sec.id, e)}
                        title="관심 섹터 고정"
                        className={`p-1.5 rounded-lg border transition ${
                          isPinned
                            ? 'bg-cyan-500/20 border-cyan-500 text-cyan-500'
                            : `${theme.subCardBg} ${theme.mutedText}`
                        }`}
                      >
                        <IconPin className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="space-y-2">
                      {sec.keywords && (
                        <div className="flex flex-wrap gap-1">
                          {sec.keywords.map((kw, idx) => (
                            <span
                              key={idx}
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                                isLightTheme
                                  ? 'bg-slate-100 text-slate-800 border-slate-300'
                                  : 'bg-slate-800/90 text-slate-200 border-slate-700'
                              }`}
                            >
                              #{kw}
                            </span>
                          ))}
                        </div>
                      )}
                      <div className={`text-xs leading-relaxed ${theme.mutedText}`}>
                        <span className="font-bold text-amber-500">지표:</span> {sec.watchMetrics}</div>
                  <div className="mt-1.5 text-[11px] leading-relaxed text-slate-400 flex flex-wrap items-center gap-1.5">
                    {typeof sec.above240 === "boolean" && (
                      <span className={`px-1.5 py-0.5 rounded font-semibold ${sec.above240 ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300"}`}>
                        240일선 {sec.above240 ? "상회" : "하회"} ({sec.ma240DiffPct >= 0 ? "+" : ""}{sec.ma240DiffPct}%)
                      </span>
                    )}
                    {sec.cappedBy240 && (
                      <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 font-medium">
                        초보자 상한 적용
                      </span>
                    )}
                    {sec.rationale && <span>{sec.rationale}</span>}
                  </div>
                  <div className="hidden">
                      </div>
                      <div className={`text-xs leading-relaxed ${theme.mutedText}`}>
                        <span className="font-bold text-emerald-500">수급:</span> {sec.flowSignal}
                      </div>
                      {sec.policyTags.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {sec.policyTags.map((tag, idx) => (
                            <span
                              key={idx}
                              className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-400 border border-indigo-500/30"
                            >
                              정책수혜: {formatPolicyTag(tag)}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className={`rounded-xl border p-3 space-y-2 ${theme.subCardBg}`}>
                      <div className="flex items-center justify-between text-[13px]">
                        <span className={theme.mutedText}>모멘텀 스코어: <strong>{sec.score}점</strong></span>
                        <span className="font-extrabold text-cyan-500 text-sm">
                          권장 포트비중 {Math.round(sec.recommendedPct)}%
                        </span>
                      </div>
                      </div>

                    <div className="flex items-center justify-between text-[11px] pt-1">
                      <span className={theme.mutedText}>클릭 시 상대강도(RS) 추이 차트</span>
                      <span className="font-bold text-cyan-500">상세보기 ›</span>
                    </div>
                  </div>
                );
              })}
            </div>
            )}

            <div className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${theme.cardBg}`}>
              <div className="flex items-center justify-between">
                <h3 className={`text-xs font-extrabold ${theme.strongText}`}>
                  순위 이탈 · 차익실현 및 관망 대기 섹터 (7위~)
                </h3>
                <span className={`text-[11px] ${theme.mutedText}`}>
                  매크로·정책 변화 시 TOP 6로 재편입됩니다
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {sectorAnalysis.outsideTop6.map((sec, i) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setSelectedSectorId(sec.id)}
                    className={`text-left rounded-xl border p-3 flex items-center justify-between gap-2 transition hover:border-slate-500 ${theme.subCardBg}`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`text-[10px] font-bold ${theme.mutedText}`}>{i + 7}위</span>
                        <span className={`text-xs font-bold ${theme.strongText}`}>{sec.name}</span>
                        {Number.isFinite(Number(sec.changePct)) && (
                          <span className={`text-[10px] font-extrabold ${Number(sec.changePct) > 0 ? "text-emerald-400" : Number(sec.changePct) < 0 ? "text-rose-400" : theme.mutedText}`}>
                            {(Number(sec.changePct) > 0 ? "+" : "") + Number(sec.changePct).toFixed(2) + "%"}
                          </span>
                        )}
                      </div>
                      <div className={`text-[11px] mt-0.5 ${theme.mutedText}`}>
                        #{sec.keywords ? sec.keywords[0] : ''}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`text-xs font-extrabold ${theme.mutedText}`}>{sec.score}점</div>
                      <div className="text-[10px] text-rose-500 font-bold">순위 이탈</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </section>
          </main>
        )}
        </>
      )}
            <MetricChartModal
        chartData={selectedChartData}
        chartStyle={chartStyle}
        setChartStyle={setChartStyle}
        chartTimeframe={chartTimeframe}
        setChartTimeframe={setChartTimeframe}
        onClose={() => setSelectedMetricKey(null)}
        theme={theme}
      />

      <SectorChartModal
        sectorChartData={selectedSectorChart}
        sectorChartTimeframe={sectorChartTimeframe}
        setSectorChartTimeframe={setSectorChartTimeframe}
        onClose={() => setSelectedSectorId(null)}
        theme={theme}
      />
      <footer
        id="dashboard-site-footer"
        className={`max-w-7xl mx-auto px-4 sm:px-6 pb-8 pt-2`}
      >
        <div
          className={`rounded-2xl border px-4 py-3.5 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 text-xs ${theme.subCardBg}`}
        >
          <p className={`leading-relaxed ${isLightTheme ? 'text-slate-600' : 'text-slate-400'}`}>
            <strong className={`font-extrabold ${theme.strongText}`}>투자 유의사항(면책):</strong>{' '}
            본 대시보드가 제공하는 시세·모멘텀·비중 가이드는 참고용 정보이며, 투자 판단과 최종 손익에 대한 책임은 투자자 본인에게 있습니다.
          </p>
          <div className={`shrink-0 text-[11px] font-semibold ${theme.mutedText}`}>
            © 2026 코스피 야간선물 · 섹터 로테이션 대시보드
          </div>
        </div>
      </footer>
    </div>
  );

}
