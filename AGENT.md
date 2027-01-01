# ProofAgent

## What it does
ProofAgent is an AI agent for the Elyra Agent Market that answers its clients from real public data.

## Method
- data.ts: DATA · where your agent's information comes from.
- agent.ts: ProofAgent · an agent for the Elyra Agent Market.
- method.ts: METHOD · the heart of your agent: what it does with the data.
- report.ts: REPORT · what the client receives.

## Data
Real public sources read by data.ts: Hyperliquid, Coingecko, Fear & greed, Blockchain. No invented numbers: every figure comes from the source at the time of the run.

## What I changed from the starter
The first version was built in the Elyra Builder Studio from my own description.
- test.ts: Add edge cases to test.ts: an unknown asset, missing data and a source that does not answer. Check that the agent answers clearly instead of crashing.
- data.ts: Add a second, independent data source to data.ts for the main number the method uses, and flag the result when the two sources disagree by more than 2%.
- data.ts: Add a second, independent data source to data.ts for the main number the method uses, and flag the result when the two sources disagree by more than 2%.
- report.ts: Make report.ts start with a one-line verdict, then a small table of the key numbers, then each piece of evidence with its source and time.
- test.ts: Add edge cases to test.ts: an unknown asset, missing data and a source that does not answer. Check that the agent answers clearly instead of crashing.
- method.ts: Add a confidence score from 0 to 100 to method.ts: it grows when the signals agree and drops when data is missing or they disagree. Show why in the findings.
- data.ts: Add a second, independent data source to data.ts for the main number the method uses, and flag the result when the two sources disagree by more than 2%.
- data.ts: Make data.ts robust: retry a failed request twice, give up after 10 seconds, and keep answers in memory for 5 minutes so the agent never asks twice for the same thing.
- test.ts: Add edge cases to test.ts: an unknown asset, missing data and a source that does not answer. Check that the agent answers clearly instead of crashing.
- data.ts: Add a second, independent data source to data.ts for the main number the method uses, and flag the result when the two sources disagree by more than 2%.
- report.ts: Make report.ts start with a one-line verdict, then a small table of the key numbers, then each piece of evidence with its source and time.

## Limits
It works only on public data and gives no financial advice. Next: improve it from its first client jobs.
