import React from 'react';
import { IconX } from '../icons/DashboardIcons';
import CandleChart from '../charts/CandleChart';
import LineChart from '../charts/LineChart';

export default function MetricChartModal({
  chartData,
  chartStyle,
  setChartStyle,
  chartTimeframe,
  setChartTimeframe,
  onClose,
  theme,
}) {
  if (!chartData) return null;
  const isLightTheme = theme.isLight;

  const formattedCurrent =
    typeof chartData.currentVal === 'number' && Number.isFinite(chartData.currentVal)
      ? chartData.currentVal.toLocaleString('en-US', { maximumFractionDigits: 2 })
      : chartData.currentVal;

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
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className={`text-lg font-extrabold ${theme.strongText}`}>{chartData.meta.title}</h3>
              {chartData.meta.symbol && (
                <span className={`text-[11px] px-2 py-0.5 rounded border font-mono ${theme.subCardBg} ${theme.mutedText}`}>
                  {chartData.meta.symbol}
                </span>
              )}
              {chartData.isLiveSeries && (
                <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-bold">
                  실제 시세 차트
                </span>
              )}
            </div>
            <p className={`text-xs mt-0.5 ${theme.mutedText}`}>{chartData.meta.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`p-1.5 rounded-lg border ${theme.chipIdle}`}
          >
            <IconX className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 flex-wrap">
            <div className={`text-2xl font-black ${theme.strongText}`}>
              현재:{' '}
              <span style={{ color: chartData.meta.color }}>
                {formattedCurrent}
                {chartData.meta.unit || ''}
              </span>
            </div>
            {chartStyle === 'candle' && (
              <div className={`hidden sm:flex items-center gap-2 text-[11px] ${theme.mutedText}`}>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-xs bg-rose-500 inline-block" /> 양봉(상승)
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-xs bg-sky-500 inline-block" /> 음봉(하락)
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className={`inline-flex rounded-xl p-1 border ${theme.subCardBg}`}>
              <button
                type="button"
                onClick={() => setChartStyle('candle')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                  chartStyle === 'candle' ? 'bg-rose-500 text-white' : theme.mutedText
                }`}
              >
                캔들차트
              </button>
              <button
                type="button"
                onClick={() => setChartStyle('line')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                  chartStyle === 'line' ? 'bg-cyan-500 text-white' : theme.mutedText
                }`}
              >
                라인차트
              </button>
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
                  onClick={() => setChartTimeframe(tf.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                    chartTimeframe === tf.id ? 'bg-cyan-500 text-white' : theme.mutedText
                  }`}
                >
                  {tf.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className={`h-64 sm:h-72 w-full border rounded-xl p-3 sm:p-4 ${theme.subCardBg}`}>
          {chartStyle === 'candle' ? (
            <CandleChart
              data={chartData.series}
              unit={chartData.meta.unit || ''}
              dangerLine={chartData.meta.dangerLine}
              dangerLabel={chartData.meta.dangerLabel}
              safeLine={chartData.meta.safeLine}
              safeLabel={chartData.meta.safeLabel}
              isLightTheme={isLightTheme}
            />
          ) : (
            <LineChart
              data={chartData.series}
              primaryKey="value"
              secondaryKey="ma5"
              primaryColor={chartData.meta.color}
              primaryLabel="지표 수치"
              secondaryLabel="5기간 이동평균"
              unit={chartData.meta.unit || ''}
              dangerLine={chartData.meta.dangerLine}
              dangerLabel={chartData.meta.dangerLabel}
              safeLine={chartData.meta.safeLine}
              safeLabel={chartData.meta.safeLabel}
              isLightTheme={isLightTheme}
            />
          )}
        </div>

        <div className={`border rounded-xl p-4 space-y-2 ${theme.subCardBg}`}>
          <div className="text-xs font-extrabold text-cyan-400">
            비중 조절 알고리즘 반영 기준 (쉽게 보기)
          </div>
          <p className={`text-xs leading-relaxed ${isLightTheme ? 'text-slate-700' : 'text-slate-200'}`}>
            {chartData.meta.guide ||
              '이 지표의 추세와 변동성은 시장 위험선호 점수와 권장 현금비중을 계산할 때 함께 참고됩니다.'}
          </p>
          <div className={`text-[11px] leading-relaxed pt-1 border-t ${isLightTheme ? 'border-slate-200 text-slate-600' : 'border-slate-800 text-slate-400'}`}>
            • <strong>업데이트 주기:</strong> 시세는 <strong>10분마다</strong> 새로고침하고, 권장 현금비중·국면은 <strong>1시간마다</strong> 점검합니다.
            <br />• <strong>잦은 변동 방지:</strong> 직전 확정값 대비 <strong>현금비중이 ±3%p 이상</strong> 변하거나 <strong>시장 국면이 바뀔 때만</strong> 반영합니다. (슬라이더·정책·일정을 직접 누르면 즉시 반영)
          </div>
        </div>
      </div>
    </div>
  );
}
