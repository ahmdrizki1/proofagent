/*
 * AERODYNAMICS · market data for practice and backtests.
 * Candles come from Hyperliquid's public API (no key needed).
 * This version also fetches the latest funding rate and open interest for the asset.
 */
import type { Candle, Snapshot } from "./racer.js";

/** fetch 1‑minute candles (or any interval) from Hyperliquid */
export async function candles(
  asset: string,
  interval = "4h",
  days = 120
): Promise<Candle[]> {
  const endTime = Date.now();
  const startTime = endTime - days * 864e5;
  const r = await fetch("https://api.hyperliquid.xyz/info", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type: "candleSnapshot",
      req: { coin: asset, interval, startTime, endTime },
    }),
  });
  if (!r.ok) throw new Error(`market data answered ${r.status}`);
  const rows = (await r.json()) as {
    t: number;
    o: string;
    h: string;
    l: string;
    c: string;
    v: string;
  }[];
  return rows.map((x) => ({
    t: x.t,
    o: +x.o,
    h: +x.h,
    l: +x.l,
    c: +x.c,
    v: +x.v,
  }));
}

/** fetch the latest funding rate and open interest for a given asset */
async function fetchFundingAndOi(asset: string): Promise<{ funding?: number; openInterest?: number }> {
  const r = await fetch("https://api.hyperliquid.xyz/info", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "metaAndAssetCtxs" }),
  });
  if (!r.ok) throw new Error(`meta data answered ${r.status}`);
  const [universe, assetData] = (await r.json()) as [
    { name: string }[],
    {
      funding: number;
      openInterest: number;
      // other fields are ignored here
    }[]
  ];
  const idx = universe.findIndex((u) => u.name === asset);
  if (idx === -1) return {};
  const { funding, openInterest } = assetData[idx] ?? {};
  return { funding, openInterest };
}

/** build a snapshot that includes candles, funding and open interest */
export async function snapshot(
  asset: string,
  interval = "4h"
): Promise<Snapshot> {
  // get the most recent 60 candles (default window used by the racer)
  const recentCandles = (await candles(asset, interval, 20)).slice(-60);
  const { funding, openInterest } = await fetchFundingAndOi(asset);
  return { asset, interval, candles: recentCandles, funding, openInterest };
}
