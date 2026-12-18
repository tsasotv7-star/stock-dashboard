function getKstTimestamp() {
  const parts = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date());
  return parts;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=120');

  const fetchYahoo = async (symbol, range = '5d', interval = '1d') => {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=${range}&interval=${interval}`;
    const response = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' }
    });
    if (!response.ok) throw new Error(`Failed ${symbol}`);
    const data = await response.json();
    const result = data?.chart?.result?.[0];
    if (!result) throw new Error(`No data ${symbol}`);

    const meta = result.meta || {};
    const quoteObj = result.indicators?.quote?.[0] || {};
    const rawCloses = Array.isArray(quoteObj.close) ? quoteObj.close : [];
    const rawVolumes = Array.isArray(quoteObj.volume) ? quoteObj.volume : [];
    const paired = rawCloses
      .map((c, i) => ({ close: c, volume: rawVolumes[i] }))
      .filter((row) => typeof row.close === 'number' && Number.isFinite(row.close));
    const closes = paired.map((row) => row.close);
    const volumes = paired.map((row) => (typeof row.volume === 'number' && Number.isFinite(row.volume) ? row.volume : null));
    const lastClose = typeof meta.regularMarketPrice === 'number' ? meta.regularMarketPrice : closes[closes.length - 1];

    // range='1y'일 때 meta.chartPreviousClose는 1년 전 종가이므로 직전 거래일 종가를 우선 사용
    let prevClose = null;
    if (closes.length >= 2) {
      const lastBar = closes[closes.length - 1];
      if (Math.abs(lastClose - lastBar) / (lastBar || 1) < 0.0001) {
        prevClose = closes[closes.length - 2];
      } else {
        prevClose = lastBar;
      }
    } else if (typeof meta.previousClose === 'number') {
      prevClose = meta.previousClose;
    } else if (typeof meta.chartPreviousClose === 'number') {
      prevClose = meta.chartPreviousClose;
    } else {
      prevClose = lastClose;
    }

    const changePct = prevClose ? ((lastClose - prevClose) / prevClose) * 100 : 0;

    let ma240 = null;
    if (closes.length >= 60) {
      const slice = closes.slice(-240);
      ma240 = slice.reduce((acc, v) => acc + v, 0) / slice.length;
    }
    const ma240DiffPct = ma240 ? ((lastClose - ma240) / ma240) * 100 : 0;

    const base5Idx = Math.max(0, closes.length - 6);
    const base20Idx = Math.max(0, closes.length - 21);
    const c5 = closes.length >= 6 ? closes[base5Idx] : null;
    const c20 = closes.length >= 21 ? closes[base20Idx] : null;
    const ret5dPct = c5 ? ((lastClose - c5) / c5) * 100 : 0;
    const ret20dPct = c20 ? ((lastClose - c20) / c20) * 100 : 0;

    const validVols = volumes.filter((v) => typeof v === 'number' && v > 0);
    let volumeRatio = 1;
    if (validVols.length >= 5) {
      const latestVol = validVols[validVols.length - 1];
      const lookbackVols = validVols.slice(-21, -1);
      const avgVol = lookbackVols.length > 0
        ? lookbackVols.reduce((a, b) => a + b, 0) / lookbackVols.length
        : latestVol;
      volumeRatio = avgVol > 0 ? latestVol / avgVol : 1;
    }

    return {
      symbol,
      price: Number(lastClose.toFixed(2)),
      changePct: Number(changePct.toFixed(2)),
      ret5dPct: Number(ret5dPct.toFixed(2)),
      ret20dPct: Number(ret20dPct.toFixed(2)),
      volumeRatio: Number(volumeRatio.toFixed(2)),
      ma240: ma240 ? Number(ma240.toFixed(2)) : null,
      ma240DiffPct: Number(ma240DiffPct.toFixed(2)),
      above240: ma240 ? lastClose >= ma240 : null,
      debug: {
        regularMarketPrice: typeof meta.regularMarketPrice === 'number' ? meta.regularMarketPrice : null,
        metaPreviousClose: typeof meta.previousClose === 'number' ? meta.previousClose : null,
        chartPreviousClose: typeof meta.chartPreviousClose === 'number' ? meta.chartPreviousClose : null,
        prevClose: typeof prevClose === 'number' ? Number(prevClose.toFixed(2)) : null,
        lastBar: closes.length >= 1 ? closes[closes.length - 1] : null,
        prevBar: closes.length >= 2 ? closes[closes.length - 2] : null,
        closesLen: closes.length
      }
    };
  };

  const entries = [
    ['kospi', '^KS11', '1y'],
    ['kosdaq', '^KQ11', '1y'],
    ['nasdaqFut', 'NQ=F', '5d'],
    ['sp500', '^GSPC', '5d'],
    ['sox', '^SOX', '5d'],
    ['vix', '^VIX', '5d'],
    ['us10y', '^TNX', '5d'],
    ['usdkrw', 'KRW=X', '5d'],
    ['wti', 'CL=F', '5d'],
    ['gold', 'GC=F', '5d'],
    ['gicsInfoTech', 'XLK', '1y'],
    ['gicsFinancials', 'XLF', '1y'],
    ['gicsHealthCare', 'XLV', '1y'],
    ['gicsConsumerDisc', 'XLY', '1y'],
    ['gicsConsumerStaples', 'XLP', '1y'],
    ['gicsIndustrials', 'XLI', '1y'],
    ['gicsEnergy', 'XLE', '1y'],
    ['gicsUtilities', 'XLU', '1y'],
    ['gicsRealEstate', 'XLRE', '1y'],
    ['gicsMaterials', 'XLB', '1y'],
    ['gicsCommServices', 'XLC', '1y'],
  ];

  const settled = await Promise.allSettled(
    entries.map(([, sym, rng]) => fetchYahoo(sym, rng))
  );

  const map = {};
  let successCount = 0;
  entries.forEach(([key], idx) => {
    if (settled[idx].status === 'fulfilled') {
      map[key] = settled[idx].value;
      successCount += 1;
    }
  });

  if (successCount === 0) {
    return res.status(200).json({
      isLive: false,
      updatedAt: new Date().toISOString(),
      dataTimestamp: getKstTimestamp(),
      source: 'Simulation / Baseline Mode',
      error: 'All Yahoo endpoints unavailable',
    });
  }

  return res.status(200).json({
    isLive: true,
    updatedAt: new Date().toISOString(),
      dataTimestamp: getKstTimestamp(),
    source: 'Yahoo Finance Market Feed (10m Sync)',
    macro: {
      kospi: map.kospi || null,
      kosdaq: map.kosdaq || null,
      nasdaqFut: map.nasdaqFut || null,
      sp500: map.sp500 || null,
      sox: map.sox || null,
      vix: map.vix || null,
      us10y: map.us10y || null,
      usdkrw: map.usdkrw || null,
      wti: map.wti || null,
      gold: map.gold || null,
    },
    sectors: {
      information_tech: map.gicsInfoTech || null,
      financials: map.gicsFinancials || null,
      health_care: map.gicsHealthCare || null,
      consumer_discretionary: map.gicsConsumerDisc || null,
      consumer_staples: map.gicsConsumerStaples || null,
      industrials: map.gicsIndustrials || null,
      energy: map.gicsEnergy || null,
      utilities: map.gicsUtilities || null,
      real_estate: map.gicsRealEstate || null,
      materials: map.gicsMaterials || null,
      communication_services: map.gicsCommServices || null,
    },
  });
}
