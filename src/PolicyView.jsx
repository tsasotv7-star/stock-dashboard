export default function PolicyView() {
  return (
    <div className="space-y-8 text-slate-100 max-w-7xl mx-auto px-4 sm:px-6 box-border">
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
          About & Policies
        </p>
        <h1 className="mt-2 text-2xl font-bold text-white">
          사이트 소개·운영 정책·면책조항
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          본 사이트는 주식 시장 지표, 거시경제 변수 및 주요 산업 테마를
          시각화하고 정리해 제공하는 정보 안내용 웹 대시보드입니다.
        </p>
      </section>

      <section className="rounded-2xl border border-amber-500/30 bg-amber-950/20 p-6">
        <h2 className="text-lg font-semibold text-amber-300">
          투자 유의 및 면책조항 (Disclaimer)
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-200">
          본 사이트에서 제공하는 차트, 지표 해석, 섹터 요약 및 시장 정보는
          학습과 참고를 목적으로 작성된 것이며, 특정 종목의 매수·매도를
          권유하거나 투자 결과를 보장하지 않습니다. 모든 투자의 최종 판단과
          책임은 투자자 본인에게 있습니다.
        </p>
      </section>

      <section className="grid gap-6 md:grid-cols-2 min-w-0 w-full">
        <article className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
          <h2 className="text-lg font-semibold text-white">
            개인정보처리방침 안내
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            본 사이트는 별도의 회원가입 없이 이용할 수 있으며, 기본 서비스
            제공 과정에서 불필요한 개인정보를 직접 수집·저장하지 않습니다.
            향후 분석 도구 또는 광고 서비스(예: Google AdSense)가 적용될 경우,
            쿠키(Cookie) 및 브라우저 식별자를 통한 맞춤형/비맞춤형 광고 제공
            방식과 관련 정책을 본 페이지에 명시합니다.
          </p>
        </article>

        <article className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
          <h2 className="text-lg font-semibold text-white">
            콘텐츠 이용 및 문의 안내
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            제공되는 텍스트와 구성 요소는 무단 복제·재배포를 지양하며,
            데이터 시점이나 시장 상황에 따라 일부 수치는 예시·참고용으로
            표시될 수 있습니다. 오류 제보 및 정책 관련 문의는 GitHub 저장소
            이슈 또는 안내된 연락 채널을 통해 접수할 수 있습니다.
          </p>
        </article>
      </section>
    </div>
  );
}
