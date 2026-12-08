import React, { useState } from "react";

export default function GuideView({ theme, onGoDashboard }) {
  const [tab, setTab] = useState("macro");

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${theme.subCardBg}`}>
        <div>
          <h1 className={`text-xl font-extrabold ${theme.strongText}`}>
            자산배분 지표 해설 & 핵심 섹터 가이드
          </h1>
          <p className={`text-xs sm:text-sm mt-1 ${theme.mutedText}`}>
            매크로 변수·국내 정책·섹터 모멘텀 및 이동평균선 기준을 정리한 참고용 가이드입니다.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoDashboard}
          className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-500 transition"
        >
          대시보드로 돌아가기
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: "macro", label: "매크로 & 정책" },
          { id: "sectors", label: "주요 섹터 & 테마" },
          { id: "ma", label: "거래일수 & 이동평균선" },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
              tab === item.id
                ? "bg-indigo-600 text-white border-indigo-600"
                : `${theme.subCardBg} ${theme.strongText}`
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "macro" && (
        <section className={`rounded-2xl border p-5 space-y-4 ${theme.subCardBg}`}>
          <h2 className={`text-base font-extrabold ${theme.strongText}`}>1. 핵심 매크로 변수 & 국내 정책</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
            <div className="rounded-xl border p-4 space-y-2">
              <div className={`font-bold ${theme.strongText}`}>매크로 체크포인트</div>
              <p className={theme.mutedText}>
                한·미 기준금리 격차, 원/달러 환율 수준, 물가·국채금리·국제유가 및 VIX(내재변동성) 흐름을 함께 점검해 위험자산 비중과 현금·방어자산 비중을 조절합니다.
              </p>
            </div>
            <div className="rounded-xl border p-4 space-y-2">
              <div className={`font-bold ${theme.strongText}`}>국내 정책 모멘텀</div>
              <p className={theme.mutedText}>
                기업 밸류업 프로그램(주주환원·자사주 소각·배당), 금투세 폐지 논의·확정 흐름, 반도체·AI·전력 인프라 지원 정책이 수급과 밸류에이션에 미치는 영향을 확인합니다.
              </p>
            </div>
          </div>
        </section>
      )}

      {tab === "sectors" && (
        <section className={`rounded-2xl border p-5 space-y-4 ${theme.subCardBg}`}>
          <h2 className={`text-base font-extrabold ${theme.strongText}`}>2. 핵심 섹터 & 테마 관점</h2>
          <ul className={`list-disc pl-5 space-y-2 text-xs sm:text-sm ${theme.mutedText}`}>
            <li><strong className={theme.strongText}>반도체 & AI 전력 인프라:</strong> AI 서버·데이터센터 수요에 따른 HBM/고부가 메모리와 송배전·전력기기 수혜 흐름.</li>
            <li><strong className={theme.strongText}>밸류업 대표 업종:</strong> 금융·지주·자동차 등 주주환원 및 ROE 개선 가시성이 높은 종목군.</li>
            <li><strong className={theme.strongText}>2차전지 & 전고체 배터리:</strong> ESS 다변화와 함께 2027년 상용화 로드맵(황화물계·무음극·황화리튬·WIP/스태킹 등 소부장) 체크.</li>
            <li><strong className={theme.strongText}>폴더블 & 휴머노이드 로봇:</strong> 폴더블 힌지/디지타이저(KH바텍·인터플렉스)와 액추에이터·감속기·완성형 로봇·전고체 에너지원 연계.</li>
          </ul>
        </section>
      )}

      {tab === "ma" && (
        <section className={`rounded-2xl border p-5 space-y-4 ${theme.subCardBg}`}>
          <h2 className={`text-base font-extrabold ${theme.strongText}`}>3. 국내 연간 거래일수 & 200일선 / 240일선</h2>
          <p className={`text-xs sm:text-sm leading-relaxed ${theme.mutedText}`}>
            국내 증시(KOSPI·KOSDAQ)의 1년 평균 거래일수는 약 <strong className={theme.strongText}>245~248일</strong> 수준입니다.
            미국 및 글로벌 지수·기관 수급 기준으로는 <strong className={theme.strongText}>200일선</strong>이 널리 쓰이며,
            국내 개별 종목의 1년 매물대 소화 및 장기 추세 전환 확인에는 <strong className={theme.strongText}>240일선</strong>을 병행 활용하는 것이 유용합니다.
          </p>
        </section>
      )}
    </main>
  );
}
