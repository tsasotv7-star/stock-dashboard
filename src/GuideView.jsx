export default function GuideView({ theme, onGoDashboard }) {
  const isLight = theme === "light";

  return (
    <div
      className={`max-w-7xl mx-auto px-4 sm:px-6 box-border space-y-6 ${
        isLight ? "text-slate-800" : "text-slate-100"
      }`}
    >
      <section
        className={`rounded-2xl border p-6 ${
          isLight
            ? "border-slate-200 bg-white"
            : "border-slate-800 bg-slate-900/70"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-sky-400">
              Guide & How To Use
            </p>
            <h1
              className={`mt-1.5 text-2xl font-bold ${
                isLight ? "text-slate-900" : "text-white"
              }`}
            >
              지표 해설 · 대시보드 사용 가이드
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
        <p
          className={`mt-3 text-sm leading-relaxed ${
            isLight ? "text-slate-600" : "text-slate-300"
          }`}
        >
          시장을 처음 보거나 빠르게 점검할 때 화면의 각 영역과 조작 기능을 어떻게
          활용하면 좋은지 정리했습니다. 모든 수치는 투자 판단을 돕는 참고용입니다.
        </p>
      </section>

      <section
        className={`rounded-2xl border p-6 space-y-4 ${
          isLight
            ? "border-slate-200 bg-white"
            : "border-slate-800 bg-slate-900/60"
        }`}
      >
        <h2
          className={`text-lg font-semibold ${
            isLight ? "text-slate-900" : "text-white"
          }`}
        >
          1. 한눈에 보는 대시보드 사용 순서
        </h2>
        <div className="grid gap-4 md:grid-cols-3 min-w-0 w-full">
          <div
            className={`rounded-xl border p-4 ${
              isLight
                ? "border-slate-200 bg-slate-50"
                : "border-slate-800 bg-slate-950/60"
            }`}
          >
            <h3 className="font-semibold text-sky-400">① 시장 온도·현금 비중 확인</h3>
            <p
              className={`mt-2 text-sm leading-relaxed ${
                isLight ? "text-slate-600" : "text-slate-300"
              }`}
            >
              상단 요약과 컨디션 게이지에서 현재 시장이 공격·중립·방어 중 어느 쪽에
              가까운지 보고, 내 현금 비중과 비교해 무리한 추격 매수를 피합니다.
            </p>
          </div>

          <div
            className={`rounded-xl border p-4 ${
              isLight
                ? "border-slate-200 bg-slate-50"
                : "border-slate-800 bg-slate-950/60"
            }`}
          >
            <h3 className="font-semibold text-sky-400">② 10대 핵심 지표·차트 점검</h3>
            <p
              className={`mt-2 text-sm leading-relaxed ${
                isLight ? "text-slate-600" : "text-slate-300"
              }`}
            >
              코스피·코스닥·나스닥 선물·S&P 500·반도체·VIX·미 10년물·환율·유가·금
              카드를 눌러 흐름을 보고, 부담·경계 신호가 겹칠 때는 보수적으로 봅니다.
            </p>
          </div>

          <div
            className={`rounded-xl border p-4 ${
              isLight
                ? "border-slate-200 bg-slate-50"
                : "border-slate-800 bg-slate-950/60"
            }`}
          >
            <h3 className="font-semibold text-sky-400">③ 섹터 흐름·정책·일정 참고</h3>
            <p
              className={`mt-2 text-sm leading-relaxed ${
                isLight ? "text-slate-600" : "text-slate-300"
              }`}
            >
              관심 섹터의 추세·수급과 국내외 정책 요약, CPI·FOMC·만기일 일정을 함께
              살펴보며 분할 매수·분할 매도 원칙을 세웁니다.
            </p>
          </div>
        </div>
      </section>

      <section
        className={`rounded-2xl border p-6 space-y-4 ${
          isLight
            ? "border-slate-200 bg-white"
            : "border-slate-800 bg-slate-900/60"
        }`}
      >
        <h2
          className={`text-lg font-semibold ${
            isLight ? "text-slate-900" : "text-white"
          }`}
        >
          2. 주요 화면·조작 기능 활용법
        </h2>
        <div className="grid gap-4 md:grid-cols-3 min-w-0 w-full">
          <div
            className={`rounded-xl border p-4 ${
              isLight
                ? "border-slate-200 bg-slate-50"
                : "border-slate-800 bg-slate-950/60"
            }`}
          >
            <h3 className="font-semibold text-emerald-400">차트 모달(캔들·라인·주기)</h3>
            <p
              className={`mt-2 text-sm leading-relaxed ${
                isLight ? "text-slate-600" : "text-slate-300"
              }`}
            >
              지표 카드나 섹터 카드의 차트 영역을 누르면 팝업 차트가 열리며, 캔들/라인
              스타일과 일·주·월 등 기간 단위를 바꿔 추이를 확인할 수 있습니다.
            </p>
          </div>

          <div
            className={`rounded-xl border p-4 ${
              isLight
                ? "border-slate-200 bg-slate-50"
                : "border-slate-800 bg-slate-950/60"
            }`}
          >
            <h3 className="font-semibold text-emerald-400">섹터 비중조절·보기·고정</h3>
            <p
              className={`mt-2 text-sm leading-relaxed ${
                isLight ? "text-slate-600" : "text-slate-300"
              }`}
            >
              100% 비중 기준에 맞춰 내 섹터 비중을 입력해 비교할 수 있고, 카드/원형 보기
              전환과 관심 섹터 핀(Pin) 고정 기능으로 자주 보는 섹터를 쉽게 관리합니다.
            </p>
          </div>

          <div
            className={`rounded-xl border p-4 ${
              isLight
                ? "border-slate-200 bg-slate-50"
                : "border-slate-800 bg-slate-950/60"
            }`}
          >
            <h3 className="font-semibold text-emerald-400">화면 설정 및 브라우저 자동저장</h3>
            <p
              className={`mt-2 text-sm leading-relaxed ${
                isLight ? "text-slate-600" : "text-slate-300"
              }`}
            >
              테마·화면 설정과 현금/섹터 입력값은 별도 로그인 없이 사용 중인 브라우저
              localStorage에 자동 저장되며, 필요할 때 기본값으로 초기화할 수 있습니다.
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-2 min-w-0 w-full">
        <article
          className={`rounded-2xl border p-6 ${
            isLight
              ? "border-slate-200 bg-white"
              : "border-slate-800 bg-slate-900/60"
          }`}
        >
          <h2
            className={`text-lg font-semibold ${
              isLight ? "text-slate-900" : "text-white"
            }`}
          >
            3. 주요 지표 읽는 법
          </h2>
          <ul
            className={`mt-3 space-y-2 text-sm leading-relaxed list-disc pl-5 ${
              isLight ? "text-slate-600" : "text-slate-300"
            }`}
          >
            <li>
              <strong>지수·선물·반도체:</strong> 국내외 대형주 수급과 기술주·AI·야간
              위험선호 흐름을 보여줍니다.
            </li>
            <li>
              <strong>VIX 변동성:</strong> 낮을수록 차분하고, 20pt 이상 경계·25pt 이상
              방어 구간으로 갈수록 급등락 위험이 커집니다.
            </li>
            <li>
              <strong>미 10년물 금리·환율:</strong> 금리 급등이나 환율 상승은 성장주
              할인율 부담 및 외국인 수급 변수로 작용합니다.
            </li>
            <li>
              <strong>WTI 원유·금 선물:</strong> 유가는 인플레이션·에너지 변수, 금은
              안전자산 선호 및 실질금리 신호로 함께 참고합니다.
            </li>
          </ul>
        </article>

        <article
          className={`rounded-2xl border p-6 ${
            isLight
              ? "border-slate-200 bg-white"
              : "border-slate-800 bg-slate-900/60"
          }`}
        >
          <h2
            className={`text-lg font-semibold ${
              isLight ? "text-slate-900" : "text-white"
            }`}
          >
            4. 이동평균선·정책·일정 활용 팁
          </h2>
          <ul
            className={`mt-3 space-y-2 text-sm leading-relaxed list-disc pl-5 ${
              isLight ? "text-slate-600" : "text-slate-300"
            }`}
          >
            <li>
              <strong>200일선 vs 240일선:</strong> 200일선은 글로벌·미국 대세 추세,
              240일선은 국내 증시 약 1년 거래일 기준 장기 추세·매물대 점검에 유용합니다.
            </li>
            <li>
              <strong>국내외 주요 정책:</strong> 현재 시장과 맞물려 볼 만한 정책 방향과
              영향 업종을 빠르게 훑어보는 참고용 요약입니다.
            </li>
            <li>
              <strong>CPI·FOMC·국내 선물·옵션 만기일:</strong> 큰 변동성이 생기기 쉬운
              이벤트를 미리 파악해 현금 여력을 점검하는 용도로 활용하세요.
            </li>
          </ul>
        </article>
      </section>

      <section
        className={`rounded-2xl border p-6 ${
          isLight
            ? "border-slate-200 bg-white"
            : "border-slate-800 bg-slate-900/60"
        }`}
      >
        <h2
          className={`text-lg font-semibold ${
            isLight ? "text-slate-900" : "text-white"
          }`}
        >
          5. 운용 시 꼭 기억할 기본 원칙
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3 min-w-0 w-full">
          <div
            className={`rounded-xl border p-4 ${
              isLight
                ? "border-slate-200 bg-slate-50"
                : "border-slate-800 bg-slate-950/60"
            }`}
          >
            <h3 className="font-semibold text-sky-400">현금 버퍼 확보</h3>
            <p
              className={`mt-2 text-sm leading-relaxed ${
                isLight ? "text-slate-600" : "text-slate-300"
              }`}
            >
              변동성이 커지거나 주요 발표·만기일이 가까울 때는 현금 여유를 두어
              흔들림에 대응합니다.
            </p>
          </div>

          <div
            className={`rounded-xl border p-4 ${
              isLight
                ? "border-slate-200 bg-slate-50"
                : "border-slate-800 bg-slate-950/60"
            }`}
          >
            <h3 className="font-semibold text-sky-400">주도 흐름 중심 선별</h3>
            <p
              className={`mt-2 text-sm leading-relaxed ${
                isLight ? "text-slate-600" : "text-slate-300"
              }`}
            >
              근거 없이 급등하는 테마를 쫓기보다 추세와 수급이 뒷받침되는 섹터를
              우선 점검합니다.
            </p>
          </div>

          <div
            className={`rounded-xl border p-4 ${
              isLight
                ? "border-slate-200 bg-slate-50"
                : "border-slate-800 bg-slate-950/60"
            }`}
          >
            <h3 className="font-semibold text-sky-400">분할 매수·매도</h3>
            <p
              className={`mt-2 text-sm leading-relaxed ${
                isLight ? "text-slate-600" : "text-slate-300"
              }`}
            >
              한 번에 비중을 싣거나 털기보다 기준을 정해 나누어 움직이면 감정적인
              매매를 줄일 수 있습니다.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
