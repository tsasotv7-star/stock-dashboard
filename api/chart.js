export default async function handler(req, res) {
  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
  const { symbol = 'NQ=F', timeframe = '1d' } = req.query;

  const rangeMap = {
    '1d': { range: '1mo', interval: '1d', limit: 20 },
    '1wk': { range: '6mo', interval: '1wk', limit: 16 },
    '1mo': { range: '2y', interval: '1mo', limit: 12 }
  };
  const cfg = rangeMap[timeframe] || rangeMap['1d'];

  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=${cfg.range}&interval=${cfg.interval}`;
    const response = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' }
    });
    if (!response.ok) throw new Error('Chart fetch failed');
    const data = await response.json();
    const result = data?.chart?.result?.[0];
    if (!result) throw new Error('No chart result');

    const timestamps = result.timestamp || [];
    const quote = result.indicators?.quote?.[0] || {};

    const candles = timestamps
      .map((ts, idx) => {
        const open = quote.open?.[idx];
        const high = quote.high?.[idx];
        const low = quote.low?.[idx];
        const close = quote.close?.[idx];
        if ([open, high, low, close].some((v) => typeof v !== 'number')) return null;

        const d = new Date(ts * 1000);
        const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
        const dd = String(d.getUTCDate()).padStart(2, '0');
        const prevClose = idx > 0 && typeof quote.close?.[idx - 1] === 'number' ? quote.close[idx - 1] : open;
        const changePct = prevClose ? ((close - prevClose) / prevClose) * 100 : 0;

        return {
          date: `${mm}/${dd}`,
          open: Number(open.toFixed(2)),
          high: Number(high.toFixed(2)),
          low: Number(low.toFixed(2)),
          close: Number(close.toFixed(2)),
          changePct: Number(changePct.toFixed(2))
        };
      })
      .filter(Boolean)
      .slice(-cfg.limit);

    return res.status(200).json({ isLive: true, symbol, timeframe, candles });
  } catch (err) {
    return res.status(200).json({ isLive: false, symbol, timeframe, candles: [], error: err.message });
  }
}
