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
        if (!res.ok) return;
        const data = await res.json();
        if (!alreadyCounted && typeof window !== "undefined") {
          sessionStorage.setItem(storageKey, "1");
        }
        if (active && typeof data?.today === "number" && typeof data?.total === "number") {
          setCounts({ today: data.today, total: data.total });
        }
      } catch {
        // 네트워크/환경변수 미설정 시 조용히 숨김
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  if (!counts) return null;

  return (
    <span className={className}>
      오늘 {counts.today.toLocaleString()} · 전체 {counts.total.toLocaleString()}
    </span>
  );
}
