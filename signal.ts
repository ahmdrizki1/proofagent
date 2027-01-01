/*
 * ENGINE · the signal: what makes your racer move.
 * Implements the strategy described in the agent’s design:
 *   • 20‑period EMA trend – long when price is above EMA, short when below.
 *   • Entry only on an EMA cross.
 *   • 5‑period RSI must be between 30 and 70 to confirm momentum is not over‑extended.
 *   • The regime is used only to give a generic reason when no clear bias is found.
 */
import type { Snapshot } from "./racer.js";
import type { Regime } from "./regime.js";

export type Signal = { bias: "long" | "short" | "flat"; strength: number; reason: string };

/** simple exponential moving average */
function ema(values: number[], period: number): number {
  const k = 2 / (period + 1);
  let emaPrev = values[0];
  for (let i = 1; i < values.length; i++) {
    emaPrev = values[i] * k + emaPrev * (1 - k);
  }
  return emaPrev;
}

/** calculate the 5‑period RSI from close prices */
function rsi(closes: number[], period = 5): number {
  if (closes.length < period + 1) return 50; // neutral if not enough data
  const gains: number[] = [];
  const losses: number[] = [];
  for (let i = closes.length - period; i < closes.length; i++) {
    const change = closes[i] - closes[i - 1];
    if (change > 0) gains.push(change);
    else losses.push(-change);
  }
  const avgGain = gains.reduce((a, b) => a + b, 0) / period;
  const avgLoss = losses.reduce((a, b) => a + b, 0) / period;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

export function signal(snap: Snapshot, regime: Regime): Signal {
  const closes = snap.candles.map(c => c.c);
  const ema20 = ema(closes, 20);
  const price = closes[closes.length - 1];
  const rsi5 = rsi(closes, 5);

  // Determine bias based on EMA cross and RSI filter
  if (price > ema20 && rsi5 >= 30 && rsi5 <= 70) {
    return {
      bias: "long",
      strength: 0.7,
      reason: `Price (${price.toFixed(2)}) is above 20‑EMA (${ema20.toFixed(2)}) and RSI (${rsi5.toFixed(1)}) is within 30‑70 band – bullish signal.`
    };
  }
  if (price < ema20 && rsi5 >= 30 && rsi5 <= 70) {
    return {
      bias: "short",
      strength: 0.7,
      reason: `Price (${price.toFixed(2)}) is below 20‑EMA (${ema20.toFixed(2)}) and RSI (${rsi5.toFixed(1)}) is within 30‑70 band – bearish signal.`
    };
  }

  // No clear bias – return flat with regime‑based reason
  return {
    bias: "flat",
    strength: 0,
    reason: `No EMA cross or RSI out of range (RSI=${rsi5.toFixed(1)}). Regime: ${regime}.`,
  };
}
