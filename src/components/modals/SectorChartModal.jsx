import React from 'react';
import { IconX } from '../icons/DashboardIcons';
import LineChart from '../charts/LineChart';

export default function SectorChartModal({
  sectorChartData,
  sectorChartTimeframe,
  setSectorChartTimeframe,
  onClose,
  theme,
}) {
  const [hoveredIdx, setHoveredIdx] = React.useState(null);
  if (!sectorChartData) return null;
  const isLightTheme = theme.isLight;
  const { sector } = sectorChartData;
  const strategyText =
    sector.desc ||
    `${sector.name} 섹터는 ${sector.watchMetrics || "핵심 매크로·업종 지표"} 흐름과 ${
      sector.flowSignal || "수급 및 240일선 추세"
    }를 함께 점검하며 접근하는 전략이 유효합니다. 추세 지지 시 분할 비중 확대, 추세 이탈·과열 구간에서는 비중 상한과 분할 원칙을 유지하세요.`;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-2xl rounded-2xl border p-5 sm:p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto ${theme.cardBg}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5">
            <h3 className={`text-lg font-extrabold ${theme.strongText}`}>{sector.name}</h3>
            {sector.keywords && (
              <div className="flex flex-wrap gap-1.5">
                {sector.keywords.map((kw, i) => (
                  <span
                    key={i}
                    className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-500 border border-cyan-500/30"
                  >
                    #{kw}
                  </span>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`p-1.5 rounded-lg border shrink-0 ${theme.chipIdle}`}
          >
            <IconX className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className={`text-sm font-extrabold ${theme.strongText}`}>
            업종 상대강도(RS) 차트 · 모멘텀{' '}
            <span className="text-cyan-500">{sector.score}점</span>
          </div>

          <div className={`inline-flex rounded-xl p-1 border ${theme.subCardBg}`}>
            {[
              { id: 'daily', label: '일봉 (20일)' },
              { id: 'weekly', label: '주봉 (16주)' },
              { id: 'monthly', label: '월봉 (12개월)' },
            ].map((tf) => (
              <button
                key={tf.id}
                type="button"
                onClick={() => setSectorChartTimeframe(tf.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                  sectorChartTimeframe === tf.id ? 'bg-cyan-500 text-white' : theme.mutedText
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>
        </div>

        <div className={`h-60 w-full border rounded-xl p-3 sm:p-4 ${theme.subCardBg}`}>
          <LineChart
            data={sectorChartData.series}
            primaryKey="rs"
            secondaryKey="ma5"
            primaryColor={sector.color}
            primaryLabel="업종 상대강도(RS)"
            secondaryLabel="5기간 이평"
            unit="pt"
            safeLine={100}
            safeLabel="시장평균 기준선 (100pt)"
            isLightTheme={isLightTheme}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className={`border rounded-xl p-3.5 space-y-1 ${theme.subCardBg}`}>
            <div className="text-[11px] font-extrabold text-amber-500">핵심 연동 지표값</div>
            <p className={`text-xs leading-relaxed ${isLightTheme ? 'text-slate-700' : 'text-slate-300'}`}>
              {sector.watchMetrics}
            </p>
          </div>
          <div className={`border rounded-xl p-3.5 space-y-1 ${theme.subCardBg}`}>
            <div className="text-[11px] font-extrabold text-emerald-500">업종 차트 · 수급 이동 체크</div>
            <p className={`text-xs leading-relaxed ${isLightTheme ? 'text-slate-700' : 'text-slate-300'}`}>
              {sector.flowSignal}
            </p>
          </div>
        </div>

        <div className={`border rounded-xl p-4 space-y-1.5 ${theme.subCardBg}`}>
          <div className="text-xs font-extrabold text-cyan-500">섹터 구조 및 투자 전략</div>
          <p className={`text-xs leading-relaxed ${isLightTheme ? 'text-slate-700' : 'text-slate-300'}`}>
            {strategyText}
          </p>
          {sector.refTickers && (
            <p className={`text-[11px] pt-1 border-t border-slate-500/15 ${theme.mutedText}`}>
              참고 밸류체인(변동 가능): {sector.refTickers}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
