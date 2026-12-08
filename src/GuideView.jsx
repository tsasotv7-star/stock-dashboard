export default function GuideView() {
  return (
    <div className="space-y-8 text-slate-100">
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-sky-400">
          Market & Indicator Guide
        </p>
        <h1 className="mt-2 text-2xl font-bold text-white">
          지표 해설·투자 기준 가이드
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          대시보드에서 다루는 주요 이동평균선, 변동성 지표, 거시경제 변수 및
          핵심 테마(폴더블·휴머노이드·전고체 배터리 등)를 이해하기 쉽게 정리한
          참고 가이드입니다.
        </p>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <article className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
          <h2 className="text-lg font-semibold text-white">
            200일선 vs 240일선 활용 기준
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            200일 이동평균선은 약 10개월 평균 가격으로 미국·글로벌 지수와
            외국인·기관의 대세 추세 판단에 자주 쓰이며, 240일 이동평균선은
            국내 증시의 1년 평균 거래일(약 240~250일)을 반영해 장기 매물대와
            바닥·추세 전환 여부를 점검할 때 유용합니다.
          </p>
        </article>

        <article className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
          <h2 className="text-lg font-semibold text-white">
            VIX(변동성 지수)와 매크로 변수
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            VIX는 향후 30일간 예상되는 시장 변동성을 나타내며, 유가 급등,
            국채 금리 움직임, 물가(CPI) 발표와 환율 흐름이 함께 맞물릴 때
            지수 변동성과 섹터별 차별화가 커지는 경향이 있습니다.
          </p>
        </article>
      </section>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
        <h2 className="text-lg font-semibold text-white">
          주요 섹터·테마 읽기 포인트
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <h3 className="font-semibold text-sky-300">폴더블·폼팩터</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              힌지·디지타이저 등 핵심 부품의 적용 라인업 범위와 슬림화·폼팩터
              확장에 따른 단가(ASP) 변화가 주요 체크포인트입니다.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <h3 className="font-semibold text-sky-300">휴머노이드·로봇</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              완성형 로봇 플랫폼과 액추에이터·감속기 등 구동 부품, 그리고
              장시간 구동을 뒷받침하는 배터리 기술 진척도를 함께 봅니다.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <h3 className="font-semibold text-sky-300">이차전지·전고체</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              기존 배터리의 ESS·원가 경쟁력 흐름과 함께, 고체전해질·황화리튬
              등 핵심 소재 및 공정·가압 장비 상용화 일정을 확인합니다.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
