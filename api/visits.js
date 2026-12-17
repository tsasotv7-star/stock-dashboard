const BOT_UA_PATTERN =
  /bot|crawler|spider|headless|lighthouse|preview|uptime|curl|python|wget|scrapy|axios|go-http-client|facebookexternalhit|slackbot|discordbot|twitterbot|telegrambot|kakaotalk|whatsapp|linkedinbot|bingbot|googlebot|yandex|baiduspider|duckduckbot|gptbot|claudebot|perplexitybot/i;

function isBotOrPrefetchRequest(req) {
  const ua = String(req.headers?.["user-agent"] || "").trim();
  if (!ua || BOT_UA_PATTERN.test(ua)) return true;

  const purpose = String(req.headers?.["sec-purpose"] || req.headers?.["purpose"] || "").toLowerCase();
  if (purpose.includes("prefetch") || purpose.includes("prerender")) return true;

  return false;
}

function getKstDayKey() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export default async function handler(req, res) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    return res.status(500).json({ error: "Missing UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN" });
  }

  const day = getKstDayKey();
  const dayKey = `stock:visits:day:${day}`;
  const totalKey = "stock:visits:total";
  const headers = { Authorization: `Bearer ${token}` };

  try {
    let counted = false;

    if (req.method === "POST") {
      if (!isBotOrPrefetchRequest(req)) {
        await Promise.all([
          fetch(`${url}/incr/${encodeURIComponent(dayKey)}`, { method: "POST", headers }),
          fetch(`${url}/incr/${encodeURIComponent(totalKey)}`, { method: "POST", headers }),
        ]);
        counted = true;
      }
    } else if (req.method !== "GET") {
      return res.status(405).json({ error: "Method not allowed" });
    }

    const [dayRes, totalRes] = await Promise.all([
      fetch(`${url}/get/${encodeURIComponent(dayKey)}`, { headers }),
      fetch(`${url}/get/${encodeURIComponent(totalKey)}`, { headers }),
    ]);

    const [dayJson, totalJson] = await Promise.all([dayRes.json(), totalRes.json()]);

    return res.status(200).json({
      day,
      today: Number(dayJson?.result ?? 0),
      total: Number(totalJson?.result ?? 0),
      counted,
    });
  } catch (err) {
    return res.status(500).json({ error: err?.message || "Failed to load visits" });
  }
}