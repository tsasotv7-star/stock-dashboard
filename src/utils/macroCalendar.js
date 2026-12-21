// 공식 발표 일정(Fed FOMC, BLS CPI) 및 만기일 규칙 기반 KST 자동 D-Day 계산기
// 외부 스크래핑 없이 동작하며, 날짜 경과 시 다음 일정으로 자동 전환되고 예외 시 안전 폴백을 반환합니다.

const FOMC_DECISION_DATES_KST = [
  "2026-01-29",
  "2026-03-19",
  "2026-04-30",
  "2026-06-18",
  "2026-07-30",
  "2026-09-17",
  "2026-10-29",
  "2026-12-10",
  "2027-01-28",
  "2027-03-18",
  "2027-04-29",
  "2027-06-10",
  "2027-07-29",
  "2027-09-16",
  "2027-10-28",
  "2027-11-18",
  "2028-01-27",
];

const CPI_RELEASE_DATES_KST = [
  "2026-01-13",
  "2026-02-13",
  "2026-03-11",
  "2026-04-10",
  "2026-05-12",
  "2026-06-10",
  "2026-07-14",
  "2026-08-12",
  "2026-09-11",
  "2026-10-14",
  "2026-11-10",
  "2026-12-10",
  "2027-01-13",
  "2027-02-11",
  "2027-03-10",
  "2027-04-13",
  "2027-05-12",
  "2027-06-10",
  "2027-07-14",
  "2027-08-11",
  "2027-09-14",
  "2027-10-14",
  "2027-11-10",
  "2027-12-10",
];

const DAY_MS = 24 * 60 * 60 * 1000;

function getKstDateParts(now = new Date()) {
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const year = kst.getUTCFullYear();
  const month = kst.getUTCMonth() + 1;
  const day = kst.getUTCDate();
  const midnightUtc = Date.UTC(year, kst.getUTCMonth(), day);
  return { year, month, day, midnightUtc };
}

function parseIsoDayUtc(isoDateStr) {
  const parts = String(isoDateStr || "").split("-");
  if (parts.length !== 3) return null;
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  const d = Number(parts[2]);
  if (!y || !m || !d) return null;
  return Date.UTC(y, m - 1, d);
}

function getSecondThursdayUtc(year, monthIndex0) {
  const firstOfMonth = new Date(Date.UTC(year, monthIndex0, 1));
  const firstDow = firstOfMonth.getUTCDay(); // 0=Sun .. 4=Thu
  const offsetToFirstThu = (4 - firstDow + 7) % 7;
  const secondThuDay = 1 + offsetToFirstThu + 7;
  return Date.UTC(year, monthIndex0, secondThuDay);
}

function getNextExpiryUtc(todayMidnightUtc, kstParts) {
  for (let offset = 0; offset <= 3; offset++) {
    const totalMonths = kstParts.year * 12 + (kstParts.month - 1) + offset;
    const y = Math.floor(totalMonths / 12);
    const m0 = totalMonths % 12;
    const expUtc = getSecondThursdayUtc(y, m0);
    if (expUtc >= todayMidnightUtc) {
      return expUtc;
    }
  }
  return todayMidnightUtc + 14 * DAY_MS;
}

function findNextScheduledUtc(dateList, todayMidnightUtc, cadenceDaysAhead) {
  for (const iso of dateList) {
    const t = parseIsoDayUtc(iso);
    if (t !== null && t >= todayMidnightUtc) {
      return t;
    }
  }

  // 등록된 공식 일정 목록을 모두 지난 경우, 마지막 등록일 또는 오늘 기준으로 주기(cadenceDaysAhead)만큼씩 전진해 다음 예정일을 추정합니다.
  let latestPastUtc = null;
  for (const iso of dateList) {
    const t = parseIsoDayUtc(iso);
    if (t !== null && (latestPastUtc === null || t > latestPastUtc)) {
      latestPastUtc = t;
    }
  }

  const stepMs = Math.max(7, Number(cadenceDaysAhead) || 30) * DAY_MS;
  let candidate = latestPastUtc !== null ? latestPastUtc + stepMs : todayMidnightUtc + stepMs;
  let guard = 0;
  while (candidate < todayMidnightUtc && guard < 200) {
    candidate += stepMs;
    guard += 1;
  }
  return candidate;
}

function formatDdayBadge(diffDays) {
  if (diffDays <= 0) return "D-Day";
  return `D-${diffDays}`;
}

export function computeAutoMacroCalendar(now = new Date(), windowDays = 3) {
  try {
    const kst = getKstDateParts(now);
    const todayUtc = kst.midnightUtc;

    const cpiUtc = findNextScheduledUtc(CPI_RELEASE_DATES_KST, todayUtc, 30);
    const fomcUtc = findNextScheduledUtc(FOMC_DECISION_DATES_KST, todayUtc, 45);
    const expiryUtc = getNextExpiryUtc(todayUtc, kst);

    const cpiDiff = Math.max(0, Math.round((cpiUtc - todayUtc) / DAY_MS));
    const fomcDiff = Math.max(0, Math.round((fomcUtc - todayUtc) / DAY_MS));
    const expiryDiff = Math.max(0, Math.round((expiryUtc - todayUtc) / DAY_MS));

    const cpiActive = cpiDiff <= windowDays;
    const fomcActive = fomcDiff <= windowDays;
    const expiryActive = expiryDiff <= windowDays;

    return {
      autoEvents: {
        cpi: cpiActive,
        fomc: fomcActive,
        expiry: expiryActive,
      },
      eventItems: [
        {
          key: "cpi",
          dday: formatDdayBadge(cpiDiff),
          diffDays: cpiDiff,
          label: "미국 CPI 발표",
          buf: "현금 버퍼 +3%p (이벤트)",
          active: cpiActive,
        },
        {
          key: "fomc",
          dday: formatDdayBadge(fomcDiff),
          diffDays: fomcDiff,
          label: "FOMC 금리결정",
          buf: "현금 버퍼 +3%p (이벤트)",
          active: fomcActive,
        },
        {
          key: "expiry",
          dday: formatDdayBadge(expiryDiff),
          diffDays: expiryDiff,
          label: "선물·옵션 만기일 (국내)",
          buf: "+2%p 자동반영",
          active: expiryActive,
        },
      ],
    };
  } catch {
    return {
      autoEvents: { cpi: false, fomc: false, expiry: false },
      eventItems: [
        { key: "cpi", dday: "예정", diffDays: 99, label: "미국 CPI 발표", buf: "현금 버퍼 +3%p (이벤트)", active: false },
        { key: "fomc", dday: "예정", diffDays: 99, label: "FOMC 금리결정", buf: "현금 버퍼 +3%p (이벤트)", active: false },
        { key: "expiry", dday: "예정", diffDays: 99, label: "선물·옵션 만기일 (국내)", buf: "+2%p 자동반영", active: false },
      ],
    };
  }
}

export function checkScheduleUpdateNeeded(now = new Date(), warnDaysBeforeEnd = 60) {
  try {
    const kst = getKstDateParts(now);
    const todayUtc = kst.midnightUtc;
    const allDates = [...FOMC_DECISION_DATES_KST, ...CPI_RELEASE_DATES_KST]
      .map((iso) => parseIsoDayUtc(iso))
      .filter((t) => t !== null);

    if (allDates.length === 0) return { needsUpdate: true, daysUntilEnd: 0 };
    const latestEndUtc = Math.max(...allDates);
    const daysUntilEnd = Math.round((latestEndUtc - todayUtc) / DAY_MS);
    const needsUpdate = daysUntilEnd <= warnDaysBeforeEnd;
    return { needsUpdate, daysUntilEnd };
  } catch {
    return { needsUpdate: false, daysUntilEnd: 999 };
  }
}
