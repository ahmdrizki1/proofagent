// TEST · runs your method on several example requests, without Elyra.
// Run it with: npm test
// This test calls the agent's method with concrete requests and prints the results.
// It includes normal, unknown asset, missing data and source‑failure cases.

import { run } from "./method.js";

// Helper to run a request and log the outcome without throwing.
async function exec(request: string) {
  try {
    const result = await run(request);
    console.log(` Request: "${request}" =>`, result);
  } catch (e) {
    // The agent should return a clear error message, not a stack trace.
    console.log(` Request: "${request}" =>`, (e as Error).message);
  }
}

// 1. Normal request – current BTC price.
await exec("What is the current BTC price?");

// 2. Unknown asset – the agent should say it does not know the asset.
await exec("What is the price of XYZ coin?");

// 3. Missing data – e.g., ask for funding rate when none is available.
await exec("What is the latest funding rate for BTC?");

// 4. Source does not answer – simulate by requesting a rarely supported interval.
await exec("Give me the 1m candle data for ETH for the last hour.");

// 5. Edge case: request a valid asset but with a future date (no data yet).
await exec("What was the price of BTC on 2100-01-01?");

// 6. Edge case: malformed request that the parser cannot understand.
await exec("Tell me something random.");

// 7. Additional unknown asset test – different ticker.
await exec("Show me the market cap of ABC token.");

// 8. Additional missing data test – ask for a metric we don't fetch.
await exec("What is the daily trading volume for SOL yesterday?");

// 9. Simulated source failure – request data from a date range that likely has no candles.
await exec("Give me 4h candles for BTC from 1970-01-01 to 1970-01-02.");

// 10. Unknown asset with correct format but not in data sources.
await exec("What is the price of DOGE coin?");

// 11. Missing data for a known asset – ask for funding history far in the past.
await exec("What was the funding rate for BTC on 2000-01-01?");

// 12. Source timeout simulation – request a very large date range that may cause the API to reject.
await exec("Give me 4h candles for ETH from 2000-01-01 to 2030-01-01.");

// 13. Additional source‑failure test – request an unsupported interval.
await exec("Give me 30m candle data for ETH for the last hour.");

// 14. Additional unknown asset test – a common ticker not in sources.
await exec("What is the price of QQQ coin?");
