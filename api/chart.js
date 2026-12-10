export default async function handler(req, res) {
  res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=600");

  const symbol = String(req.query?.symbol || "^KS11").trim();
  const timeframe = String(req.query?.timeframe || "daily").trim();

  const tfConfig =
    timeframe === "weekly"
      ? { range: "6mo", interval: "1wk", limit: 16 }
      : timeframe === "monthly"
        ? { range: "2y", interval: "1mo", limit: 12 }
        : { range: "2mo", interval: "1d", limit: 20 };

  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=${tfConfig.range}&interval=${tfConfig.interval}`;
    const response = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" },
    });
    if (!response.ok) throw new Error("Yahoo chart request failed");

    const json = await response.json();
    const result = json?.chart?.result?.[0];
    const timestamps = result?.timestamp || [];
    const q = result?.indicators?.quote?.[0] || {};
    const opens = q.open || [];
    const highs = q.high || [];
    const lows = q.low || [];
    const closes = q.close || [];

    const metaPrice =
      typeof result?.meta?.regularMarketPrice === "number" && Number.isFinite(result.meta.regularMarketPrice) && result.meta.regularMarketPrice > 0
        ? result.meta.regularMarketPrice
        : null;
    const metaPrevClose =
      typeof result?.meta?.chartPreviousClose === "number" && Number.isFinite(result.meta.chartPreviousClose) && result.meta.chartPreviousClose > 0
        ? result.meta.chartPreviousClose
        : null;

    const rows = [];
    for (let i = 0; i < timestamps.length; i++) {
      const isLast = i === timestamps.length - 1;
      const rawClose = closes[i];
      const c =
        typeof rawClose === "number" && Number.isFinite(rawClose) && rawClose > 0
          ? rawClose
          : isLast && metaPrice !== null
            ? metaPrice
            : null;
      if (c === null) continue;

      const fallbackOpen = rows.length > 0 ? rows[rows.length - 1].close : (metaPrevClose ?? c);
      const oRaw =
        typeof opens[i] === "number" && Number.isFinite(opens[i]) && opens[i] > 0
          ? opens[i]
          : fallbackOpen;
      const o = Math.abs(oRaw - c) / c > 0.5 ? fallbackOpen : oRaw;
      const hRaw =
        typeof highs[i] === "number" && Number.isFinite(highs[i]) && highs[i] > 0
          ? highs[i]
          : Math.max(o, c);
      const h = hRaw > c * 1.6 ? Math.max(o, c) * 1.03 : Math.max(o, c, hRaw);
      const lRaw =
        typeof lows[i] === "number" && Number.isFinite(lows[i]) && lows[i] > 0
          ? lows[i]
          : Math.min(o, c);
      const l = lRaw < c * 0.4 ? Math.min(o, c) * 0.97 : Math.min(o, c, lRaw);

      const dt = new Date(timestamps[i] * 1000);
      const mm = String(dt.getMonth() + 1).padStart(2, "0");
      const dd = String(dt.getDate()).padStart(2, "0");
      const yy = String(dt.getFullYear()).slice(-2);
      const label =
        timeframe === "daily"
          ? `${mm}/${dd}`
          : timeframe === "weekly"
            ? `${yy}.${mm}.${dd}`
            : `${yy}.${mm}\uC6D4`;

      rows.push({
        label,
        open: Number(o.toFixed(2)),
        high: Number(h.toFixed(2)),
        low: Number(l.toFixed(2)),
        close: Number(c.toFixed(2)),
        value: Number(c.toFixed(2)),
      });
    }

    const sliced = rows.slice(-tfConfig.limit).map((item, idx, arr) => {
      const slice = arr.slice(Math.max(0, idx - 4), idx + 1);
      const ma5 = Number((slice.reduce((s, x) => s + x.close, 0) / slice.length).toFixed(2));
      return { ...item, ma5 };
    });

    if (sliced.length === 0) throw new Error("Empty chart rows");

    return res.status(200).json({
      ok: true,
      symbol,
      timeframe,
      series: sliced,
    });
  } catch (err) {
    return res.status(200).json({
      ok: false,
      symbol,
      timeframe,
      error: err.message,
      series: [],
    });
  }
}
