// arena.ts – entry point for the ProofAgent racer in the Elyra Arena
// This file launches the racer by loading the latest market snapshot,
// computing the signal, and returning a Decision that the Arena can act on.

import { getSnapshot } from "./data.js"; // fetches 1‑minute candles from Hyperliquid
import { signal } from "./signal.js";
import { decide } from "./agent.js";
import type { Decision } from "./racer.js";

/**
 * Launch the racer for a given coin ("BTC" or "ETH").
 * The function fetches the latest snapshot, computes the signal, and
 * lets the agent decide the trade. It returns the Decision object that
 * the Arena expects.
 *
 * @param coin - Symbol of the perpetual future, e.g. "BTC" or "ETH"
 * @returns Decision – action, size, stop, take, and reason
 */
export async function launchRacer(coin: string): Promise<Decision> {
  // Get the most recent 1‑minute candles (including the current bar)
  const snapshot = await getSnapshot(coin, "1m");

  // Compute the signal based on EMA, RSI and the current regime
  const sig = signal(snapshot, "neutral"); // regime placeholder; can be refined later

  // Let the agent turn the signal into a concrete trade decision
  const decision = decide(sig, snapshot);

  return decision;
}

// When this module is run directly (node arena.js), launch the racer for BTC.
if (import.meta.url === process.argv[1]) {
  launchRacer("BTC")
    .then(dec => console.log("Decision:", dec))
    .catch(err => {
      console.error("Failed to launch racer:", err);
      process.exit(1);
    });
}
