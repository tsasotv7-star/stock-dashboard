export default async function handler(req, res) {
  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');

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
    const closes = (result.indicators?.quote?.[0]?.close || []).filter((v) => typeof v === 'number');
    const lastClose = meta.regularMarketPrice ?? closes[closes.length - 1];
    const prevClose = meta.chartPreviousClose ?? closes[closes.length - 2] ?? lastClose;
    const changePct = prevClose ? ((lastClose - prevClose) / prevClose) * 100 : 0;

    let ma240 = null;
    if (closes.length >= 60) {
      const slice = closes.slice(-240);
      ma240 = slice.reduce((acc, v) => acc + v, 0) / slice.length;
    }
    const ma240DiffPct = ma240 ? ((lastClose - ma240) / ma240) * 100 : 0;

    return {
      symbol,
      price: Number(lastClose.toFixed(2)),
      changePct: Number(changePct.toFixed(2)),
      ma240: ma240 ? Number(ma240.toFixed(2)) : null,
      ma240DiffPct: Number(ma240DiffPct.toFixed(2)),
      above240: ma240 ? lastClose >= ma240 : null
    };
  };

  try {
    const [
      nasdaqFut,
      sp500,
      dow,
      vix,
      us10y,
      usdkrw,
      wti,
      kospi,
      secSemi,
      secPower,
      secFinance,
      secAuto,
      secBattery,
      secDefense
    ] = await Promise.all([
      fetchYahoo('NQ=F', '5d'),
      fetchYahoo('^GSPC', '5d'),
      fetchYahoo('^DJI', '5d'),
      fetchYahoo('^VIX', '5d'),
      fetchYahoo('^TNX', '5d'),
      fetchYahoo('KRW=X', '5d'),
      fetchYahoo('CL=F', '5d'),
      fetchYahoo('^KS11', '1y'),
      fetchYahoo('091160.KS', '1y'),
      fetchYahoo('487240.KS', '1y'),
      fetchYahoo('140700.KS', '1y'),
      fetchYahoo('091180.KS', '1y'),
      fetchYahoo('305720.KS', '1y'),
      fetchYahoo('463250.KS', '1y')
    ]);

    return res.status(200).json({
      isLive: true,
      updatedAt: new Date().toISOString(),
      source: 'Yahoo Finance Market Feed',
      macro: { nasdaqFut, sp500, dow, vix, us10y, usdkrw, wti, kospi },
      sectors: {
        semiconductor: secSemi,
        power: secPower,
        finance: secFinance,
        auto: secAuto,
        battery: secBattery,
        defense: secDefense
      }
    });
  } catch (error) {
    return res.status(200).json({
      isLive: false,
      updatedAt: new Date().toISOString(),
      source: 'Simulation / Baseline Mode',
      error: error.message
    });
  }
}
