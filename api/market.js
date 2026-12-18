function getKstTimestamp() {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date());
}

async function fetchNaverIndex(code) {
  const url = `https://m.stock.naver.com/api/index/${encodeURIComponent(code)}/basic`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0',
      'Referer': 'https://m.stock.naver.com/',
    },
  });
  if (!res.ok) throw new Error(`Naver index HTTP ${res.status}`);
  const data = await res.json();

  const price = Number(String(data?.closePrice ?? '').replace(/,/g, ''));
  const diff = Number(String(data?.compareToPreviousClosePrice ?? '').replace(/,/g, ''));
  const pct = Number(String(data?.fluctuationsRatio ?? '').replace(/,/g, ''));

  if (!Number.isFinite(price) || price <= 0) {
    throw new Error('Invalid Naver index price');
  }

  const prevClose = Number.isFinite(diff) ? price - diff : null;
  const changePct = Number.isFinite(pct)
    ? pct
    : prevClose && prevClose > 0
      ? ((price - prevClose) / prevClose) * 100
      : 0;

  return {
    price: Number(price.toFixed(2)),
    prevClose: prevClose && Number.isFinite(prevClose) ? Number(prevClose.toFixed(2)) : null,
    changePct: Number(changePct.toFixed(2)),
    provider: 'Naver',
  };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=120');

  const fetchYahoo = async (symbol, range = '5d', interval = '1d', options = {}) => {
    const { preferChartPrevClose = false } = options;
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=${range}&interval=${interval}`;
    const response = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
    });
    if (!response.ok) {
      throw new Error(`Yahoo fetch failed for ${symbol}: ${response.status}`);
    }
    const json = await response.json();
    const result = json?.chart?.result?.[0];
    if (!result) {
      throw new Error(`No chart result for ${symbol}`);
    }

    const meta = result.meta || {};
    const quote = result.indicators?.quote?.[0] || {};
    const closes = (quote.close || []).filter((v) => typeof v === 'number' && Number.isFinite(v));
    const volumes = (quote.volume || []).filter((v) => typeof v === 'number' && Number.isFinite(v));

    const lastClose =
      typeof meta.regularMarketPrice === 'number' && Number.isFinite(meta.regularMarketPrice)
        ? meta.regularMarketPrice
        : closes[closes.length - 1] ?? 0;

    const chartPrevClose =
      typeof meta.chartPreviousClose === 'number' && Number.isFinite(meta.chartPreviousClose)
        ? meta.chartPreviousClose
        : null;

    const metaPrevClose =
      typeof meta.previousClose === 'number' && Number.isFinite(meta.previousClose)
        ? meta.previousClose
        : null;

    const fallbackBarPrevClose = closes.length >= 2 ? closes[closes.length - 2] : lastClose;

    const prevClose = preferChartPrevClose
      ? (chartPrevClose ?? metaPrevClose ?? fallbackBarPrevClose)
      : (metaPrevClose ?? fallbackBarPrevClose);

    const changePct = prevClose ? ((lastClose - prevClose) / prevClose) * 100 : 0;

    const calcReturn = (days) => {
      if (closes.length <= days) return 0;
      const base = closes[closes.length - 1 - days];
      return base ? ((lastClose - base) / base) * 100 : 0;
    };

    const avgVol20 =
      volumes.length >= 20
        ? volumes.slice(-20).reduce((a, b) => a + b, 0) / 20
        : volumes.length
          ? volumes.reduce((a, b) => a + b, 0) / volumes.length
          : 1;
    const lastVol = volumes[volumes.length - 1] ?? avgVol20;
    const volumeRatio = avgVol20 ? lastVol / avgVol20 : 1;

    const maSlice = closes.slice(-240);
    const ma240 = maSlice.length >= 120 ? maSlice.reduce((a, b) => a + b, 0) / maSlice.length : null;
    const ma240DiffPct = ma240 ? ((lastClose - ma240) / ma240) * 100 : 0;

    return {
      symbol,
      price: Number(lastClose.toFixed(2)),
      changePct: Number(changePct.toFixed(2)),
      ret5dPct: Number(calcReturn(5).toFixed(2)),
      ret20dPct: Number(calcReturn(20).toFixed(2)),
      volumeRatio: Number(volumeRatio.toFixed(2)),
      ma240: ma240 ? Number(ma240.toFixed(2)) : null,
      ma240DiffPct: Number(ma240DiffPct.toFixed(2)),
      above240: ma240 ? lastClose >= ma240 : null,
    };
  };

  const applyKrIndexOverride = async (item, naverCode) => {
    try {
      const kr = await fetchNaverIndex(naverCode);
      return {
        ...item,
        price: kr.price,
        changePct: kr.changePct,
        source: kr.provider,
      };
    } catch {
      return {
        ...item,
        source: 'YahooFallback',
      };
    }
  };

  try {
    const [
      kospiRaw,
      kosdaqRaw,
      nasdaqFut,
      sp500,
      sox,
      vix,
      us10y,
      usdkrw,
      wti,
      gold,
      xlk,
      xlf,
      xlv,
      xly,
      xlp,
      xli,
      xle,
      xlu,
      xlre,
      xlb,
      xlc,
    ] = await Promise.all([
      fetchYahoo('^KS11', '1y', '1d'),
      fetchYahoo('^KQ11', '1y', '1d'),
      fetchYahoo('NQ=F', '5d', '1d', { preferChartPrevClose: true }),
      fetchYahoo('^GSPC', '5d', '1d'),
      fetchYahoo('^SOX', '5d', '1d'),
      fetchYahoo('^VIX', '5d', '1d'),
      fetchYahoo('^TNX', '5d', '1d'),
      fetchYahoo('KRW=X', '5d', '1d'),
      fetchYahoo('CL=F', '5d', '1d', { preferChartPrevClose: true }),
      fetchYahoo('GC=F', '5d', '1d', { preferChartPrevClose: true }),
      fetchYahoo('XLK', '1y', '1d'),
      fetchYahoo('XLF', '1y', '1d'),
      fetchYahoo('XLV', '1y', '1d'),
      fetchYahoo('XLY', '1y', '1d'),
      fetchYahoo('XLP', '1y', '1d'),
      fetchYahoo('XLI', '1y', '1d'),
      fetchYahoo('XLE', '1y', '1d'),
      fetchYahoo('XLU', '1y', '1d'),
      fetchYahoo('XLRE', '1y', '1d'),
      fetchYahoo('XLB', '1y', '1d'),
      fetchYahoo('XLC', '1y', '1d'),
    ]);

    const [kospi, kosdaq] = await Promise.all([
      applyKrIndexOverride(kospiRaw, 'KOSPI'),
      applyKrIndexOverride(kosdaqRaw, 'KOSDAQ'),
    ]);

    return res.status(200).json({
      isLive: true,
      updatedAt: new Date().toISOString(),
      dataTimestamp: getKstTimestamp(),
      source: 'Naver KR Index + Yahoo Finance',
      macro: {
        kospi,
        kosdaq,
        nasdaqFut,
        sp500,
        sox,
        vix,
        us10y,
        usdkrw,
        wti,
        gold,
      },
      sectors: {
        information_tech: xlk,
        financials: xlf,
        health_care: xlv,
        consumer_discretionary: xly,
        consumer_staples: xlp,
        industrials: xli,
        energy: xle,
        utilities: xlu,
        real_estate: xlre,
        materials: xlb,
        communication_services: xlc,
      },
    });
  } catch (err) {
    return res.status(200).json({
      isLive: false,
      updatedAt: new Date().toISOString(),
      dataTimestamp: getKstTimestamp(),
      error: err?.message || 'Market feed error',
    });
  }
}