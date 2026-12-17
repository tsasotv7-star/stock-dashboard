export function formatSeriesDate(idx, count, timeframe) {
  const baseDate = new Date(2026, 11, 8);
  const offset = count - 1 - idx;
  const d = new Date(baseDate);
  if (timeframe === 'daily') {
    d.setDate(d.getDate() - offset);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${mm}/${dd}`;
  }
  if (timeframe === 'weekly') {
    d.setDate(d.getDate() - offset * 7);
    const yy = String(d.getFullYear()).slice(-2);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yy}.${mm}.${dd}`;
  }
  d.setMonth(d.getMonth() - offset);
  const yy = String(d.getFullYear()).slice(-2);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${yy}.${mm}월`;
}

export function buildMetricSeries(currentVal, timeframe) {
  const count = timeframe === 'daily' ? 20 : timeframe === 'weekly' ? 16 : 12;
  const closes = [];
  const cursor = currentVal * (currentVal > 20 ? 0.94 : 0.85);
  for (let i = 0; i < count; i++) {
    const progress = (i + 1) / count;
    const wave = Math.sin(i * 0.95) * (Math.abs(currentVal) * 0.03 + 0.15);
    const val =
      i === count - 1
        ? currentVal
        : Number((cursor + (currentVal - cursor) * progress + wave).toFixed(2));
    closes.push(val);
  }
  const volUnit = Math.max(
    0.18,
    Math.abs(currentVal) * (timeframe === 'daily' ? 0.014 : timeframe === 'weekly' ? 0.025 : 0.038)
  );

  return closes.map((closeVal, idx) => {
    const prevClose =
      idx === 0 ? Number((closeVal - Math.sin(idx) * volUnit).toFixed(2)) : closes[idx - 1];
    const openVal = Number((prevClose + Math.cos(idx * 1.3) * volUnit * 0.25).toFixed(2));
    const upperWick =
      Math.abs(Math.sin(idx * 1.7 + 0.4)) * volUnit * 0.85 + volUnit * 0.15;
    const lowerWick =
      Math.abs(Math.cos(idx * 1.5 + 0.2)) * volUnit * 0.85 + volUnit * 0.15;
    const highVal = Number((Math.max(openVal, closeVal) + upperWick).toFixed(2));
    const lowVal = Number((Math.min(openVal, closeVal) - lowerWick).toFixed(2));

    const slice = closes.slice(Math.max(0, idx - 4), idx + 1);
    const ma5 = Number((slice.reduce((a, b) => a + b, 0) / slice.length).toFixed(2));
    return {
      label: formatSeriesDate(idx, count, timeframe),
      open: openVal,
      high: highVal,
      low: lowVal,
      close: closeVal,
      value: closeVal,
      ma5,
    };
  });
}

export function buildSectorRsSeries(sectorScore, timeframe, changePct = 0) {
  const count = timeframe === 'daily' ? 20 : timeframe === 'weekly' ? 16 : 12;
  const safeChange = Number.isFinite(Number(changePct)) ? Number(changePct) : 0;
  const baseStart = 96 + (sectorScore - 50) * 0.12;
  const targetEnd = 100 + (sectorScore - 50) * 0.35 + safeChange * 0.8;
  const rows = [];
  for (let i = 0; i < count; i++) {
    const p = (i + 1) / count;
    const wave = Math.sin(i * 0.85) * 1.4;
    const rs = Number((baseStart + (targetEnd - baseStart) * p + wave).toFixed(2));
    rows.push(rs);
  }
  return rows.map((val, idx) => {
    const slice = rows.slice(Math.max(0, idx - 4), idx + 1);
    const ma5 = Number((slice.reduce((a, b) => a + b, 0) / slice.length).toFixed(2));
    return {
      label: formatSeriesDate(idx, count, timeframe),
      rs: val,
      ma5,
    };
  });
}
