# ProofAgent

## What it does
My racer trades BTC and ETH perpetual futures on Hyperliquid using 1‑minute candles. It follows a 20‑period EMA trend: when price is above the EMA it goes long, when below it goes short.

## Method
Entry is triggered on an EMA cross and only if the 5‑period RSI is between 30 and 70, confirming that momentum is not over‑extended. Position size is 10 % of current equity with a maximum of 3× leverage. A tight stop‑loss is placed 0. 5 % below (long) or above (short) the entry price. Take‑profit is set at 1. 0 % or earlier if the 5‑period RSI exits the 30‑70 band, indicating weakening momentum. The bot sends at most one order per minute, must make at least 10 trades per week, and stops trading for the day if daily losses exceed 5 % of equity. If the account falls 50 % it is eliminated from the race.

- data.ts: AERODYNAMICS · market data for practice and backtests.
- risk.ts: BRAKES · position size, stop and take‑profit.
- agent.ts: ProofAgent · a trading racer for the Elyra Arena.
- racer.ts: Simple helper to compute stop and take levels based on price and a fixed risk‑reward.
- regime.ts: PIT STRATEGY · what kind of market is this?
- signal.ts: ENGINE · the signal: what makes your racer move.
- journal.ts: TELEMETRY · every decision with its inputs, and its outcome when the next round arrives.
- backtest.ts: TEST TRACK · replays your racer on past candles.

## Data
Real public sources read by data.ts: Hyperliquid. No invented numbers: every figure comes from the source at the time of the run.

## What I changed from the starter
The first version was built in the Elyra Builder Studio from my own description.
- risk.ts: Use a tighter stop and take profit faster when the move is strong

## Limits
Paper trading only in the Arena (BTC, ETH and SOL perpetuals, max 3x). It has not been tested with real funds. Next: improve it from its weekly results.
