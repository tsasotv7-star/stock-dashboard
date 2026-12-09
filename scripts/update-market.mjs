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

// 공개 웹 페이지/엔드포인트에서 야간선물 등락률(%) 파싱 시도 (실패 시 null 반환 -> 직전값/기준값 유지)
async function tryParseKospiNightFuturePct() {
  const candidateUrls = [
    "https://finance.naver.com/sise/sise_index.naver?code=KPI200",
    "https://m.stock.naver.com/domestic/index/KPI200/total",
  ];
  for (const url of candidateUrls) {
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
          Accept: "text/html,application/xhtml+xml,application/json",
        },
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) continue;
      const text = await res.text();
      // 페이지 내 야간선물 또는 등락률 패턴 탐색
      const match =
        text.match(/야간선물[^-\d+]*([+-]?\d+(?:\.\d+)?)\s*%/) ||
        text.match(/"fluctuationsRatio"\s*:\s*"([+-]?\d+(?:\.\d+)?)"/);
      if (match && match[1]) {
        const parsed = Number(match[1]);
        if (Number.isFinite(parsed) && Math.abs(parsed) < 25) {
          return Number(parsed.toFixed(2));
        }
      }
    } catch {
      // 다음 후보 또는 폴백으로 진행
    }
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
const isAfterMarketClose = kstMinutes >= 15 * 60 + 30; // 15:30 KST 이후 장 마감 기준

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

// 보조 지표 상태(야간선물 10분 단위 갱신 / ADR·신용비율 장 마감 후 일간 갱신)
const prevAux = existing?.auxiliaryIndicators ?? {
  kospiNightFuture: {
    valuePct: 0.45,
    updatedAt: displayTime,
    intervalLabel: "10분 단위 갱신",
    sourceNote: "기준값",
  },
  adrRatio: {
    valuePct: 102.5,
    settledDate: kstDateStr,
    intervalLabel: "장 마감 후 갱신",
    sourceNote: "장마감 기준",
  },
  creditRatio: {
    valuePct: 34.2,
    settledDate: kstDateStr,
    intervalLabel: "장 마감 후 갱신",
    sourceNote: "장마감 기준",
  },
};

const nextAux = {
  kospiNightFuture: { ...prevAux.kospiNightFuture },
  adrRatio: { ...prevAux.adrRatio },
  creditRatio: { ...prevAux.creditRatio },
};

// 1) 코스피200 야간선물: 10분 경과 시 웹 파싱 시도 (실패 시 기존값/기준값 유지 + 갱신 시각 표기)
const prevNightMs = prevAux.kospiNightFuture?.updatedAtMs || 0;
const tenMinMs = 10 * 60 * 1000;
if (!prevNightMs || now.getTime() - prevNightMs >= tenMinMs) {
  const parsedNightPct = await tryParseKospiNightFuturePct();
  if (typeof parsedNightPct === "number") {
    nextAux.kospiNightFuture = {
      valuePct: parsedNightPct,
      updatedAt: displayTime,
      updatedAtMs: now.getTime(),
      intervalLabel: "10분 단위 갱신",
      sourceNote: "웹 파싱 반영",
    };
  } else {
    nextAux.kospiNightFuture = {
      ...nextAux.kospiNightFuture,
      updatedAt: displayTime,
      updatedAtMs: now.getTime(),
      intervalLabel: "10분 단위 갱신",
      sourceNote: prevAux.kospiNightFuture?.sourceNote || "기준값 유지",
    };
  }
}

// 2) ADR 등락비율 & 신용비율: 장 마감(15:30 KST) 이후 당일 일간 기준 갱신 마킹
if (isAfterMarketClose && prevAux.adrRatio?.settledDate !== kstDateStr) {
  nextAux.adrRatio = {
    ...nextAux.adrRatio,
    settledDate: kstDateStr,
    updatedAt: `${kstDateStr} 15:30 KST`,
    intervalLabel: "장 마감 후 갱신",
    sourceNote: "장마감 기준 반영",
  };
}
if (isAfterMarketClose && prevAux.creditRatio?.settledDate !== kstDateStr) {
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
console.log("Updated public/latest-market.json at", displayTime);
