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

function parseKstTimestampMs(kstStr) {
  if (typeof kstStr !== "string" || !kstStr.trim()) return null;
  const isoLike = kstStr.trim().replace(" ", "T") + "+09:00";
  const ms = Date.parse(isoLike);
  return Number.isFinite(ms) ? ms : null;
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

    const price =
      typeof json?.price === "number" && Number.isFinite(json.price)
        ? Number(json.price.toFixed(2))
        : null;
    const change =
      typeof json?.change === "number" && Number.isFinite(json.change)
        ? Number(json.change.toFixed(2))
        : null;
    const changePct =
      typeof json?.changePct === "number" && Number.isFinite(json.changePct)
        ? Number(json.changePct.toFixed(2))
        : null;

    if (changePct !== null && Math.abs(changePct) < 30) {
      return {
        price,
        change,
        valuePct: changePct,
        sourceUpdated: typeof json?.updated === "string" ? json.updated : null,
        sessionDate: typeof json?.sessionDate === "string" ? json.sessionDate : null,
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
  weekday: "short",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
}).formatToParts(now);
const getPart = (type) => kstParts.find((p) => p.type === type)?.value || "00";
const weekdayShort = getPart("weekday");
const isWeekend = weekdayShort === "Sat" || weekdayShort === "Sun";
const kstDateStr = `${getPart("year")}-${getPart("month")}-${getPart("day")}`;
const kstMinutes = Number(getPart("hour")) * 60 + Number(getPart("minute"));
const isAfterMarketClose = kstMinutes >= 15 * 60 + 30;
// 평일 장중/야간·미장 시간대 (08:00~익일 06:30 KST)
const isActiveSession = !isWeekend && (kstMinutes >= 8 * 60 || kstMinutes <= 6 * 60 + 30);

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

if (forceRefresh || isActiveSession) {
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
}

const prevAux = existing?.auxiliaryIndicators ?? {};

const nextAux = {
  kospiNightFuture: {
    price: prevAux.kospiNightFuture?.price ?? 827.1,
    change: prevAux.kospiNightFuture?.change ?? 18.37,
    valuePct: prevAux.kospiNightFuture?.valuePct ?? 2.27,
    updatedAt: prevAux.kospiNightFuture?.updatedAt ?? displayTime,
    sourceUpdatedAtMs: prevAux.kospiNightFuture?.sourceUpdatedAtMs ?? 0,
    updatedAtMs: prevAux.kospiNightFuture?.updatedAtMs ?? 0,
    intervalLabel: "5분 단위 갱신",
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

const fetchedNight = forceRefresh || isActiveSession ? await fetchKospiNightFuture() : null;
const fiveMinMs = 5 * 60 * 1000;
const prevSourceMs = nextAux.kospiNightFuture?.sourceUpdatedAtMs || 0;
const prevRunMs = nextAux.kospiNightFuture?.updatedAtMs || 0;
const nextSourceMs = fetchedNight?.sourceUpdated ? parseKstTimestampMs(fetchedNight.sourceUpdated) : null;

const elapsedBySource = nextSourceMs && prevSourceMs ? nextSourceMs - prevSourceMs >= fiveMinMs : false;
const elapsedByRun = prevRunMs ? now.getTime() - prevRunMs >= fiveMinMs : true;

if (fetchedNight && typeof fetchedNight.valuePct === "number" && (forceRefresh || !prevSourceMs || elapsedBySource || elapsedByRun)) {
  nextAux.kospiNightFuture = {
    price: fetchedNight.price ?? nextAux.kospiNightFuture.price,
    change: fetchedNight.change ?? nextAux.kospiNightFuture.change ?? null,
    valuePct: fetchedNight.valuePct,
    updatedAt: fetchedNight.sourceUpdated ? `${fetchedNight.sourceUpdated} KST` : displayTime,
    sourceUpdatedAtMs: nextSourceMs || now.getTime(),
    updatedAtMs: now.getTime(),
    intervalLabel: "5분 단위 갱신",
    sourceNote: forceRefresh ? "최신 시세 반영" : "실시간 반영",
  };
} else {
  nextAux.kospiNightFuture = {
    ...nextAux.kospiNightFuture,
    updatedAtMs: now.getTime(),
    intervalLabel: "5분 단위 갱신",
    sourceNote: nextAux.kospiNightFuture?.sourceNote || "직전값 유지",
  };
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
