import React from "react";

export default function PolicyView({ theme, onGoDashboard }) {
  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${theme.subCardBg}`}>
        <div>
          <h1 className={`text-xl font-extrabold ${theme.strongText}`}>
            사이트 소개 & 이용·개인정보·면책 정책
          </h1>
          <p className={`text-xs sm:text-sm mt-1 ${theme.mutedText}`}>
            애드센스 정책 준수 및 투명한 정보 제공을 위한 운영 기준 안내입니다.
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

      <section className={`rounded-2xl border p-5 space-y-4 text-xs sm:text-sm ${theme.subCardBg}`}>
        <div>
          <h2 className={`text-base font-extrabold ${theme.strongText}`}>투자 유의사항(면책)</h2>
          <p className={`mt-1 leading-relaxed ${theme.mutedText}`}>
            본 대시보드와 가이드에서 제공하는 지표, 시나리오 및 섹터 요약은 학습 및 자산배분 참고용 정보이며,
            특정 금융투자상품의 매수·매도를 권유하지 않습니다. 최종 투자 판단과 책임은 투자자 본인에게 있습니다.
          </p>
        </div>
        <div>
          <h2 className={`text-base font-extrabold ${theme.strongText}`}>데이터 출처 및 갱신</h2>
          <p className={`mt-1 leading-relaxed ${theme.mutedText}`}>
            시장 지표·거시경제 데이터·공시 및 뉴스 요약은 공개 시장 데이터와 외부 자료를 기반으로 구성되며,
            네트워크 환경이나 데이터 제공 주기에 따라 실시간 시세와 차이가 발생할 수 있습니다.
          </p>
        </div>
        <div>
          <h2 className={`text-base font-extrabold ${theme.strongText}`}>개인정보 및 쿠키 안내</h2>
          <p className={`mt-1 leading-relaxed ${theme.mutedText}`}>
            별도 회원가입 없이 이용 가능하며, 화면 테마·설정값 등은 브라우저 로컬 저장소 등을 활용할 수 있습니다.
            향후 광고 서비스(Google AdSense 등) 게재 시 관련 쿠키 및 광고 설정 정책이 적용됩니다.
          </p>
        </div>
      </section>
    </main>
  );
}
