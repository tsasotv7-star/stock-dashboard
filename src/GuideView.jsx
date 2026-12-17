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
 Guide & Market Framework
 </p>
 <h1
 className={`mt-1.5 text-2xl font-bold ${
 isLight ? "text-slate-900" : "text-white"
 }`}
 >
 지표 해설 · 현금·섹터 가이드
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
 시장 분위기에 맞춰 현금 비중을 조절하고, 초보자도 섹터 흐름과 지수 신호를
 차분히 읽을 수 있도록 정리한 참고용 가이드입니다.
 </p>
 </section>

      <GuideSummaryCard />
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
 지수·선물 흐름이 안정적이고 변동성·금리·환율 압력이 크지 않을 때입니다.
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
 우호 신호와 경계 신호가 섞여 방향성이 엇갈리는 구간입니다. 성급히 현금을
 다 쓰거나 빼기보다 기본 현금 비중을 지키며 분할로 대응합니다.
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
 때입니다. 현금 버퍼를 늘려 계좌 흔들림과 조정 리스크를 줄입니다.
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
 추세 위 섹터는 주력 후보, 아래 섹터는 반등 확인용 보수 후보로 봅니다.
 </p>
 </div>

 <div
 className={`rounded-xl border p-4 ${
 isLight
 ? "border-slate-200 bg-slate-50"
 : "border-slate-800 bg-slate-950/60"
 }`}
 >
 <h3 className="font-semibold text-sky-400">급등 추격·하락 몰빵 방지</h3>
 <p
 className={`mt-2 text-sm leading-relaxed ${
 isLight ? "text-slate-600" : "text-slate-300"
 }`}
 >
 단기 급등 테마를 쫓아가거나 하락 추세 섹터에 한 번에 몰아넣지 않도록,
 정책·수급과 100% 비중 기준 안에서 균형을 점검합니다.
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
 3. 지수 급등·폭락 시 차익실현·분할매수 &amp; 전문가 판별 기준
 </h2>
 <div className="grid gap-4 md:grid-cols-2 min-w-0 w-full">
 <div
 className={`rounded-xl border p-4 space-y-2 ${
 isLight
 ? "border-slate-200 bg-slate-50"
 : "border-slate-800 bg-slate-950/60"
 }`}
 >
 <h3 className="font-semibold text-amber-400">단기 급등·과열 시 → 일부 차익실현·현금 확대</h3>
 <p
 className={`text-sm leading-relaxed ${
 isLight ? "text-slate-600" : "text-slate-300"
 }`}
 >
 단기간에 지수가 가파르게 오르거나 이격도·RSI·ADR 등 과열 신호가 쌓이면
 추격 매수 대신 일부 차익실현과 현금 비중 확대(+5~10%p 수준)를 검토합니다.
 추세가 더 이어질 수 있으므로 한 번에 전량 매도하기보다 단계적으로 나눕니다.
 </p>
 </div>

 <div
 className={`rounded-xl border p-4 space-y-2 ${
 isLight
 ? "border-slate-200 bg-slate-50"
 : "border-slate-800 bg-slate-950/60"
 }`}
 >
 <h3 className="font-semibold text-sky-400">단기 폭락·낙폭과대 시 → 분할매수 접근</h3>
 <p
 className={`text-sm leading-relaxed ${
 isLight ? "text-slate-600" : "text-slate-300"
 }`}
 >
 단기간 급락으로 낙폭과대 구간에 진입할 때는 공포 매도보다 미리 정한 횟수(3~4차)에
 맞춰 조금씩 나누어 들어가는 분할매수를 검토합니다. 바닥 확인 전 한 번에 큰
 금액을 넣지 않고 VIX·추세 안정 신호를 함께 살핍니다.
 </p>
 </div>
 </div>

 <div
 className={`rounded-xl border p-4 ${
 isLight
 ? "border-slate-200 bg-slate-50"
 : "border-slate-800 bg-slate-950/60"
 }`}
 >
 <h3 className="font-semibold text-emerald-400">전문가들이 지수를 읽을 때 함께 보는 기준</h3>
 <ul
 className={`mt-2 space-y-2 text-sm leading-relaxed list-disc pl-5 ${
 isLight ? "text-slate-600" : "text-slate-300"
 }`}
 >
 <li>
 <strong>이평선 조합(20일·60일선 vs 125일·200일·240일선):</strong> 20일·60일선
 이탈이나 데드크로스는 단·중기 숨고르기·조정 경계 신호로 보되, 횡보장에서의
 잦은 속임수(휩소)를 피하기 위해 종가 기준과 장기 추세선 위치를 함께 봅니다.
 </li>
 <li>
 <strong>이격도·RSI·ADR·VIX 공식·기준:</strong> 이격도는 (현재 지수 ÷ 이동평균선)
 × 100으로 과열·이격 부담을 보고, RSI(14일)는 과매수(70↑)·과매도(30↓),
 ADR(상승·하락 종목 비율)은 시장 전반의 참여 강도, VIX는 변동성·공포 수위를
 보여줍니다.
 </li>
 <li>
 <strong>시장 폭(Breadth)과 수급:</strong> 일부 대형주만 지수를 떠받치는지,
 대다수 종목이 함께 움직이는지와 외국인·기관 수급·금리·환율 흐름을 종합해
 단일 지표 착시를 걸러냅니다.
 </li>
 </ul>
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
 4. 화면·조작 기능 활용법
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
 5. 10대 핵심 지표 읽는 법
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
 6. 정책·일정·운용 기본 원칙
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

export function GuideSummaryCard() {
  const rows = [
    {
      area: "현금 비중",
      기준: "공격 10~15% · 중립 20~25% · 방어 30~40%+",
      action: "현재 11%면 추가 매수보다 거시 일정·수급 확인 우선",
    },
    {
      area: "섹터 추세",
      기준: "국내 240일선 · 미국/글로벌 200일선",
      action: "추세 위 주력, 아래 보수 후보 · 테마 추격·몰빵 금지",
    },
    {
      area: "급등·급락",
      기준: "과열 시 현금 +5~10%p · 급락 시 3~4차 분할",
      action: "전량 매도/매수 대신 단계별 분할 대응",
    },
    {
      area: "보조 지표",
      기준: "RSI(70↑/30↓) · VIX(20pt 경계, 25pt 방어)",
      action: "이격도·ADR·수급·금리·환율과 함께 복합 판독",
    },
    {
      area: "화면·저장",
      기준: "차트 모달 · 섹터 핀 · localStorage 자동저장",
      action: "100% 비중 기준 비교, 필요 시 기본값 초기화",
    },
    {
      area: "일정·원칙",
      기준: "CPI·FOMC·만기일 · 분할 매매",
      action: "변동성 구간 전 현금 여력 점검",
    },
  ];

  return (
    <section className="mb-6 rounded-2xl border border-sky-500/20 bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950/30 p-5 shadow-lg">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center rounded-full border border-sky-400/30 bg-sky-500/10 px-2.5 py-0.5 text-xs font-semibold text-sky-300">
            QUICK CHEAT SHEET
          </span>
          <h2 className="mt-1.5 text-lg font-bold text-white">
            한눈에 보는 시장·비중 요약
          </h2>
        </div>
        <p className="text-xs text-slate-400">
          참고용 기준 · 단일 지표 단독 판단 금지
        </p>
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
          <div className="text-sm font-semibold text-emerald-400">현금은 온도계</div>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            시장이 흔들릴수록 버퍼를 늘리고, 안정 시 주도 섹터를 유지합니다.
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
          <div className="text-sm font-semibold text-sky-400">추세와 분할이 기본</div>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            장기 이평선 위에서 선별하고, 급등·급락 모두 분할 대응합니다.
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
          <div className="text-sm font-semibold text-amber-400">복합 신호 확인</div>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            RSI·VIX·이격도·수급을 함께 교차 검증합니다.
          </p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-800">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-slate-800/80 text-slate-300">
            <tr>
              <th className="px-3.5 py-2.5 font-medium">구분</th>
              <th className="px-3.5 py-2.5 font-medium">핵심 기준·숫자</th>
              <th className="px-3.5 py-2.5 font-medium">한 줄 행동 가이드</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 text-slate-200">
            {rows.map((r) => (
              <tr key={r.area} className="hover:bg-slate-800/30">
                <td className="whitespace-nowrap px-3.5 py-2.5 font-semibold text-white">
                  {r.area}
                </td>
                <td className="px-3.5 py-2.5 text-sky-300">{r.기준}</td>
                <td className="px-3.5 py-2.5 text-slate-300">{r.action}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
