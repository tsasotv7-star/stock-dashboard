import React, { useState } from "react";

const GUIDE_ARTICLES = [
  {
    id: "disparity-240-200",
    category: "추세·이격도 분석",
    readTime: "4분 읽기",
    title: "코스피 240일선 이격도 vs S&P 500 200일선 이격도 보는 법",
    summary:
      "국내 증시의 1년 평균 거래일수(약 240~250일)와 글로벌 기관의 대세 기준선(200일선)의 차이를 이해하고 과열·침체 구간에서 현금 비중을 조절하는 기준을 정리합니다.",
    sections: [
      {
        heading: "1. 왜 국내는 240일선, 미국은 200일선을 주로 볼까?",
        body: "한국 증시(KOSPI·KOSDAQ)의 1년 실제 거래일수는 주말과 공휴일을 제외하면 약 245~248일 수준입니다. 따라서 240일 이동평균선은 '지난 1년간 주식을 보유한 시장 참여자들의 평균 매수 단가'를 의미하며, 장기 매물대 소화와 대세 전환을 판단하는 핵심 기준선 역할을 합니다. 반면 월가와 글로벌 기관 투자자들은 약 10개월 추세를 반영하는 200일선을 대세 상승장과 하락장을 가르는 표준 경계선으로 활용합니다.",
      },
      {
        heading: "2. 이격도 수치에 따른 자산배분 대응 원칙",
        body: "이격도는 현재 지수를 이동평균선으로 나눈 백분율(%)입니다. 이격도가 100% 아래로 내려가 90~95% 구간에 진입하면 장기 평균 대비 과매도 영역으로 해석해 대기 현금을 분할 투입할 기회를 탐색합니다. 반대로 115~120% 이상으로 단기 급등해 이격이 과도하게 벌어지면 추격 매수를 자제하고 현금 비중을 점진적으로 늘려 변동성 조정에 대비하는 것이 유리합니다.",
      },
    ],
  },
  {
    id: "vix-volatility-guide",
    category: "변동성·리스크 관리",
    readTime: "4분 읽기",
    title: "VIX 공포지수 급등 메커니즘과 계좌 방어 전략",
    summary:
      "S&P 500 옵션 시장의 내재 변동성을 나타내는 VIX 지수가 급등하는 구조적 원인과, 변동성 확대 국면에서 현금 비중이 계좌를 지키는 원리를 설명합니다.",
    sections: [
      {
        heading: "1. VIX 지수는 단순 주가 하락이 아니라 '보험료' 가격이다",
        body: "VIX(CBOE Volatility Index)는 향후 30일간 시장이 예상하는 변동성을 수치화한 지표입니다. 지정학적 리스크, 유가 급등, 금리 불확실성 등이 부각되면 대형 기관들은 보유 주식의 손실을 방어하기 위해 풋옵션(하락 방어용 보험)을 대거 매수합니다. 풋옵션 수요가 몰려 옵션 가격이 비싸지면 내재 변동성이 치솟으면서 VIX 지수가 급등하게 됩니다.",
      },
      {
        heading: "2. VIX 구간별 권장 현금 운용 기준",
        body: "통상 VIX 15~20 구간은 평온한 추세 장세로 분류되지만, 25를 넘어 30 이상으로 치솟으면 변동성 제어(Vol Control) 펀드의 기계적 매도가 동반되며 장중 출렁임이 커집니다. 이때는 미리 확보한 현금 비중을 통해 강제 손절을 피하고, 변동성이 진정되는 구간에서 주도 섹터를 저가 매수하는 전략이 유효합니다.",
      },
    ],
  },
  {
    id: "macro-rate-fx-oil",
    category: "거시경제(매크로)",
    readTime: "5분 읽기",
    title: "금리·환율·국제유가가 주식 시장 수급에 미치는 영향",
    summary:
      "한·미 기준금리차, 미 국채 10년물 금리, 원/달러 환율, 국제유가의 연결 고리를 통해 외국인 수급과 수출주·성장주 유불리를 점검합니다.",
    sections: [
      {
        heading: "1. 미 국채 10년물 금리와 성장주 밸류에이션",
        body: "미 국채 10년물 금리는 글로벌 자산 가격의 할인율 기준입니다. 물가 우려나 재정 부담으로 10년물 금리가 빠르게 상승하면 미래 이익의 현재 가치가 낮아지면서 고밸류 성장주와 기술주에 차익 실현 압력이 커집니다. 반대로 금리가 하향 안정화되면 성장 섹터와 바이오·소부장 종목의 투자 심리가 개선됩니다.",
      },
      {
        heading: "2. 고환율과 유가 반등의 양면성",
        body: "원/달러 환율이 높은 수준을 유지하면 자동차·조선·반도체 등 수출 비중이 높은 대형주에는 환차익과 실적 방어 효과가 생기지만, 외국인 투자자 입장에서는 환차손 우려로 지수 전체 패시브 순매수가 제한될 수 있습니다. 여기에 국제유가까지 급등하면 인플레이션 재발 경계감이 커지므로 현금 비중을 보수적으로 관리해야 합니다.",
      },
    ],
  },
  {
    id: "event-buffer-strategy",
    category: "이벤트·일정 대응",
    readTime: "3분 읽기",
    title: "FOMC·CPI·선물옵션 만기일 전후 비상 현금 운용법",
    summary:
      "거시경제 대형 발표와 파생상품 만기일 직전에 왜 일정 비율의 추가 현금을 확보해 두어야 하는지 실전 리스크 관리 관점에서 정리합니다.",
    sections: [
      {
        heading: "1. 방향성 베팅보다 변동성 관리가 우선인 날",
        body: "미국 소비자물가지수(CPI) 발표나 연준(Fed)의 FOMC 금리 결정 직후에는 알고리즘 매매와 기관 포지션 재조정으로 인해 1~2시간 사이에도 지수와 환율이 급변할 수 있습니다. 발표 결과를 미리 맞히기보다 이벤트 직전에는 평소보다 2~5%p 수준의 여유 현금을 추가로 확보해 두는 것이 심리적·계좌적 안정성을 높입니다.",
      },
      {
        heading: "2. 발표 이후 분할 집행 체크리스트",
        body: "이벤트가 지나가고 국채 금리와 VIX 지수가 안정세를 되찾으면 가산해 두었던 비상 현금을 해제하고, 실적 가시성과 정책 모멘텀이 살아 있는 상위 섹터 중심으로 2~3회에 나누어 분할 진입합니다.",
      },
    ],
  },
  {
    id: "sector-valuechain-guide",
    category: "섹터·산업 분석",
    readTime: "5분 읽기",
    title: "차세대 성장 섹터(전고체·휴머노이드·폴더블) 핵심 체크포인트",
    summary:
      "단순 테마 장세를 넘어 실제 양산 로드맵과 공급망 핵심 부품을 보유한 섹터의 산업 구조와 점검 포인트를 정리합니다.",
    sections: [
      {
        heading: "1. 전고체 배터리와 소부장 밸류체인",
        body: "전고체 배터리는 액체 전해질을 불연성 고체 전해질로 대체해 안전성과 에너지 밀도를 높이는 차세대 기술입니다. 2027년 전후 양산 로드맵이 구체화되면서 파일럿·초기 양산 라인에 들어가는 초고압 정수압(WIP)·스태킹·전극 공정 장비와 황화리튬 등 핵심 고체전해질 소재 기업들이 중장기 체크포인트로 주목받습니다.",
      },
      {
        heading: "2. 휴머노이드 로봇 및 차세대 폼팩터 부품",
        body: "휴머노이드 로봇(Physical AI)은 원가의 상당 부분을 차지하는 통합 액추에이터·초정밀 감속기 등 구동부 부품과 고출력 에너지원(차세대 배터리), 그리고 대기업과 연계된 로봇 플랫폼 기업이 핵심 축을 이룹니다. 폴더블폰 등 폼팩터 혁신 분야 역시 전 모델에 공통 적용되는 외장 힌지 등 대체 불가능한 핵심 부품의 탑재율과 단가(ASP) 상승 여부가 실적의 관건입니다.",
      },
    ],
  },
  {
    id: "policy-valueup-guide",
    category: "정책·수급 환경",
    readTime: "4분 읽기",
    title: "밸류업·세제 개편·첨단산업 지원 정책과 섹터 순환매",
    summary:
      "국내 증시의 주주환원 기조와 국가전략기술 세액공제, 전력 인프라 확충 정책이 어떤 업종의 중장기 수급을 뒷받침하는지 살펴봅니다.",
    sections: [
      {
        heading: "1. 주주환원 정책과 저PBR 업종 재평가",
        body: "기업가치 제고 계획 공시, 자사주 매입·소각 확대, 배당 성향 개선은 금융·지주·자동차 등 전통 저평가 업종에 꾸준한 기관·외국인 수급을 유입시키는 동력입니다. 자본배분 정책과 ROE 개선 목표가 명확한 기업일수록 하락장에서 하방 경직성이 강하게 나타납니다.",
      },
      {
        heading: "2. AI 반도체와 전력 인프라의 동반 성장",
        body: "국가전략기술 세액공제 및 반도체 클러스터 지원과 더불어 AI 데이터센터 확장에 따른 송배전망·전력기기·에너지 저장장치(ESS) 투자 확대는 구조적인 수주 잔고 증가로 이어집니다. 정책 수혜와 분기 실적 성장이 동시에 확인되는 섹터에 코어 비중을 배분하는 전략이 유효합니다.",
      },
    ],
  },
];

export function GuideView({ theme, onGoDashboard }) {
  const [selectedId, setSelectedId] = useState(GUIDE_ARTICLES[0].id);
  const currentArticle =
    GUIDE_ARTICLES.find((a) => a.id === selectedId) || GUIDE_ARTICLES[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className={`rounded-2xl border p-5 sm:p-6 ${theme.cardBg}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
          <div>
            <span className="inline-block text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 mb-2">
              시장 지표 · 자산배분 아카데미
            </span>
            <h2 className="text-xl sm:text-2xl font-bold">
              지표 해설 및 자산배분 실전 가이드
            </h2>
          </div>
          <button
            type="button"
            onClick={onGoDashboard}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition"
          >
            대시보드로 돌아가기 →
          </button>
        </div>
        <p className={`text-sm leading-relaxed ${theme.subText}`}>
          대시보드에 반영되는 이격도·변동성(VIX)·금리·환율·이벤트 버퍼의 계산 원리와 섹터별 핵심 체크포인트를 정리한 해설 자료입니다.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <aside className="lg:col-span-4 space-y-2.5">
          {GUIDE_ARTICLES.map((article) => {
            const isSelected = article.id === currentArticle.id;
            return (
              <button
                key={article.id}
                type="button"
                onClick={() => setSelectedId(article.id)}
                className={`w-full text-left rounded-xl border p-4 transition ${
                  isSelected
                    ? "border-emerald-500 bg-emerald-500/10"
                    : `${theme.cardBg} hover:border-slate-500`
                }`}
              >
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-semibold text-emerald-400">
                    {article.category}
                  </span>
                  <span className={theme.mutedText}>{article.readTime}</span>
                </div>
                <div className="font-bold text-sm leading-snug">
                  {article.title}
                </div>
              </button>
            );
          })}
        </aside>

        <article className={`lg:col-span-8 rounded-2xl border p-6 sm:p-8 space-y-6 ${theme.cardBg}`}>
          <div className="border-b border-slate-700/60 pb-4">
            <div className="flex items-center gap-2 text-xs text-emerald-400 font-semibold mb-2">
              <span>{currentArticle.category}</span>
              <span>•</span>
              <span>{currentArticle.readTime}</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-bold leading-snug mb-3">
              {currentArticle.title}
            </h3>
            <p className={`text-sm leading-relaxed ${theme.subText}`}>
              {currentArticle.summary}
            </p>
          </div>

          <div className="space-y-6">
            {currentArticle.sections.map((sec, idx) => (
              <section key={idx} className="space-y-2">
                <h4 className="text-base sm:text-lg font-bold text-emerald-400">
                  {sec.heading}
                </h4>
                <p className={`text-sm sm:text-[15px] leading-7 ${theme.subText}`}>
                  {sec.body}
                </p>
              </section>
            ))}
          </div>

          <div className={`rounded-xl border p-4 text-xs space-y-1.5 ${theme.subCardBg}`}>
            <div className="font-semibold">참고 및 활용 안내</div>
            <p className={theme.mutedText}>
              본 가이드의 수치는 시장 이해를 돕기 위한 일반적 기준 예시이며, 실제 시장 환경과 개인의 투자 성향·보유 기간에 따라 유연하게 적용하시기 바랍니다.
            </p>
          </div>
        </article>
      </div>
    </div>
  );
}

export function PolicyView({ theme, onGoDashboard }) {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className={`rounded-2xl border p-6 flex flex-wrap items-center justify-between gap-3 ${theme.cardBg}`}>
        <div>
          <h2 className="text-xl sm:text-2xl font-bold">
            사이트 소개 및 운영·개인정보 보호 정책
          </h2>
          <p className={`text-sm mt-1 ${theme.subText}`}>
            서비스 이용 안내, 데이터 처리 방식, 광고 및 제휴 고지, 투자 면책 사항을 안내합니다.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoDashboard}
          className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition"
        >
          대시보드로 돌아가기 →
        </button>
      </div>

      <section className={`rounded-2xl border p-6 space-y-3 ${theme.cardBg}`}>
        <h3 className="text-lg font-bold text-emerald-400">1. 서비스 소개 (About)</h3>
        <p className={`text-sm leading-7 ${theme.subText}`}>
          본 웹사이트는 거시경제 지표(금리·환율·유가·변동성), 주가 이동평균 이격도, 국내외 주요 정책 및 섹터 흐름을 종합해 개인 투자자가 스스로 적정 현금 비중과 포트폴리오 배분을 점검할 수 있도록 돕는 <strong>비영리·참고용 자산배분 시뮬레이션 도구 및 정보 제공 사이트</strong>입니다.
        </p>
      </section>

      <section className={`rounded-2xl border p-6 space-y-3 ${theme.cardBg}`}>
        <h3 className="text-lg font-bold text-emerald-400">2. 투자 유의사항 및 면책 조항 (Disclaimer)</h3>
        <ul className={`list-disc pl-5 text-sm leading-7 space-y-1.5 ${theme.subText}`}>
          <li>본 사이트에서 제공하는 모든 지표, 계산 결과, 시나리오 및 해설 콘텐츠는 투자 판단을 돕기 위한 일반적 참고 자료일 뿐이며, 특정 금융투자상품의 매수·매도 권유나 투자 자문을 목적으로 하지 않습니다.</li>
          <li>정기 배치로 갱신되는 공개 시장 데이터는 데이터 제공처의 사정에 따라 지연되거나 오차가 발생할 수 있으므로, 실제 매매 전에는 반드시 증권사 HTS/MTS 및 공식 공시를 통해 재확인하시기 바랍니다.</li>
          <li>최종 투자 결정과 그에 따른 손익의 책임은 전적으로 이용자 본인에게 있습니다.</li>
        </ul>
      </section>

      <section className={`rounded-2xl border p-6 space-y-3 ${theme.cardBg}`}>
        <h3 className="text-lg font-bold text-emerald-400">3. 개인정보처리방침 (Privacy Policy)</h3>
        <ul className={`list-disc pl-5 text-sm leading-7 space-y-1.5 ${theme.subText}`}>
          <li><strong>회원가입 및 서버 저장 없음:</strong> 본 사이트는 별도의 회원가입 절차를 운영하지 않으며, 이용자가 입력한 개인 현금 비중·섹터 비중·화면 테마 설정은 이용자 본인의 웹 브라우저 저장소(<code>localStorage</code>)에만 저장되고 외부 서버로 전송되지 않습니다.</li>
          <li><strong>쿠키 및 제3자 광고 서비스 안내:</strong> 본 사이트는 방문 통계 분석 및 운영 비용 충당을 위한 광고 게재(Google AdSense 등)를 위해 쿠키(Cookie)를 사용할 수 있습니다. Google 등 제3자 광고 사업자는 이용자의 이전 웹사이트 방문 기록을 바탕으로 맞춤형 광고를 제공할 수 있으며, 이용자는 Google 광고 설정 또는 브라우저 쿠키 설정을 통해 맞춤형 광고를 거부할 수 있습니다.</li>
          <li><strong>제휴 마케팅 고지:</strong> 사이트 내 일부 콘텐츠 또는 추천 영역에는 제휴 링크(쿠팡 파트너스 등)가 포함될 수 있으며, 이를 통해 일정액의 수수료를 제공받을 수 있습니다.</li>
        </ul>
      </section>

      <section className={`rounded-2xl border p-6 space-y-2 ${theme.cardBg}`}>
        <h3 className="text-lg font-bold text-emerald-400">4. 운영 및 문의 안내 (Contact)</h3>
        <p className={`text-sm leading-7 ${theme.subText}`}>
          지표 표기 오류 제보, 콘텐츠 제안, 광고 및 기타 사이트 운영 관련 문의는 도메인 연결 후 안내되는 공식 운영 이메일을 통해 접수하실 수 있습니다.
        </p>
      </section>
    </div>
  );
}
