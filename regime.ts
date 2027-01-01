/*
 * PIT STRATEGY · what kind of market is this?
 * Classifies the recent market as trending, ranging or volatile.
 * Uses simple statistics on the last candles: high price volatility
 * (standard deviation of returns) marks a volatile market. Otherwise
 * compares a short‑term EMA (20 periods) with a longer EMA (50 periods).
 * If the short EMA is above the long EMA we call it trending, else ranging.
 */
import type { Snapshot } from "./racer.js";

export type Regime = "trending" | "ranging" | "volatile" | "unknown";

/** calculate exponential moving average */
function ema(values: number[], period: number): number {
  const k = 2 / (period + 1);
  let emaPrev = values[0];
  for (let i = 1; i < values.length; i++) {
    emaPrev = values[i] * k + emaPrev * (1 - k);
  }
  return emaPrev;
}

/** standard deviation of an array */
function stddev(arr: number[]): number {
  const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
  const variance = arr.reduce((a, b) => a + (b - mean) ** 2, 0) / arr.length;
  return Math.sqrt(variance);
}

export function regimeOf(snap: Snapshot): Regime {
  const closes = snap.candles.map(c => c.c);
  if (closes.length < 50) return "unknown";

  // 1. volatility check on recent returns (last 30 candles)
  const recent = closes.slice(-30);
  const returns = recent.slice(1).map((c, i) => (c - recent[i]) / recent[i]);
  const vol = stddev(returns);
  // threshold chosen as 2 % (0.02) – adjust if needed
  if (vol > 0.02) return "volatile";

  // 2. trend check using EMA20 vs EMA50 on the full series
  const ema20 = ema(closes, 20);
  const ema50 = ema(closes, 50);
  return ema20 > ema50 ? "trending" : "ranging";
}
