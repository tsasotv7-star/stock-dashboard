import React from 'react';

export default function SentimentGauge({ score, isLightTheme }) {
  const clamped = Math.max(0, Math.min(100, score));
  const angle = -90 + (clamped / 100) * 180;

  let label = '중립 · 균형 구간';
  let statusColor = isLightTheme ? 'text-amber-700' : 'text-amber-400';
  if (clamped < 35) {
    label = '위험 · 방어 모드';
    statusColor = isLightTheme ? 'text-rose-700' : 'text-rose-400';
  } else if (clamped >= 70) {
    label = '긍정 · 추세 강세';
    statusColor = isLightTheme ? 'text-emerald-700' : 'text-emerald-400';
  }

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 240 135" className="w-60 h-36 overflow-visible">
        <defs>
          <linearGradient id="gaugeArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#f43f5e" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#10b981" />
          </linearGradient>
        </defs>
        <path
          d="M 24 115 A 96 96 0 0 1 216 115"
          fill="none"
          stroke={isLightTheme ? '#e2e8f0' : '#1e293b'}
          strokeWidth="16"
          strokeLinecap="round"
        />
        <path
          d="M 24 115 A 96 96 0 0 1 216 115"
          fill="none"
          stroke="url(#gaugeArcGrad)"
          strokeWidth="16"
          strokeLinecap="round"
        />
        <g transform={`translate(120, 115) rotate(${angle})`}>
          <polygon points="-4,0 4,0 0,-78" fill={isLightTheme ? '#0f172a' : '#f8fafc'} />
          <circle cx="0" cy="0" r="8" fill={isLightTheme ? '#0f172a' : '#f8fafc'} />
          <circle cx="0" cy="0" r="3.5" fill="#06b6d4" />
        </g>
        <text x="16" y="132" fontSize="10" fill={isLightTheme ? '#64748b' : '#94a3b8'} fontWeight="600">
          0 위험
        </text>
        <text x="108" y="12" fontSize="10" fill={isLightTheme ? '#64748b' : '#94a3b8'} fontWeight="600">
          50
        </text>
        <text x="192" y="132" fontSize="10" fill={isLightTheme ? '#64748b' : '#94a3b8'} fontWeight="600">
          100 긍정
        </text>
      </svg>
      <div className="text-center -mt-2">
        <div className={`text-3xl font-black tracking-tight ${isLightTheme ? 'text-slate-900' : 'text-white'}`}>
          {Math.round(clamped)}
          <span className="text-sm font-semibold opacity-60 ml-0.5">점</span>
        </div>
        <div className={`text-xs font-bold mt-0.5 ${statusColor}`}>{label}</div>
      </div>
    </div>
  );
}
