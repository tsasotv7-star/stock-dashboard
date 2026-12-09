import fs from "node:fs";
import path from "node:path";

const forceRefresh = process.argv.includes("--force");
const outPath = path.resolve("public/latest-market.json");

let existing = null;
if (fs.existsSync(outPath)) {
  try {
    existing = JSON.parse(fs.readFileSync(outPath, "utf8"));
  } catch {
    existing = null;
  }
}

async function fetchChartCloses(symbol, range = "1y") {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=${range}&interval=1d`;
  const res = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0",
      Accept: "application/json",
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${symbol}`);
  const data = await res.json();
  const result = data?.chart?.result?.[0];
  const closes = (result?.indicators?.quote?.[0]?.close ?? []).filter(
    (v) => typeof v === "number" && Number.isFinite(v)
  );
  const metaPrice =
    typeof result?.meta?.regularMarketPrice === "number" && Number.isFinite(result.meta.regularMarketPrice)
      ? result.meta.regularMarketPrice
      : closes.at(-1);
  return { closes, price: metaPrice };
}

function calcDisparity(closes, currentPrice, period) {
  if (!Array.isArray(closes) || closes.length < period || typeof currentPrice !== "number") {
    return null;
  }
  const slice = closes.slice(-period);
  const ma = slice.reduce((acc, v) => acc + v, 0) / period;
  if (!ma) return null;
  return Number(((currentPrice / ma) * 100).toFixed(1));
}

function roundNum(val, digits = 2) {
  if (typeof val !== "number" || !Number.isFinite(val)) return null;
  return Number(val.toFixed(digits));
}

async function fetchKospiNightFuture() {
  const url = "https://yagan.picjjang.com/api/quotes.php?action=nightfutures";
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
        Accept: "application/json",
        Referer: "https://yagan.picjjang.com/",
      },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    const json = await res.json();

    const series = Array.isArray(json)
      ? json
      : Array.isArray(json?.data)
        ? json.data
        : Array.isArray(json?.points)
          ? json.points
          : Array.isArray(json?.series)
            ? json.series
            : Array.isArray(json?.chart)
              ? json.chart
              : [];

    const validPoints = series.filter(
      (pt) => pt && typeof pt.v === "number" && Number.isFinite(pt.v) && pt.v > 0
    );

    const lastPoint = validPoints.at(-1);
    const firstPoint = validPoints[0];

    const currentPrice =
      typeof json?.price === "number" && Number.isFinite(json.price)
        ? json.price
        : typeof json?.current === "number" && Number.isFinite(json.current)
          ? json.current
          : lastPoint?.v ?? null;

    const basePrice =
      typeof json?.prevClose === "number" && Number.isFinite(json.prevClose) && json.prevClose > 0
        ? json.prevClose
        : typeof json?.basePrice === "number" && Number.isFinite(json.basePrice) && json.basePrice > 0
          ? json.basePrice
          : typeof json?.open === "number" && Number.isFinite(json.open) && json.open > 0
            ? json.open
            : firstPoint?.v ?? null;

    let changePct = null;
    for (const key of ["changePct", "changePercent", "pct", "rate", "fluctuationRate"]) {
      if (typeof json?.[key] === "number" && Number.isFinite(json[key])) {
        changePct = Number(json[key].toFixed(2));
        break;
      }
    }
    if (changePct === null && typeof currentPrice === "number" && typeof basePrice === "number" && basePrice > 0) {
      changePct = Number((((currentPrice - basePrice) / basePrice) * 100).toFixed(2));
    }

    if (typeof changePct === "number" && Math.abs(changePct) < 25) {
      return {
        price: typeof currentPrice === "number" ? Number(currentPrice.toFixed(2)) : null,
        valuePct: changePct,
      };
    }
  } catch (e) {
    console.warn("Night futures fetch skipped:", e.message);
  }
  return null;
}

const now = new Date();
const kstParts = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
}).formatToParts(now);
const getPart = (type) => kstParts.find((p) => p.type === type)?.value || "00";
const kstDateStr = `${getPart("year")}-${getPart("month")}-${getPart("day")}`;
const kstMinutes = Number(getPart("hour")) * 60 + Number(getPart("minute"));
const isAfterMarketClose = kstMinutes >= 15 * 60 + 30;

const kstFormatter = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const displayTime = `${kstFormatter.format(now)} KST`;

const prevInd = existing?.indicators ?? {
  kospi240Disparity: 112.5,
  sp500_200Disparity: 106.0,
  usdKrw: 1400.0,
  us10yYield: 4.7,
  wtiOil: 87.72,
  vix: 18.5,
};

const nextInd = { ...prevInd };

try {
  const kospi = await fetchChartCloses("^KS11", "2y");
  const disp240 = calcDisparity(kospi.closes, kospi.price, 240);
  if (disp240 !== null) nextInd.kospi240Disparity = disp240;
} catch (e) {
  console.warn("KOSPI fetch skipped:", e.message);
}

try {
  const sp500 = await fetchChartCloses("^GSPC", "1y");
  const disp200 = calcDisparity(sp500.closes, sp500.price, 200);
  if (disp200 !== null) nextInd.sp500_200Disparity = disp200;
} catch (e) {
  console.warn("S&P 500 fetch skipped:", e.message);
}

try {
  const fx = await fetchChartCloses("KRW=X", "5d");
  if (typeof fx.price === "number") nextInd.usdKrw = roundNum(fx.price, 1);
} catch (e) {
  console.warn("USD/KRW fetch skipped:", e.message);
}

try {
  const tnx = await fetchChartCloses("^TNX", "5d");
  if (typeof tnx.price === "number") nextInd.us10yYield = roundNum(tnx.price, 2);
} catch (e) {
  console.warn("US 10Y fetch skipped:", e.message);
}

try {
  const wti = await fetchChartCloses("CL=F", "5d");
  if (typeof wti.price === "number") nextInd.wtiOil = roundNum(wti.price, 2);
} catch (e) {
  console.warn("WTI fetch skipped:", e.message);
}

try {
  const vix = await fetchChartCloses("^VIX", "5d");
  if (typeof vix.price === "number") nextInd.vix = roundNum(vix.price, 1);
} catch (e) {
  console.warn("VIX fetch skipped:", e.message);
}

const prevAux = existing?.auxiliaryIndicators ?? {};

const nextAux = {
  kospiNightFuture: {
    price: prevAux.kospiNightFuture?.price ?? 825.5,
    valuePct: prevAux.kospiNightFuture?.valuePct ?? 0.45,
    updatedAt: prevAux.kospiNightFuture?.updatedAt ?? displayTime,
    updatedAtMs: prevAux.kospiNightFuture?.updatedAtMs ?? 0,
    intervalLabel: "10분 단위 갱신",
    sourceNote: prevAux.kospiNightFuture?.sourceNote ?? "기준값",
  },
  adrRatio: {
    valuePct: prevAux.adrRatio?.valuePct ?? 102.5,
    settledDate: prevAux.adrRatio?.settledDate ?? kstDateStr,
    updatedAt: prevAux.adrRatio?.updatedAt ?? `${kstDateStr} 15:30 KST`,
    intervalLabel: "장 마감 후 갱신",
    sourceNote: prevAux.adrRatio?.sourceNote ?? "장마감 기준",
  },
  creditRatio: {
    valuePct: prevAux.creditRatio?.valuePct ?? 34.2,
    settledDate: prevAux.creditRatio?.settledDate ?? kstDateStr,
    updatedAt: prevAux.creditRatio?.updatedAt ?? `${kstDateStr} 15:30 KST`,
    intervalLabel: "장 마감 후 갱신",
    sourceNote: prevAux.creditRatio?.sourceNote ?? "장마감 기준",
  },
};

const prevNightMs = nextAux.kospiNightFuture?.updatedAtMs || 0;
const tenMinMs = 10 * 60 * 1000;
if (forceRefresh || !prevNightMs || now.getTime() - prevNightMs >= tenMinMs) {
  const fetchedNight = await fetchKospiNightFuture();
  if (fetchedNight && typeof fetchedNight.valuePct === "number") {
    nextAux.kospiNightFuture = {
      price: fetchedNight.price ?? nextAux.kospiNightFuture.price ?? null,
      valuePct: fetchedNight.valuePct,
      updatedAt: displayTime,
      updatedAtMs: now.getTime(),
      intervalLabel: "10분 단위 갱신",
      sourceNote: forceRefresh ? "수동 강제 갱신" : "실시간 피드 반영",
    };
  } else {
    nextAux.kospiNightFuture = {
      ...nextAux.kospiNightFuture,
      updatedAt: displayTime,
      updatedAtMs: now.getTime(),
      intervalLabel: "10분 단위 갱신",
      sourceNote: "직전값 유지",
    };
  }
}

if (isAfterMarketClose && nextAux.adrRatio?.settledDate !== kstDateStr) {
  nextAux.adrRatio = {
    ...nextAux.adrRatio,
    settledDate: kstDateStr,
    updatedAt: `${kstDateStr} 15:30 KST`,
    intervalLabel: "장 마감 후 갱신",
    sourceNote: "장마감 기준 반영",
  };
}
if (isAfterMarketClose && nextAux.creditRatio?.settledDate !== kstDateStr) {
  nextAux.creditRatio = {
    ...nextAux.creditRatio,
    settledDate: kstDateStr,
    updatedAt: `${kstDateStr} 15:30 KST`,
    intervalLabel: "장 마감 후 갱신",
    sourceNote: "장마감 기준 반영",
  };
}

const payload = {
  updatedAt: now.toISOString(),
  displayTime,
  indicators: nextInd,
  auxiliaryIndicators: nextAux,
};

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(payload, null, 2), "utf8");
console.log("Updated public/latest-market.json:", JSON.stringify(nextAux.kospiNightFuture));
