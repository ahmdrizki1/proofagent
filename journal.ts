/*
 * TELEMETRY · every decision with its inputs, and its outcome when the next round arrives.
 * The file is a JSONL log. Each line contains the decision that was made and the price at that moment.
 * When a new decision is recorded, the file is read to find the previous decision.
 * The outcome of the previous decision is calculated as the price change multiplied by the position size.
 * This gives a quick view of how each trade performed.
 */
import { appendFile, readFile } from "node:fs/promises";
import type { Decision, Snapshot } from "./racer.js";

/**
 * Append a record for the current decision.
 * If there was a previous decision, compute its outcome and write it as a separate line.
 */
export async function record(snap: Snapshot, d: Decision) {
  const lastPrice = snap.candles[snap.candles.length - 1]?.c ?? null;
  const now = new Date().toISOString();

  // First, write the current decision
  await appendFile(
    "journal.jsonl",
    JSON.stringify({ at: now, asset: snap.asset, price: lastPrice, ...d }) + "\n"
  );

  // Then, try to compute the outcome of the previous decision
  try {
    const data = await readFile("journal.jsonl", { encoding: "utf8" });
    const lines = data.trim().split("\n");
    if (lines.length < 2) return; // no previous decision
    const prev = JSON.parse(lines[lines.length - 2]);
    if (prev.price == null || lastPrice == null) return;
    const outcome = (lastPrice - prev.price) * prev.size;
    await appendFile(
      "journal.jsonl",
      JSON.stringify({ at: now, asset: snap.asset, outcome }) + "\n"
    );
  } catch (e) {
    // ignore errors – the file might not exist yet
  }
}
