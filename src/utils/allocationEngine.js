import { POLICY_DEFINITIONS, SECTOR_UNIVERSE } from '../data/marketConfig';

export function calculateAllocation(metrics, activePolicies, calendarEvents) {
  const {
    kospiNight,
    nasdaqFutures,
    kospiDisparity,
    sp500Disparity,
    wtiOil,
    us10y,
    usdkrwChange,
    vix,
    creditRatio,
    adrRatio,
  } = metrics;

  let cashPct = 20;
  let sentimentScore = 55;
  const reasons = [];

  const avgFutures = (kospiNight + nasdaqFutures) / 2;
  if (avgFutures <= -1.2) {
    cashPct += 8;
    sentimentScore -= 16;
    reasons.push('야간선물 급락 방어');
  } else if (avgFutures >= 1.0) {
    cashPct -= 4;
    sentimentScore += 12;
    reasons.push('야간선물 강세 모멘텀');
  } else if (avgFutures >= 0.3) {
    sentimentScore += 5;
  }

  const avgDisparity = (kospiDisparity + sp500Disparity) / 2;
  if (avgDisparity >= 116) {
    cashPct += 12;
    sentimentScore -= 8;
    reasons.push('지수 이격도 과열 차익실현');
  } else if (avgDisparity >= 111) {
    cashPct += 5;
    reasons.push('지수 이격도 단기 과열 부담');
  } else if (avgDisparity <= 95) {
    cashPct -= 6;
    sentimentScore -= 6;
    reasons.push('낙폭 과대 저점 분할매수 구간');
  }

  if (wtiOil >= 84) {
    cashPct += 6;
    sentimentScore -= 10;
    reasons.push('고유가 인플레이션 경계');
  } else if (wtiOil <= 60) {
    cashPct += 4;
    sentimentScore -= 8;
    reasons.push('저유가 경기둔화 신호');
  } else {
    sentimentScore += 4;
  }

  if (us10y >= 4.5) {
    cashPct += 6;
    sentimentScore -= 10;
    reasons.push('고금리 밸류에이션 부담');
  } else if (us10y <= 3.85) {
    cashPct -= 3;
    sentimentScore += 8;
  }

  if (usdkrwChange >= 0.8) {
    cashPct += 5;
    sentimentScore -= 8;
    reasons.push('원/달러 환율 급등 외인 이탈 경계');
  } else if (usdkrwChange <= -0.4) {
    cashPct -= 2;
    sentimentScore += 5;
  }

  if (vix >= 25) {
    cashPct += 10;
    sentimentScore -= 18;
    reasons.push('VIX 공포지수 급등 방어');
  } else if (vix <= 15) {
    cashPct -= 3;
    sentimentScore += 8;
  }

  if (creditRatio >= 38.5) {
    cashPct += 6;
    sentimentScore -= 6;
    reasons.push('신용잔고 과열 반대매매 경계');
  }
  if (adrRatio >= 125) {
    cashPct += 4;
    reasons.push('ADR 전종목 단기 과열');
  } else if (adrRatio <= 75) {
    cashPct -= 5;
    reasons.push('ADR 과매도 반등 임박');
  }

  let activePolicyCount = 0;
  POLICY_DEFINITIONS.forEach((p) => {
    if (activePolicies[p.id]) {
      activePolicyCount += 1;
      cashPct += p.cashDelta;
      sentimentScore += p.cashDelta < 0 ? 3 : -2;
    }
  });

  let eventBuffer = 0;
  if (calendarEvents.cpi) eventBuffer += 3;
  if (calendarEvents.fomc) eventBuffer += 3;
  if (calendarEvents.expiry) eventBuffer += 2;
  if (eventBuffer > 0) {
    cashPct += eventBuffer;
    reasons.push(`주요 이벤트 임박(+${eventBuffer}%p 현금버퍼)`);
  }

  const recommendedCash = Math.max(5, Math.min(70, Math.round(cashPct / 5) * 5));
  const recommendedEquity = 100 - recommendedCash;
  const clampedScore = Math.max(5, Math.min(98, Math.round(sentimentScore)));

  if (reasons.length === 0) {
    reasons.push('거시·수급 지표 전반 안정적 균형');
  }

  return {
    recommendedCash,
    recommendedEquity,
    sentimentScore: clampedScore,
    reasons: reasons.slice(0, 3),
    activePolicyCount,
    eventBuffer,
  };
}

export function buildAdvisorGuidance(allocationResult) {
  const { sentimentScore, recommendedCash, reasons, activePolicyCount } = allocationResult;

  if (sentimentScore < 38 || recommendedCash >= 40) {
    return {
      tone: 'danger',
      headline: '변동성 경계 · 현금 비중 확대 및 리스크 관리 우선 구간',
      subline: `활성 정책 ${activePolicyCount}건 반영 · 권장 현금 ${recommendedCash}%`,
      holderMsg:
        '지수 방어력이 약화된 구간입니다. 레버리지와 고베타 테마 비중을 줄여 현금 확보 목표치까지 단계적으로 리밸런싱하세요.',
      waiterMsg:
        '성급한 추격 매수나 물타기를 자제하세요. 야간선물 안정과 VIX 진정이 확인될 때까지 확보한 현금을 지키며 분할 매수 타이밍을 기다려야 합니다.',
      reasons,
    };
  }

  if (sentimentScore >= 66 && recommendedCash <= 25) {
    return {
      tone: 'positive',
      headline: '긍정적 모멘텀 · 주식 비중 확대 유리',
      subline: `활성 정책 ${activePolicyCount}건 반영 · 권장 현금 ${recommendedCash}%`,
      holderMsg:
        '매크로·야간선물·정책 환경이 우호적입니다. 섣부른 조기 익절로 주도주에서 내리기보다 추세를 끝까지 향유하며 수익을 극대화하세요.',
      waiterMsg:
        '변동성이 낮고 정책·유동성 뒷받침이 견고합니다. 현금을 너무 과도하게 쥐고 관망하기보다 주도 섹터 TOP 6 중심으로 단계적 비중 확대를 권장합니다.',
      reasons,
    };
  }

  return {
    tone: 'neutral',
    headline: '중립 · 종목별 차별화 및 주도 섹터 압축 대응 구간',
    subline: `활성 정책 ${activePolicyCount}건 반영 · 권장 현금 ${recommendedCash}%`,
    holderMsg:
      '지수 전체의 급등보다 정책 수혜와 실적이 확실한 주도 섹터로 수급이 쏠리는 장세입니다. 소외 섹터 비중을 줄이고 TOP 6 주도 섹터로 압축하세요.',
    waiterMsg:
      '방향성 탐색 구간이므로 한 번에 전액 투입하기보다 권장 현금 비율을 유지한 채, 눌림목을 주는 주도 섹터 위주로 분할 진입하세요.',
    reasons,
  };
}

export function buildIndicatorCards(metrics) {
  const {
    kospiNight,
    nasdaqFutures,
    kospiDisparity,
    sp500Disparity,
    wtiOil,
    us10y,
    usdkrwChange,
    vix,
    creditRatio,
    adrRatio,
  } = metrics;

  return [
    {
      key: 'kospiNight',
      title: '코스피200 야간선물',
      subtitle: 'KRX 야간파생 시초가 선행지표',
      valueText: `${kospiNight >= 0 ? '+' : ''}${kospiNight.toFixed(2)}%`,
      status: kospiNight <= -1.0 ? 'danger' : kospiNight >= 0.5 ? 'positive' : 'neutral',
      statusLabel: kospiNight <= -1.0 ? '위험/경계' : kospiNight >= 0.5 ? '긍정/강세' : '중립',
      note: '시초가 갭상승·하락 방향성',
      unit: '%',
      color: '#06b6d4',
      dangerLine: -1.0,
      dangerLabel: '경계선 (-1.0%)',
      safeLine: 0.8,
      safeLabel: '강세선 (+0.8%)',
      guide: '야간선물이 -1.0% 이하로 하락 마감 시 시초가 충격을 대비해 현금 비중을 상향 조정합니다.',
    },
    {
      key: 'nasdaqFutures',
      title: '나스닥100 선물',
      subtitle: '글로벌 기술주·성장주 위험선호도',
      valueText: `${nasdaqFutures >= 0 ? '+' : ''}${nasdaqFutures.toFixed(2)}%`,
      status: nasdaqFutures <= -1.2 ? 'danger' : nasdaqFutures >= 0.6 ? 'positive' : 'neutral',
      statusLabel: nasdaqFutures <= -1.2 ? '위험/경계' : nasdaqFutures >= 0.6 ? '긍정/강세' : '중립',
      note: '반도체·로봇 섹터 직접 연동',
      unit: '%',
      color: '#3b82f6',
      dangerLine: -1.2,
      dangerLabel: '하락경계 (-1.2%)',
      safeLine: 0.8,
      safeLabel: '상승강세 (+0.8%)',
      guide: '나스닥 선물 모멘텀은 국내 반도체/AI 및 로봇 섹터 비중 확대의 핵심 선행 변수입니다.',
    },
    {
      key: 'kospiDisparity',
      title: '코스피 240일 이격도',
      subtitle: '국내 1년 평균 거래일선 대비 위치',
      valueText: `${kospiDisparity.toFixed(1)}%`,
      status: kospiDisparity >= 115 ? 'danger' : kospiDisparity <= 96 ? 'positive' : 'neutral',
      statusLabel: kospiDisparity >= 115 ? '과열/경계' : kospiDisparity <= 96 ? '저점매력' : '적정추세',
      note: '기준 100% (115%↑ 분할익절)',
      unit: '%',
      color: '#8b5cf6',
      dangerLine: 115,
      dangerLabel: '과열경계 (115%)',
      safeLine: 96,
      safeLabel: '과매도 (96%)',
      guide: '국내 증시 1년 거래일(240일) 이동평균선 대비 +15% 이상 괴리 시 기계적 현금 확보를 권고합니다.',
    },
    {
      key: 'sp500Disparity',
      title: 'S&P500 200일 이격도',
      subtitle: '글로벌 기관 대세 추세선 대비 위치',
      valueText: `${sp500Disparity.toFixed(1)}%`,
      status: sp500Disparity >= 114 ? 'danger' : sp500Disparity <= 96 ? 'positive' : 'neutral',
      statusLabel: sp500Disparity >= 114 ? '과열/경계' : sp500Disparity <= 96 ? '저점매력' : '적정추세',
      note: '월가 기관 패시브 수급 기준선',
      unit: '%',
      color: '#6366f1',
      dangerLine: 114,
      dangerLabel: '과열경계 (114%)',
      safeLine: 96,
      safeLabel: '과매도 (96%)',
      guide: '월가 기관이 활용하는 200일선 이격도가 114%를 넘어가면 글로벌 차익실현 압력을 반영합니다.',
    },
    {
      key: 'wtiOil',
      title: '국제유가 (WTI)',
      subtitle: '인플레이션 및 에너지 비용 압력',
      valueText: `$${wtiOil.toFixed(1)}`,
      status: wtiOil >= 84 || wtiOil <= 58 ? 'danger' : wtiOil <= 78 ? 'positive' : 'neutral',
      statusLabel: wtiOil >= 84 ? '인플레경계' : wtiOil <= 58 ? '침체우려' : '골디락스',
      note: '적정 안정 밴드 $62 ~ $78',
      unit: '$',
      color: '#f59e0b',
      dangerLine: 84,
      dangerLabel: '인플레 경계 ($84)',
      safeLine: 72,
      safeLabel: '안정구간 ($72)',
      guide: '$84 이상 급등 시 인플레 경계로 현금 및 방산/조선 비중을 높이고, $65~$78 구간은 증시에 우호적입니다.',
    },
    {
      key: 'us10y',
      title: '미 국채 10년물 금리',
      subtitle: '글로벌 자산 밸류에이션 할인율',
      valueText: `${us10y.toFixed(2)}%`,
      status: us10y >= 4.5 ? 'danger' : us10y <= 3.9 ? 'positive' : 'neutral',
      statusLabel: us10y >= 4.5 ? '고금리부담' : us10y <= 3.9 ? '금리안정' : '중립',
      note: '4.5%↑ 성장주 할인 압력',
      unit: '%',
      color: '#ec4899',
      dangerLine: 4.5,
      dangerLabel: '경계금리 (4.5%)',
      safeLine: 3.85,
      safeLabel: '완화금리 (3.85%)',
      guide: '10년물 금리 4.5% 돌파 시 바이오·로봇 등 성장주 비중을 줄이고 현금 및 금융주 비중을 확대합니다.',
    },
    {
      key: 'usdkrwChange',
      title: '원/달러 환율 일간변동',
      subtitle: '외국인 현·선물 수급 방향성',
      valueText: `${usdkrwChange >= 0 ? '+' : ''}${usdkrwChange.toFixed(2)}%`,
      status: usdkrwChange >= 0.8 ? 'danger' : usdkrwChange <= -0.3 ? 'positive' : 'neutral',
      statusLabel: usdkrwChange >= 0.8 ? '환율급등' : usdkrwChange <= -0.3 ? '원화강세' : '보합안정',
      note: '급등 시 외인 이탈 방어 가동',
      unit: '%',
      color: '#14b8a6',
      dangerLine: 0.8,
      dangerLabel: '이탈경계 (+0.8%)',
      safeLine: -0.3,
      safeLabel: '수급유입 (-0.3%)',
      guide: '원/달러 환율이 하루 +0.8% 이상 급등하면 외국인 패시브 자금 이탈에 대비해 현금 비중을 늘립니다.',
    },
    {
      key: 'vix',
      title: 'VIX 변동성 (공포지수)',
      subtitle: 'S&P500 옵션 내재변동성 경보',
      valueText: `${vix.toFixed(1)}pt`,
      status: vix >= 24 ? 'danger' : vix <= 16 ? 'positive' : 'neutral',
      statusLabel: vix >= 24 ? '공포확대' : vix <= 16 ? '시장안정' : '경계관찰',
      note: '25pt↑ 변동성 제어 매도 경계',
      unit: 'pt',
      color: '#f43f5e',
      dangerLine: 25,
      dangerLabel: '위기경보 (25pt)',
      safeLine: 15,
      safeLabel: '안정구간 (15pt)',
      guide: 'VIX 25pt 돌파 시 글로벌 변동성 펀드의 기계적 매도 출회 가능성을 반영해 현금을 대폭 상향합니다.',
    },
    {
      key: 'creditRatio',
      title: '신용잔고 과열도',
      subtitle: '고객예탁금 대비 신용융자 비율',
      valueText: `${creditRatio.toFixed(1)}%`,
      status: creditRatio >= 38 ? 'danger' : creditRatio <= 32 ? 'positive' : 'neutral',
      statusLabel: creditRatio >= 38 ? '빚투과열' : creditRatio <= 32 ? '수급건전' : '보통',
      note: '38%↑ 반대매매 리스크 경계',
      unit: '%',
      color: '#f97316',
      dangerLine: 38,
      dangerLabel: '과열임계 (38%)',
      safeLine: 32,
      safeLabel: '건전구간 (32%)',
      guide: '예탁금 대비 신용잔고 비율이 38%를 넘어서면 하락 전환 시 반대매매 연쇄 출회 위험을 방어합니다.',
    },
    {
      key: 'adrRatio',
      title: '시장 ADR (등락비율)',
      subtitle: '20일 상승종목수 / 하락종목수 비율',
      valueText: `${adrRatio.toFixed(1)}%`,
      status: adrRatio >= 125 ? 'danger' : adrRatio <= 78 ? 'positive' : 'neutral',
      statusLabel: adrRatio >= 125 ? '전종목과열' : adrRatio <= 78 ? '과매도기회' : '균형수급',
      note: '75%↓ 저점매수 / 125%↑ 과열',
      unit: '%',
      color: '#10b981',
      dangerLine: 125,
      dangerLabel: '단기과열 (125%)',
      safeLine: 75,
      safeLabel: '과매도바닥 (75%)',
      guide: '지수와 달리 개별 종목 체력을 보여줍니다. 75% 이하는 저점 분할매수, 125% 이상은 단기 과열 신호입니다.',
    },
  ];
}

export function calculateSectorRotation({
  metrics,
  activePolicies,
  recommendedEquity,
  sectorCalcMode,
  mySectorWeights,
}) {
  const {
    kospiNight,
    nasdaqFutures,
    kospiDisparity,
    sp500Disparity,
    wtiOil,
    us10y,
    usdkrwChange,
    vix,
  } = metrics;

  const avgDisparity = (kospiDisparity + sp500Disparity) / 2;

  const scoredSectors = SECTOR_UNIVERSE.map((sec) => {
    let score = 50;
    const policyTags = [];

    if (sec.id === 'semi') {
      score += nasdaqFutures * 9 + (us10y < 4.1 ? 6 : -4) - (avgDisparity > 116 ? 10 : 0);
    } else if (sec.id === 'power') {
      score += nasdaqFutures * 5 + (wtiOil > 75 ? 6 : 0) + (us10y < 4.3 ? 4 : -3);
    } else if (sec.id === 'solid_battery') {
      score += (us10y < 4.1 ? 10 : -7) + nasdaqFutures * 5 - (vix > 22 ? 8 : 0);
    } else if (sec.id === 'robot') {
      score += nasdaqFutures * 8 + (vix < 18 ? 8 : -10) + (us10y < 4.1 ? 7 : -6);
    } else if (sec.id === 'defense') {
      score += (wtiOil > 78 ? 12 : 0) + usdkrwChange * 8 + (vix > 20 ? 10 : 0);
    } else if (sec.id === 'finance') {
      score += (us10y >= 4.1 ? 10 : 2) + (vix > 20 ? 6 : 0) + (avgDisparity > 113 ? 6 : 0);
    } else if (sec.id === 'auto') {
      score += usdkrwChange * 7 + (us10y >= 4.0 ? 5 : 2);
    } else if (sec.id === 'bio') {
      score += (us10y < 4.05 ? 14 : -8) + (vix > 22 ? 4 : 0);
    } else if (sec.id === 'foldable') {
      score += kospiNight * 6 + (vix < 19 ? 5 : -6);
    } else if (sec.id === 'battery_ess') {
      score += (us10y < 4.0 ? 9 : -5) + (wtiOil > 76 ? 5 : 0);
    }

    POLICY_DEFINITIONS.forEach((p) => {
      if (activePolicies[p.id] && p.sectorBoosts[sec.id]) {
        score += p.sectorBoosts[sec.id];
        if (p.sectorBoosts[sec.id] > 0) {
          policyTags.push(p.label.split('·')[0].trim());
        }
      }
    });

    const clampedScore = Math.max(15, Math.min(98, Math.round(score)));
    const rawWeight = Math.max(2, sec.baseWeight * (clampedScore / 55));

    return {
      ...sec,
      score: clampedScore,
      rawWeight,
      policyTags,
    };
  });

  const rankedAll = [...scoredSectors].sort((a, b) => b.score - a.score);
  const top6 = rankedAll.slice(0, 6);
  const top6RawSum = top6.reduce((acc, s) => acc + s.rawWeight, 0);

  const normalizedTop6 = top6.map((sec, idx) => {
    const equitySharePct = Math.round(((sec.rawWeight / top6RawSum) * 100) / 5) * 5;
    const totalPortfolioPct = Number(((equitySharePct * recommendedEquity) / 100).toFixed(1));
    const recommendedPct = sectorCalcMode === 'total' ? totalPortfolioPct : equitySharePct;
    const myPct = mySectorWeights[sec.id] ?? 0;
    const diffPct = Number((recommendedPct - myPct).toFixed(1));

    let action = '중립 유지';
    if (sec.score >= 68) action = '비중 확대';
    else if (sec.score < 48) action = '비중 축소';

    return {
      ...sec,
      rank: idx + 1,
      equitySharePct,
      totalPortfolioPct,
      recommendedPct,
      myPct,
      diffPct,
      action,
      isNewLeader: idx < 3 && sec.score >= 66,
    };
  });

  if (sectorCalcMode === 'equity' && normalizedTop6.length > 0) {
    const sum = normalizedTop6.reduce((a, b) => a + b.recommendedPct, 0);
    normalizedTop6[0].recommendedPct += 100 - sum;
    normalizedTop6[0].diffPct = Number((normalizedTop6[0].recommendedPct - normalizedTop6[0].myPct).toFixed(1));
  }

  return {
    top6: normalizedTop6,
    outsideTop6: rankedAll.slice(6),
    allRanked: rankedAll,
  };
}

export function buildRebalancingGuide(targetCash, myCashPct) {
  const diff = targetCash - myCashPct;
  const currentEquity = 100 - myCashPct;

  if (Math.abs(diff) < 5) {
    return {
      status: 'optimal',
      title: '현재 계좌 현금 비중이 권장 범위 내에 있습니다',
      detail: `내 현금 비중(${myCashPct}%)과 알고리즘 권장 현금 비중(${targetCash}%)의 차이가 ${Math.abs(diff)}%p로 안정적입니다. 불필요한 매매 없이 주도 섹터 비율만 점검하세요.`,
    };
  }
  if (diff > 0) {
    const sellStockShare = currentEquity > 0 ? Math.min(100, Math.round((diff / currentEquity) * 100)) : 0;
    return {
      status: 'raise_cash',
      title: `현금 비중을 +${diff}%p 확대하세요 (${myCashPct}% → ${targetCash}%)`,
      detail: `현재 보유 중인 주식 물량의 약 ${sellStockShare}%를 분할 매도하여 현금화하면 권장 자산배분 비율에 도달합니다.`,
    };
  }
  const deployCashShare = myCashPct > 0 ? Math.min(100, Math.round((Math.abs(diff) / myCashPct) * 100)) : 0;
  return {
    status: 'deploy_cash',
    title: `대기 현금의 약 ${deployCashShare}%를 분할 투입할 수 있습니다 (${myCashPct}% → ${targetCash}%)`,
    detail: `권장 현금 비중(${targetCash}%) 대비 현재 현금(${myCashPct}%)이 ${Math.abs(diff)}%p 여유 있습니다. 주도 섹터 TOP 6 중심으로 분할 매수를 검토하세요.`,
  };
}

