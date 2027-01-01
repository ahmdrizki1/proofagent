// racer.ts
// Core of the ProofAgent racer. It receives market data (Snapshot), determines the current regime,
// generates a signal, applies risk limits, and returns a Decision for the Arena.

import type { Snapshot } from "./data.js";
import { signal, type Signal } from "./signal.js";
import { regime, type Regime } from "./regime.js";
import { applyRisk, type RiskResult } from "./risk.js";

export type Decision = {
  action: "long" | "short" | "flat";
  size: number; // fraction of capital to allocate, 0‑1
  stop: number; // stop‑loss price
  take: number; // take‑profit price
  reason: string;
};

/**
 * Simple helper to compute stop and take levels based on price and a fixed risk‑reward.
 * Uses a 1:2 reward‑to‑risk ratio by default.
 */
function computeLevels(price: number, direction: "long" | "short", rr = 2): { stop: number; take: number } {
  const atr = price * 0.01; // placeholder: 1% of price as volatility estimate
  if (direction === "long") {
    return { stop: price - atr, take: price + atr * rr };
  }
  return { stop: price + atr, take: price - atr * rr };
}

/**
 * Main entry point called by the Arena.
 * It receives a snapshot of candles, determines the regime, creates a signal,
 * runs risk checks, and finally builds a Decision.
 */
export function decide(snapshot: Snapshot): Decision {
  // 1. Determine market regime (e.g., bull, bear, neutral)
  const currentRegime: Regime = regime(snapshot);

  // 2. Generate trading signal based on EMA, RSI, etc.
  const sig: Signal = signal(snapshot, currentRegime);

  // 3. If signal is flat, return a flat decision immediately.
  if (sig.bias === "flat") {
    return {
      action: "flat",
      size: 0,
      stop: 0,
      take: 0,
      reason: sig.reason,
    };
  }

  // 4. Compute preliminary stop/take levels.
  const price = snapshot.candles[snapshot.candles.length - 1].c;
  const { stop, take } = computeLevels(price, sig.bias);

  // 5. Apply risk management (position sizing, max drawdown, etc.).
  const risk: RiskResult = applyRisk({ bias: sig.bias, price, stop, take, strength: sig.strength });

  // 6. Build final decision.
  return {
    action: sig.bias,
    size: risk.size,
    stop: risk.stop,
    take: risk.take,
    reason: `${sig.reason} ${risk.note}`,
  };
}
