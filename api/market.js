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

function parseNum(val) {
  if (val === null || val === undefined) return NaN;
  const cleaned = String(val).replace(/[,%+\s]/g, '');
  if (!cleaned) return NaN;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : NaN;
}

const LAST_VALID_FUTURES = {
  nasdaqFut: null,
};

function isKstDaytimeSettlementWindow() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Seoul',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date());

  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? 0);
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
  const mins = hour * 60 + minute;

  return mins >= 7 * 60 && mins <= 18 * 60;
}

function guardFuturesItem(key, item, { maxAbsPct = 8 } = {}) {
  const isFallback =
    typeof item?.source === 'string' &&
    (item.source.includes('Fallback') || item.source.includes('PriceOnly'));

  const validPrice = typeof item?.price === 'number' && Number.isFinite(item.price) && item.price > 0;
  const validPct =
    typeof item?.changePct === 'number' &&
    Number.isFinite(item.changePct) &&
    Math.abs(item.changePct) <= maxAbsPct;

  const isDaytime = isKstDaytimeSettlementWindow();

  if (validPrice && validPct && !isFallback) {
    LAST_VALID_FUTURES[key] = {
      price: item.price,
      changePct: item.changePct,
      updatedAt: new Date().toISOString(),
    };
    return {
      ...item,
      isFallback: false,
      isOutlier: false,
      isReferenceOnly: false,
      sessionState: isDaytime ? 'daytime_ref' : 'active',
      note: '정상',
    };
  }

  const cached = LAST_VALID_FUTURES[key];
  const canReuseCached =
    cached &&
    isDaytime &&
    validPrice &&
    Math.abs(item.price - cached.price) / cached.price < 0.05;

  return {
    ...item,
    price: canReuseCached ? cached.price : item.price,
    changePct: canReuseCached ? cached.changePct : item.changePct,
    isFallback,
    isOutlier: !validPct,
    isReferenceOnly: true,
    staleCached: Boolean(canReuseCached),
    sessionState: isDaytime ? 'daytime_ref' : 'fallback',
    note: isFallback
      ? '폴백 피드 기준(참고용)'
      : !validPct
        ? '일봉 기준가 편차 주의(참고용)'
        : '정상',
  };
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

  const price = parseNum(data?.closePrice);
  const diff = parseNum(data?.compareToPreviousClosePrice);
  const pct = parseNum(data?.fluctuationsRatio);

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
    changePct: Number(changePct.toFixed(2)),
    provider: 'Naver',
  };
}

async function fetchNaverMarketIndex(category, reutersCode) {
  const url = `https://m.stock.naver.com/front-api/marketIndex/productDetail?category=${encodeURIComponent(category)}&reutersCode=${encodeURIComponent(reutersCode)}`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0',
      'Referer': 'https://m.stock.naver.com/',
    },
  });
  if (!res.ok) throw new Error(`Naver marketIndex HTTP ${res.status}`);
  const json = await res.json();
  const data = json?.result || json;

  const price = parseNum(
    data?.closePrice ?? data?.calcPrice ?? data?.currentPrice ?? data?.lastPrice
  );

  const rawPct =
    data?.fluctuationsRatio ??
    data?.changeRate ??
    data?.fluctuationRate ??
    data?.ratio;
  let pct = parseNum(rawPct);

  const rawDiff =
    data?.fluctuations ??
    data?.compareToPreviousClosePrice ??
    data?.changePrice ??
    data?.diff;
  const diff = parseNum(rawDiff);

  const prevClose = parseNum(
    data?.previousClosePrice ?? data?.prevClosePrice ?? data?.basePrice
  );

  if (!Number.isFinite(price) || price <= 0) {
    throw new Error(`Invalid Naver marketIndex price for ${reutersCode}`);
  }

  if (!Number.isFinite(pct)) {
    if (Number.isFinite(prevClose) && prevClose > 0) {
      pct = ((price - prevClose) / prevClose) * 100;
    } else if (Number.isFinite(diff) && price - diff > 0) {
      pct = (diff / (price - diff)) * 100;
    } else {
      pct = NaN;
    }
  }

  if (Number.isFinite(diff) && diff < 0 && Number.isFinite(pct) && pct > 0) {
    pct = -pct;
  }

  return {
    price: Number(price.toFixed(2)),
    changePct: Number.isFinite(pct) ? Number(pct.toFixed(2)) : null,
    provider: 'Naver',
  };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=120');

  const fetchYahoo = async (symbol, range = '5d', interval = '1d') => {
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

    const prevClose =
      typeof meta.previousClose === 'number' && Number.isFinite(meta.previousClose)
        ? meta.previousClose
        : closes.length >= 2
          ? closes[closes.length - 2]
          : lastClose;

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

  const applyOverride = async (item, fetcher) => {
    try {
      const ov = await fetcher();
      const hasValidPct = typeof ov.changePct === 'number' && Number.isFinite(ov.changePct);
      return {
        ...item,
        price: ov.price,
        changePct: hasValidPct ? ov.changePct : item.changePct,
        source: hasValidPct ? ov.provider : `${ov.provider}PriceOnly`,
      };
    } catch {
      return {
        ...item,
        source: 'YahooFallback',
      };
    }
  };

  const fetchNaverFuturesCandidates = async () => {
    const candidates = [
      ['futures', 'NQcv1'],
      ['futures', 'NDXc1'],
      ['worldIndex', 'NQ=F'],
      ['worldIndex', 'NDX'],
    ];
    for (const [cat, code] of candidates) {
      try {
        const r = await fetchNaverMarketIndex(cat, code);
        if (r.price > 1000) return r;
      } catch {
        // 다음 후보 시도
      }
    }
    throw new Error('No Naver futures candidate succeeded');
  };

  try {
    const [
      kospiRaw,
      kosdaqRaw,
      nasdaqFutRaw,
      sp500,
      sox,
      vix,
      us10y,
      usdkrw,
      wtiRaw,
      goldRaw,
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
      fetchYahoo('NQ=F', '2d', '1d'),
      fetchYahoo('^GSPC', '5d', '1d'),
      fetchYahoo('^SOX', '5d', '1d'),
      fetchYahoo('^VIX', '5d', '1d'),
      fetchYahoo('^TNX', '5d', '1d'),
      fetchYahoo('KRW=X', '5d', '1d'),
      fetchYahoo('CL=F', '2d', '1d'),
      fetchYahoo('GC=F', '2d', '1d'),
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

    const [kospi, kosdaq, nasdaqFutOverridden, wti, gold] = await Promise.all([
      applyOverride(kospiRaw, () => fetchNaverIndex('KOSPI')),
      applyOverride(kosdaqRaw, () => fetchNaverIndex('KOSDAQ')),
      applyOverride(nasdaqFutRaw, fetchNaverFuturesCandidates),
      applyOverride(wtiRaw, () => fetchNaverMarketIndex('energy', 'CLcv1')),
      applyOverride(goldRaw, () => fetchNaverMarketIndex('metals', 'GCcv1')),
    ]);

    const nasdaqFut = guardFuturesItem('nasdaqFut', nasdaqFutOverridden, { maxAbsPct: 8 });

    return res.status(200).json({
      isLive: true,
      updatedAt: new Date().toISOString(),
      dataTimestamp: getKstTimestamp(),
      source: 'Naver KR/MarketIndex + Yahoo Finance',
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