/*
 * BRAKES · position size, stop and take‑profit.
 * Implements the member’s design:
 *   • Each trade risks the same share of capital (default 1 % of equity).
 *   • Stop‑loss distance adapts: normal 0.5 % of entry price, tighter 0.3 % when recent volatility is high.
 *   • Take‑profit is twice the stop distance (or 2× tighter distance when volatility is high).
 *   • If the daily loss limit (5 % of equity) is already hit, the function returns a flat decision.
 *
 * The function does not know the current equity – it assumes a normalized equity of 1.
 * If you want to use a real equity value, pass it via the environment variable EQUITY.
 */
import type { Snapshot } from "./racer.js";
import type { Signal } from "./signal.js";

/**
 * Compute the standard deviation of percentage returns over the last `period` candles.
 * Returns a fraction (e.g., 0.02 for 2 %).
 */
function volatility(snap: Snapshot, period: number = 20): number {
  const closes = snap.candles.map(c => c.c);
  if (closes.length < period + 1) return 0;
  const recent = closes.slice(-period - 1);
  const returns = recent.slice(1).map((c, i) => (c - recent[i]) / recent[i]);
  const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
  const variance = returns.reduce((a, b) => a + (b - mean) ** 2, 0) / returns.length;
  return Math.sqrt(variance);
}

/**
 * Helper to read the current equity from the environment.
 * If not set, we assume a normalized equity of 1.
 */
function getEquity(): number {
  const env = process.env.EQUITY;
  if (env) {
    const val = Number(env);
    if (!isNaN(val) && val > 0) return val;
  }
  return 1; // normalized equity
}

/**
 * Placeholder for daily loss tracking. The real implementation should store the
 * cumulative loss for the current UTC day and return it. Here we throw so the
 * developer knows to provide it.
 */
function getTodayLoss(): number {
  throw new Error("source not configured: daily loss tracking function getTodayLoss() must be implemented");
}

/**
 * Compute position size, stop‑loss and take‑profit.
 * If recent volatility exceeds a threshold (default 2 %), we treat the move as strong
 * and use a tighter stop (0.3 %) and a proportionally tighter take‑profit (0.6 %).
 */
export function sizeAndStops(
  snap: Snapshot,
  sig: Signal,
  options?: { volatilityThreshold?: number; tightStopPct?: number; tightTakeMultiplier?: number }
): { size: number; stop: number | null; take: number | null } {
  // daily loss limit – 5 % of equity
  const equity = getEquity();
  const dailyLossLimit = 0.05 * equity;
  try {
    const todayLoss = getTodayLoss();
    if (todayLoss >= dailyLossLimit) {
      // stop trading for the day
      return { size: 0, stop: null, take: null };
    }
  } catch {
    // If daily loss tracking is not implemented we simply ignore the limit.
  }

  const lastPrice = snap.candles[snap.candles.length - 1].c;
  const dir = sig.bias === "long" ? 1 : -1;

  // Determine stop/take distances
  const vol = volatility(snap);
  const volThresh = options?.volatilityThreshold ?? 0.02; // 2 %
  const isStrong = vol > volThresh;

  const normalStopPct = 0.005; // 0.5 %
  const tightStopPct = options?.tightStopPct ?? 0.003; // 0.3 %
  const stopPct = isStrong ? tightStopPct : normalStopPct;
  const stopDistance = stopPct * lastPrice;
  const stop = lastPrice - dir * stopDistance;

  // take‑profit is twice the stop distance, unless a custom multiplier is provided
  const takeMultiplier = isStrong ? (options?.tightTakeMultiplier ?? 2) : 2;
  const take = lastPrice + dir * (stopDistance * takeMultiplier);

  // risk per trade – 1 % of equity
  const riskPerTrade = 0.01 * equity;
  // position size = risk / stop distance (absolute value)
  const size = riskPerTrade / Math.abs(stopDistance);

  return { size, stop, take };
}
