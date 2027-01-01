// data.ts – fetches real public data for the agent

import fetch from "node-fetch";

/**
 * Types describing the data returned by each source.
 */
export interface SourceResult {
  /** Name of the data source, e.g., "Hyperliquid" */
  source: string;
  /** Price value returned by the source, undefined if an error occurred */
  price?: number;
  /** Unix timestamp (ms) when the price was observed */
  time?: number;
  /** Error message if the fetch failed, otherwise undefined */
  error?: string;
}

export interface PriceData {
  /** Average of all successfully fetched prices */
  averagePrice: number;
  /** All source results, including errors */
  sources: SourceResult[];
  /** True when any two sources differ by more than 2% */
  disagreementFlag: boolean;
}

/**
 * Helper to fetch JSON and throw if status not 200.
 */
async function fetchJson(url: string, body?: any): Promise<any> {
  const res = await fetch(url, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ${res.statusText}`);
  }
  return res.json();
}

/**
 * Fetch price from Hyperliquid candle snapshot (4h interval).
 */
async function fetchHyperliquid(coin: string): Promise<SourceResult> {
  try {
    const now = Date.now();
    const start = now - 4 * 60 * 60 * 1000; // 4h ago
    const data = await fetchJson("https://api.hyperliquid.xyz/info", {
      type: "candleSnapshot",
      req: { coin, interval: "4h", startTime: start, endTime: now },
    });
    if (!Array.isArray(data) || data.length === 0) throw new Error("no candles");
    const last = data[data.length - 1];
    return { source: "Hyperliquid", price: parseFloat(last.c), time: last.t, error: undefined };
  } catch (e: any) {
    return { source: "Hyperliquid", price: undefined, time: undefined, error: e.message };
  }
}

/**
 * Fetch price from Hyperliquid meta context (mark price).
 */
async function fetchHyperliquidMeta(coin: string): Promise<SourceResult> {
  try {
    const data = await fetchJson("https://api.hyperliquid.xyz/info", {
      type: "metaAndAssetCtxs",
    });
    if (!Array.isArray(data) || data.length < 2) throw new Error("invalid meta response");
    const universe = data[0];
    const contexts = data[1];
    const idx = universe.findIndex((c: any) => c.name === coin);
    if (idx === -1) throw new Error("coin not found in universe");
    const ctx = contexts[idx];
    if (!ctx || ctx.markPx === undefined) throw new Error("mark price missing");
    return { source: "HyperliquidMeta", price: ctx.markPx, time: Date.now(), error: undefined };
  } catch (e: any) {
    return { source: "HyperliquidMeta", price: undefined, time: undefined, error: e.message };
  }
}

/**
 * Fetch price from CoinGecko simple price API.
 */
async function fetchCoinGecko(coin: string): Promise<SourceResult> {
  try {
    const id = coin.toLowerCase();
    const data = await fetchJson(`https://api.coingecko.com/api/v3/simple/price?ids=${id}&vs_currencies=usd`);
    const price = data[id]?.usd;
    if (price === undefined) throw new Error("price not found");
    return { source: "CoinGecko", price: price, time: Date.now(), error: undefined };
  } catch (e: any) {
    return { source: "CoinGecko", price: undefined, time: undefined, error: e.message };
  }
}

/**
 * Fetch price from Fear & Greed index (uses the latest value as proxy for sentiment price).
 * This is a weaker source but adds sentiment context.
 */
async function fetchFearGreed(coin: string): Promise<SourceResult> {
  try {
    const data = await fetchJson("https://api.alternative.me/fng/?limit=1");
    const value = parseFloat(data.data[0].value);
    if (isNaN(value)) throw new Error("invalid value");
    // Convert sentiment value (0-100) to a price proxy by scaling with CoinGecko price
    const cg = await fetchCoinGecko(coin);
    if (cg.price === undefined) throw new Error("cg price missing");
    const price = cg.price * (value / 100);
    return { source: "FearGreed", price: price, time: Date.now(), error: undefined };
  } catch (e: any) {
    return { source: "FearGreed", price: undefined, time: undefined, error: e.message };
  }
}

/**
 * Public function to gather all sources and compute average price.
 */
export async function getPriceData(coin: string): Promise<PriceData> {
  const sources = await Promise.all([
    fetchHyperliquid(coin),
    fetchHyperliquidMeta(coin),
    fetchCoinGecko(coin),
    fetchFearGreed(coin),
  ]);

  const prices = sources.filter(s => s.price !== undefined).map(s => s.price as number);
  const averagePrice = prices.reduce((a, b) => a + b, 0) / prices.length;

  // Flag disagreement if any two sources differ by more than 2%
  let disagreementFlag = false;
  for (let i = 0; i < prices.length; i++) {
    for (let j = i + 1; j < prices.length; j++) {
      if (Math.abs(prices[i] - prices[j]) > 0.02 * prices[i]) {
        disagreementFlag = true;
        break;
      }
    }
    if (disagreementFlag) break;
  }

  return { averagePrice, sources, disagreementFlag };
}

/**
 * Alias exported as fetchData for compatibility with other parts of the project.
 */
export const fetchData = getPriceData;

