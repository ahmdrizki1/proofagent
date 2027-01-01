/*
 * TEST TRACK · replays your racer on past candles.
 * Run it with: npm run backtest
 * This version adds a fixed taker fee (0.05 % per trade),
 * reports the worst drawdown, and separates a tuning period
 * from an out‑of‑sample test period.
 */
import { candles } from "./data.js";
import { decide } from "./racer.js";

// ----- configuration -------------------------------------------------------
const asset = process.argv[2] ?? "BTC";
// use 180 days of data, first 120 days for tuning, last 60 days for test
const totalDays = 180;
const tuneDays = 120;
const feeRate = 0.0005; // 0.05 % taker fee per round‑trip trade
// --------------------------------------------------------------------------

// fetch candles (default interval 4h, can be changed via env if needed)
const all = await candles(asset, "4h", totalDays);

let equity = 1; // start with normalized equity
let wins = 0;
let trades = 0;
let peakEquity = 1;
let worstDrawdown = 0; // as a positive fraction, e.g. 0.12 = 12 %

// we start after enough candles for the strategy (60) and after the tuning window
const startIdx = 60 + tuneDays * (24 / 4); // 60 candles per day for 4h interval
for (let i = startIdx; i < all.length - 1; i++) {
  const snap = {
    asset,
    interval: "4h",
    candles: all.slice(i - 60, i + 1), // give the racer the last 61 candles
  };
  const d = await decide(snap);
  if (d.action === "flat") continue;

  // price move from candle i to i+1
  const priceNow = all[i].c;
  const priceNext = all[i + 1].c;
  const rawReturn = (priceNext - priceNow) / priceNow * (d.action === "long" ? 1 : -1);
  // apply size and fee (fee taken on both entry and exit)
  const tradeReturn = rawReturn * d.size - 2 * feeRate * Math.abs(d.size);
  equity *= 1 + tradeReturn;

  // statistics
  trades++;
  if (tradeReturn > 0) wins++;

  // drawdown tracking
  if (equity > peakEquity) peakEquity = equity;
  const drawdown = (peakEquity - equity) / peakEquity;
  if (drawdown > worstDrawdown) worstDrawdown = drawdown;
}

console.log(
  `${asset} · ${trades} trades · win rate ${trades ? Math.round((wins / trades) * 100) : 0}%` +
    ` · return ${((equity - 1) * 100).toFixed(1)}%` +
    ` · worst drawdown ${ (worstDrawdown * 100).toFixed(1) }%`
);
