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
          시장 분위기에 맞춰 현금 비중을 조절하고, 초보자도 섹터 흐름을 놓치지 않도록
          길잡이 역할을 하는 화면입니다. 모든 수치는 투자 판단을 돕는 참고용입니다.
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
          1. 시장 분위기별 현금 비중 조절 기준
        </h2>
        <div className="grid gap-4 md:grid-cols-3 min-w-0 w-full">
          <div
            className={`rounded-xl border p-4 ${
              isLight
                ? "border-slate-200 bg-slate-50"
                : "border-slate-800 bg-slate-950/60"
            }`}
          >
            <h3 className="font-semibold text-emerald-400">공격·우호 구간 (현금 10~15% 축소 여지)</h3>
            <p
              className={`mt-2 text-sm leading-relaxed ${
                isLight ? "text-slate-600" : "text-slate-300"
              }`}
            >
              지수·선물 흐름이 안정적이고 변동성·금리·환율 부담이 크지 않을 때입니다.
              주도 섹터 중심으로 비중을 유지하되, 흔들림 대비 최소 현금은 남깁니다.
            </p>
          </div>

          <div
            className={`rounded-xl border p-4 ${
              isLight
                ? "border-slate-200 bg-slate-50"
                : "border-slate-800 bg-slate-950/60"
            }`}
          >
            <h3 className="font-semibold text-amber-400">중립·혼조 구간 (현금 20~25% 기본 유지)</h3>
            <p
              className={`mt-2 text-sm leading-relaxed ${
                isLight ? "text-slate-600" : "text-slate-300"
              }`}
            >
              우호 신호와 부담 신호가 섞여 방향성이 엇갈리는 구간입니다. 성급히 현금을
              소진하기보다 기본 현금 비중을 지키며 분할로 대응합니다.
            </p>
          </div>

          <div
            className={`rounded-xl border p-4 ${
              isLight
                ? "border-slate-200 bg-slate-50"
                : "border-slate-800 bg-slate-950/60"
            }`}
          >
            <h3 className="font-semibold text-rose-400">경계·방어 구간 (현금 30~40%+ 확대)</h3>
            <p
              className={`mt-2 text-sm leading-relaxed ${
                isLight ? "text-slate-600" : "text-slate-300"
              }`}
            >
              변동성 확대, 금리·환율·유가 급등, 안전자산 방어 신호나 주요 일정이 겹칠
              때입니다. 현금 버퍼를 늘려 심리적 흔들림과 조정 리스크를 줄입니다.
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
          2. 초보자용 투자 섹터 네비게이터 기준
        </h2>
        <div className="grid gap-4 md:grid-cols-3 min-w-0 w-full">
          <div
            className={`rounded-xl border p-4 ${
              isLight
                ? "border-slate-200 bg-slate-50"
                : "border-slate-800 bg-slate-950/60"
            }`}
          >
            <h3 className="font-semibold text-sky-400">장기 추세선으로 옥석 가리기</h3>
            <p
              className={`mt-2 text-sm leading-relaxed ${
                isLight ? "text-slate-600" : "text-slate-300"
              }`}
            >
              국내 섹터는 240일선, 글로벌·미국 연계 흐름은 200일선을 큰 길잡이로 봅니다.
              추세 위 섹터는 주력 후보, 아래 섹터는 반등 확인용 보수 후보로 구분합니다.
            </p>
          </div>

          <div
            className={`rounded-xl border p-4 ${
              isLight
                ? "border-slate-200 bg-slate-50"
                : "border-slate-800 bg-slate-950/60"
            }`}
          >
            <h3 className="font-semibold text-sky-400">급등 테마 추격·쏠림 방지</h3>
            <p
              className={`mt-2 text-sm leading-relaxed ${
                isLight ? "text-slate-600" : "text-slate-300"
              }`}
            >
              단기 급등 테마를 뒤따라가거나 하락 추세 섹터에 한 번에 몰빵하지 않도록,
              정책·수급 흐름과 함께 100% 비중 기준 안에서 균형을 점검합니다.
            </p>
          </div>

          <div
            className={`rounded-xl border p-4 ${
              isLight
                ? "border-slate-200 bg-slate-50"
                : "border-slate-800 bg-slate-950/60"
            }`}
          >
            <h3 className="font-semibold text-sky-400">복합 신호 기준 차분한 조절</h3>
            <p
              className={`mt-2 text-sm leading-relaxed ${
                isLight ? "text-slate-600" : "text-slate-300"
              }`}
            >
              하루 이틀의 작은 숫자 변화보다 여러 신호가 겹치는지, 내 현금·섹터 비중이
              기준선에서 크게 벗어났는지를 보고 조금씩 나누어 조절합니다.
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
          3. 화면·조작 기능 활용법
        </h2>
        <div className="grid gap-4 md:grid-cols-3 min-w-0 w-full">
          <div
            className={`rounded-xl border p-4 ${
              isLight
                ? "border-slate-200 bg-slate-50"
                : "border-slate-800 bg-slate-950/60"
            }`}
          >
            <h3 className="font-semibold text-sky-400">차트 모달(캔들·라인·주기)</h3>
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
            <h3 className="font-semibold text-sky-400">섹터 비중조절·보기·고정</h3>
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
            <h3 className="font-semibold text-sky-400">화면 설정 및 브라우저 자동저장</h3>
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
            4. 10대 핵심 지표 읽는 법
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
            5. 정책·일정·운용 기본 원칙
          </h2>
          <ul
            className={`mt-3 space-y-2 text-sm leading-relaxed list-disc pl-5 ${
              isLight ? "text-slate-600" : "text-slate-300"
            }`}
          >
            <li>
              <strong>국내외 주요 정책:</strong> 현재 시장과 맞물려 볼 만한 정책 방향과
              영향 업종을 빠르게 훑어보는 참고용 요약입니다.
            </li>
            <li>
              <strong>CPI·FOMC·국내 선물·옵션 만기일:</strong> 변동성이 커지기 쉬운
              일정을 미리 확인해 현금 여력을 점검하세요.
            </li>
            <li>
              <strong>분할 매수·분할 매도:</strong> 한 번에 비중을 싣거나 털기보다
              기준을 정해 나누어 움직이면 감정적인 매매를 줄일 수 있습니다.
            </li>
          </ul>
        </article>
      </section>
    </div>
  );
}
