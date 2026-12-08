import fs from "node:fs";
import path from "node:path";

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

const now = new Date();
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

const payload = {
  updatedAt: now.toISOString(),
  displayTime,
  mode: "github-actions-cron",
  schedules: {
    daily: "일 1회 (장 마감 후 이격도·일간 지표)",
    intraday: "정기 배치 자동 갱신 (환율·금리·유가·VIX)",
  },
  indicators: nextInd,
};

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(payload, null, 2) + "\n", "utf8");
console.log(`Updated ${outPath} at ${displayTime}`, nextInd);
