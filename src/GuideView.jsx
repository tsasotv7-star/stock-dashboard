export default function GuideView({ theme, onGoDashboard }) {
  const isLight = theme === 'light';

  return (
    <div className={`max-w-7xl mx-auto px-4 sm:px-6 box-border space-y-8 ${isLight ? 'text-slate-800' : 'text-slate-100'}`}>
      <section
        className={`rounded-2xl border p-6 ${
          isLight
            ? 'border-slate-200 bg-white'
            : 'border-slate-800 bg-slate-900/70'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4 max-w-7xl mx-auto px-4 sm:px-6 box-border">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-sky-400">
              Market & Indicator Guide
            </p>
            <h1 className={`mt-2 text-2xl font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
              지표 해설 · 자산배분 기준 가이드
            </h1>
          </div>
          {onGoDashboard && (
            <button
              type="button"
              onClick={onGoDashboard}
              className="rounded-xl border border-sky-500/40 bg-sky-500/10 px-4 py-2 text-xs font-semibold text-sky-400 hover:bg-sky-500/20"
            >
              대시보드로 돌아가기
            </button>
          )}
        </div>
        <p className={`mt-3 text-sm leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
          대시보드의 시장 컨디션 점수와 권장 자산배분 비중을 해석할 때 참고하는
          핵심 기술적 지표, 거시경제 변수 및 리밸런싱 원칙을 정리한 기준서입니다.
        </p>
      </section>

      <section className="grid gap-6 md:grid-cols-2 min-w-0 w-full">
        <article
          className={`rounded-2xl border p-6 ${
            isLight
              ? 'border-slate-200 bg-white'
              : 'border-slate-800 bg-slate-900/60'
          }`}
        >
          <h2 className={`text-lg font-semibold ${isLight ? 'text-slate-900' : 'text-white'}`}>
            200일선 vs 240일선 활용 기준
          </h2>
          <p className={`mt-3 text-sm leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
            200일 이동평균선은 약 10개월 평균 가격으로 미국·글로벌 지수와
            외국인·기관의 대세 추세 판단에 자주 쓰이며, 240일 이동평균선은
            국내 증시의 1년 평균 거래일(약 240~250일)을 반영해 장기 매물대와
            추세 전환 여부를 점검할 때 유용합니다.
          </p>
        </article>

        <article
          className={`rounded-2xl border p-6 ${
            isLight
              ? 'border-slate-200 bg-white'
              : 'border-slate-800 bg-slate-900/60'
          }`}
        >
          <h2 className={`text-lg font-semibold ${isLight ? 'text-slate-900' : 'text-white'}`}>
            VIX(변동성 지수)와 매크로 변수
          </h2>
          <p className={`mt-3 text-sm leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
            VIX는 향후 30일간 예상되는 시장 변동성을 나타내며, 국제 유가,
            미 국채 10년물 금리, 물가(CPI) 발표와 원/달러 환율 흐름이 맞물릴 때
            시장 위험 선호도와 권장 현금 비중에 직접적인 영향을 줍니다.
          </p>
        </article>
      </section>

      <section
        className={`rounded-2xl border p-6 ${
          isLight
            ? 'border-slate-200 bg-white'
            : 'border-slate-800 bg-slate-900/60'
        }`}
      >
        <h2 className={`text-lg font-semibold ${isLight ? 'text-slate-900' : 'text-white'}`}>
          자산배분 · 리밸런싱 운용 원칙
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3 min-w-0 w-full">
          <div
            className={`rounded-xl border p-4 ${
              isLight
                ? 'border-slate-200 bg-slate-50'
                : 'border-slate-800 bg-slate-950/60'
            }`}
          >
            <h3 className="font-semibold text-sky-400">1. 현금 비중 버퍼 운용</h3>
            <p className={`mt-2 text-sm leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
              시장 컨디션 점수가 낮아지거나 주요 경제지표·정책 일정을 앞둔
              구간에서는 권장 현금 비중을 높여 변동성 확대에 대비합니다.
            </p>
          </div>

          <div
            className={`rounded-xl border p-4 ${
              isLight
                ? 'border-slate-200 bg-slate-50'
                : 'border-slate-800 bg-slate-950/60'
            }`}
          >
            <h3 className="font-semibold text-sky-400">2. 상대강도(RS) 기반 선별</h3>
            <p className={`mt-2 text-sm leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
              지수 대비 상대강도가 높고 기관·외국인 수급이 동반되는 상위
              섹터에 주식 비중을 우선 배분해 시장 주도 흐름을 따라갑니다.
            </p>
          </div>

          <div
            className={`rounded-xl border p-4 ${
              isLight
                ? 'border-slate-200 bg-slate-50'
                : 'border-slate-800 bg-slate-950/60'
            }`}
          >
            <h3 className="font-semibold text-sky-400">3. 목표 비중 리밸런싱</h3>
            <p className={`mt-2 text-sm leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
              내 현재 비중과 알고리즘 권장 비중의 차이가 커질 때 분할 매수·분할
              매도로 격차를 줄여 과도한 쏠림과 뇌동매매를 방지합니다.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
