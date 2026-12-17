import React, { useState } from 'react';

export default function LineChart({
  data,
  primaryKey = 'value',
  secondaryKey = 'ma5',
  primaryColor = '#06b6d4',
  primaryLabel = '수치',
  secondaryLabel = '5기간 이평',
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

  const allVals = data.flatMap((d) => [d[primaryKey], d[secondaryKey]].filter((v) => typeof v === 'number'));
  if (typeof dangerLine === 'number') allVals.push(dangerLine);
  if (typeof safeLine === 'number') allVals.push(safeLine);

  const rawMin = Math.min(...allVals);
  const rawMax = Math.max(...allVals);
  const span = rawMax - rawMin || 1;
  const minVal = rawMin - span * 0.12;
  const maxVal = rawMax + span * 0.12;

  const getX = (idx) => pad.left + (idx / Math.max(1, data.length - 1)) * plotW;
  const getY = (val) => pad.top + plotH - ((val - minVal) / (maxVal - minVal)) * plotH;

  const linePath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(d[primaryKey]).toFixed(1)}`)
    .join(' ');
  const maPath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(d[secondaryKey]).toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${getX(data.length - 1).toFixed(1)} ${(pad.top + plotH).toFixed(1)} L ${getX(0).toFixed(1)} ${(pad.top + plotH).toFixed(1)} Z`;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => minVal + t * (maxVal - minVal));
  const activePoint = hoverIdx !== null && data[hoverIdx] ? data[hoverIdx] : null;
  const gridStroke = isLightTheme ? '#e2e8f0' : '#1e293b';
  const axisFill = isLightTheme ? '#334155' : '#cbd5e1';

  return (
    <div className="relative w-full h-full select-none">
      {activePoint && (
        <div
          className={`pointer-events-none absolute top-2 right-3 z-10 rounded-xl border px-3.5 py-2.5 text-xs shadow-xl space-y-1 ${
            isLightTheme
              ? 'bg-white/95 border-slate-300 text-slate-900'
              : 'bg-slate-950/95 border-cyan-500/40 text-slate-100'
          }`}
        >
          <div className="flex items-center justify-between gap-3 border-b border-slate-700/60 pb-1">
            <span className="text-xs font-extrabold tracking-tight">{activePoint.label}</span>
            <span className="text-[11px] font-semibold text-slate-400">기준 시점</span>
          </div>
          <div style={{ color: primaryColor }} className="text-xs font-extrabold">
            {primaryLabel}:{' '}
            <span className="text-sm font-black">
              {typeof activePoint[primaryKey] === 'number'
                ? activePoint[primaryKey].toFixed(2)
                : activePoint[primaryKey]}
              {unit}
            </span>
          </div>
          {typeof activePoint[secondaryKey] === 'number' && (
            <div className="text-amber-400 text-xs font-bold">
              {secondaryLabel}:{' '}
              <span className="font-black">
                {activePoint[secondaryKey].toFixed(2)}
                {unit}
              </span>
            </div>
          )}
        </div>
      )}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-full overflow-visible"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id="lineAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={primaryColor} stopOpacity="0.28" />
            <stop offset="100%" stopColor={primaryColor} stopOpacity="0.0" />
          </linearGradient>
        </defs>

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

        <path d={areaPath} fill="url(#lineAreaGrad)" />
        <path d={maPath} fill="none" stroke="#f59e0b" strokeWidth="1.6" strokeDasharray="4 3" />
        <path d={linePath} fill="none" stroke={primaryColor} strokeWidth="2.5" strokeLinecap="round" />

        {data.map((d, i) => {
          const step = Math.ceil(data.length / 6);
          if (i % step !== 0 && i !== data.length - 1) return null;
          return (
            <text key={i} x={getX(i)} y={height - 8} textAnchor="middle" fill={axisFill} fontSize="13" fontWeight="600">
              {d.label}
            </text>
          );
        })}

        {hoverIdx !== null && data[hoverIdx] && (
          <g>
            <line
              x1={getX(hoverIdx)}
              y1={pad.top}
              x2={getX(hoverIdx)}
              y2={pad.top + plotH}
              stroke={axisFill}
              strokeWidth="1"
              strokeDasharray="2 2"
            />
            <circle cx={getX(hoverIdx)} cy={getY(data[hoverIdx][primaryKey])} r="5" fill={primaryColor} stroke="#fff" strokeWidth="2" />
          </g>
        )}

        {data.map((_, i) => {
          const sliceW = plotW / data.length;
          return (
            <rect
              key={i}
              x={getX(i) - sliceW / 2}
              y={pad.top}
              width={sliceW}
              height={plotH}
              fill="transparent"
              className="cursor-crosshair"
              onMouseEnter={() => setHoverIdx(i)}
            />
          );
        })}
      </svg>
    </div>
  );
}
