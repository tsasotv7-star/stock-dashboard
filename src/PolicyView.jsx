export default function PolicyView() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 box-border space-y-6 text-slate-100">
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
          About & Policies
        </p>
        <h1 className="mt-2 text-2xl font-bold text-white">
          사이트 소개 · 운영 정책 · 데이터 유의사항
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          본 웹 대시보드는 주요 시장 지표, 거시경제 일정 및 섹터 흐름을 정리해
          참고용으로 보여주는 개인·정보 안내용 화면입니다.
        </p>
      </section>

      <section className="rounded-2xl border border-amber-500/35 bg-amber-950/25 p-6 space-y-3">
        <h2 className="text-lg font-semibold text-amber-300">
          투자 유의 및 시세·일정 데이터 안내 (Disclaimer)
        </h2>
        <p className="text-sm leading-relaxed text-slate-200">
          본 사이트에서 제공하는 시세, 차트, 지표 해석, 섹터 비중 예시 및 시장 요약은
          참고용 정보일 뿐이며, 특정 종목이나 자산의 매수·매도를 권유하거나 투자 결과를
          보장하지 않습니다. 모든 투자 판단과 책임은 이용자 본인에게 있습니다.
        </p>
        <ul className="space-y-2 text-sm leading-relaxed text-slate-200 list-disc pl-5">
          <li>
            <strong>시세·차트 지연 및 대체(폴백/시뮬레이션) 가능성:</strong> 외부 시세 피드 및
            API 환경에 따라 표시되는 수치는 실시간 체결가가 아닐 수 있으며, 지연되거나
            일시 장애·휴장 시 대체(폴백/시뮬레이션) 값으로 표시될 수 있습니다.
          </li>
          <li>
            <strong>주요 일정(CPI·FOMC·만기일) 변동 가능성:</strong> 미국 CPI 발표, FOMC
            금리결정, 국내 선물·옵션 만기일 등의 D-Day 및 일정은 시장 기준(한국 KST·미국
            현지), 시차, 휴장 및 일정 변경 변수에 따라 실제 발표·만기일과 차이가 날 수 있습니다.
          </li>
        </ul>
      </section>

      <section className="grid gap-6 md:grid-cols-2 min-w-0 w-full">
        <article className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
          <h2 className="text-lg font-semibold text-white">
            개인정보 및 브라우저 저장 안내
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            별도의 회원가입 없이 이용할 수 있으며, 기본 제공 과정에서 불필요한
            개인정보를 직접 수집·저장하지 않습니다. 테마, 비중 입력값 등 사용자 설정은
            주로 브라우저 localStorage에 보관됩니다.
          </p>
        </article>

        <article className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
          <h2 className="text-lg font-semibold text-white">
            콘텐츠 이용 및 문의 안내
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            제공되는 화면 구성과 텍스트는 참고 목적으로만 활용해 주시기 바라며,
            데이터 시점이나 시장 상황에 따라 일부 수치가 실제와 다를 수 있습니다.
            오류 제보 및 문의는 저장소 이슈 또는 안내된 채널을 이용해 주세요.
          </p>
        </article>
      </section>
    </div>
  );
}
