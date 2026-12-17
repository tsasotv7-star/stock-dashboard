import { useEffect, useState } from "react";

function getKstDayKey() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export default function VisitorCounter({ className = "" }) {
  const [counts, setCounts] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    const dayKey = getKstDayKey();
    const storageKey = `stock_board_counted_${dayKey}`;
    const alreadyCounted = typeof window !== "undefined" && sessionStorage.getItem(storageKey) === "1";

    (async () => {
      try {
        const res = await fetch("/api/visits", {
          method: alreadyCounted ? "GET" : "POST",
        });
        if (!res.ok) {
          if (active) setFailed(true);
          return;
        }
        const data = await res.json();
        if (!alreadyCounted && typeof window !== "undefined") {
          sessionStorage.setItem(storageKey, "1");
        }
        if (active && typeof data?.today === "number" && typeof data?.total === "number") {
          setCounts({ today: data.today, total: data.total });
        } else if (active) {
          setFailed(true);
        }
      } catch {
        if (active) setFailed(true);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  if (counts) {
    return (
      <span className={className}>
        오늘 {counts.today.toLocaleString()} · 전체 {counts.total.toLocaleString()}
      </span>
    );
  }

  return (
    <span className={className} title={failed ? "방문자 집계 API 연결 대기 중" : "방문자 집계 불러오는 중"}>
      오늘 - · 전체 -
    </span>
  );
}
