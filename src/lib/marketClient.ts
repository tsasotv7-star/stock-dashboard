export async function fetchMarketSnapshot(signal?: AbortSignal) {
  const res = await fetch(`/api/market?_=${Date.now()}`, {
    cache: 'no-store',
    headers: { 'Cache-Control': 'no-cache' },
    signal,
  });
  if (!res.ok) throw new Error(`Market API HTTP ${res.status}`);
  return res.json();
}