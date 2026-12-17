import React, { useState } from 'react';

export default function CandleChart({
  data,
  unit = '',
  dangerLine,
  dangerLabel,
  safeLine,
  safeLabel,
  isLightTheme = false,
}) {
  const [hoverIdx, setHoverIdx] = useState(null);
  if (!data || data.length === 0) return null;

  const width = 680;
  const height = 240;
  const pad = { top: 24, right: 24, bottom: 36, left: 58 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const closesSorted = data
    .map((d) => d.close)
    .filter((v) => typeof v === 'number' && Number.isFinite(v))
    .sort((a, b) => a - b);
  const medianClose = closesSorted.length > 0 ? closesSorted[Math.floor(closesSorted.length / 2)] : null;
  const isReasonable = (v) => {
    if (typeof v !== 'number' || !Number.isFinite(v)) return false;
    if (typeof medianClose === 'number' && medianClose > 0) {
      return v >= medianClose * 0.35 && v <= medianClose * 1.85;
    }
    return true;
  };

  const allValues = [];
  data.forEach((d) => {
    if (isReasonable(d.high)) allValues.push(d.high);
    if (isReasonable(d.low)) allValues.push(d.low);
    if (typeof d.ma5 === 'number' && isReasonable(d.ma5)) allValues.push(d.ma5);
  });
  if (allValues.length === 0) {
    data.forEach((d) => {
      if (typeof d.close === 'number' && Number.isFinite(d.close)) allValues.push(d.close);
    });
  }
  if (typeof dangerLine === 'number' && isReasonable(dangerLine)) allValues.push(dangerLine);
  if (typeof safeLine === 'number' && isReasonable(safeLine)) allValues.push(safeLine);

  const rawMin = Math.min(...allValues);
  const rawMax = Math.max(...allValues);
  const span = rawMax - rawMin || 1;
  const minVal = rawMin - span * 0.12;
  const maxVal = rawMax + span * 0.12;

  const slotW = plotW / data.length;
  const candleW = Math.max(5, Math.min(16, slotW * 0.56));
  const getX = (idx) => pad.left + (idx + 0.5) * slotW;
  const getY = (val) => pad.top + plotH - ((val - minVal) / (maxVal - minVal)) * plotH;

  const ma5Path = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(d.ma5).toFixed(1)}`)
    .join(' ');

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => minVal + t * (maxVal - minVal));
  const activeCandle = hoverIdx !== null && data[hoverIdx] ? data[hoverIdx] : null;
  const gridStroke = isLightTheme ? '#e2e8f0' : '#1e293b';
  const axisFill = isLightTheme ? '#334155' : '#cbd5e1';

  return (
    <div className="relative w-full h-full select-none">
      {activeCandle && (
        <div
          className={`pointer-events-none absolute top-2 right-3 z-10 rounded-xl border px-3 py-2 text-[11px] shadow-lg space-y-0.5 ${
            isLightTheme ? 'bg-white/95 border-slate-300 text-slate-800' : 'bg-slate-900/95 border-slate-700 text-slate-200'
          }`}
        >
          <div className="flex items-center justify-between gap-3 font-bold border-b border-slate-500/20 pb-1 mb-1">
            <span>{activeCandle.label}</span>
            <span className={activeCandle.close >= activeCandle.open ? 'text-rose-500' : 'text-sky-500'}>
              {activeCandle.close >= activeCandle.open ? '▲ 양봉' : '▼ 음봉'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
            <span>시가: <strong>{activeCandle.open}{unit}</strong></span>
            <span>고가: <strong className="text-rose-500">{activeCandle.high}{unit}</strong></span>
            <span>저가: <strong className="text-sky-500">{activeCandle.low}{unit}</strong></span>
            <span>종가: <strong>{activeCandle.close}{unit}</strong></span>
          </div>
        </div>
      )}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-full overflow-visible"
        onMouseLeave={() => setHoverIdx(null)}
      >
        {yTicks.map((tick, i) => {
          const yPos = getY(tick);
          return (
            <g key={i}>
              <line x1={pad.left} y1={yPos} x2={pad.left + plotW} y2={yPos} stroke={gridStroke} strokeDasharray="3 3" />
              <text x={pad.left - 10} y={yPos + 4.5} textAnchor="end" fill={axisFill} fontSize="13" fontWeight="600">
                {tick.toFixed(Math.abs(tick) >= 100 ? 0 : 1)}
              </text>
            </g>
          );
        })}

        {typeof dangerLine === 'number' && (
          <g>
            <line
              x1={pad.left}
              y1={getY(dangerLine)}
              x2={pad.left + plotW}
              y2={getY(dangerLine)}
              stroke="#f43f5e"
              strokeWidth="1.2"
              strokeDasharray="5 4"
            />
            {dangerLabel && (
              <text x={pad.left + plotW - 4} y={getY(dangerLine) - 5} textAnchor="end" fill="#e11d48" fontSize="10" fontWeight="700">
                {dangerLabel}
              </text>
            )}
          </g>
        )}

        {typeof safeLine === 'number' && (
          <g>
            <line
              x1={pad.left}
              y1={getY(safeLine)}
              x2={pad.left + plotW}
              y2={getY(safeLine)}
              stroke="#10b981"
              strokeWidth="1.2"
              strokeDasharray="5 4"
            />
            {safeLabel && (
              <text x={pad.left + plotW - 4} y={getY(safeLine) - 5} textAnchor="end" fill="#059669" fontSize="10" fontWeight="700">
                {safeLabel}
              </text>
            )}
          </g>
        )}

        <path d={ma5Path} fill="none" stroke="#f59e0b" strokeWidth="1.6" strokeDasharray="3 3" />

        {data.map((d, i) => {
          const cx = getX(i);
          const isBull = d.close >= d.open;
          const color = isBull ? '#f43f5e' : '#0284c7';
          const yHigh = getY(d.high);
          const yLow = getY(d.low);
          const yOpen = getY(d.open);
          const yClose = getY(d.close);
          const bodyTop = Math.min(yOpen, yClose);
          const bodyHeight = Math.max(2, Math.abs(yClose - yOpen));

          return (
            <g key={i}>
              <line x1={cx} y1={yHigh} x2={cx} y2={yLow} stroke={color} strokeWidth="1.5" />
              <rect
                x={cx - candleW / 2}
                y={bodyTop}
                width={candleW}
                height={bodyHeight}
                rx="1.5"
                fill={color}
                opacity={hoverIdx === i ? 1 : 0.9}
              />
            </g>
          );
        })}

        {data.map((d, i) => {
          const step = Math.ceil(data.length / 6);
          if (i % step !== 0 && i !== data.length - 1) return null;
          return (
            <text key={i} x={getX(i)} y={height - 8} textAnchor="middle" fill={axisFill} fontSize="13" fontWeight="600">
              {d.label}
            </text>
          );
        })}

        {hoverIdx !== null && (
          <line
            x1={getX(hoverIdx)}
            y1={pad.top}
            x2={getX(hoverIdx)}
            y2={pad.top + plotH}
            stroke={axisFill}
            strokeWidth="1"
            strokeDasharray="2 2"
          />
        )}
        {data.map((_, i) => (
          <rect
            key={i}
            x={pad.left + i * slotW}
            y={pad.top}
            width={slotW}
            height={plotH}
            fill="transparent"
            className="cursor-crosshair"
            onMouseEnter={() => setHoverIdx(i)}
          />
        ))}
      </svg>
    </div>
  );
}
