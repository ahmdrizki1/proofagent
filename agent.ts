/*
 * ProofAgent – an agent for the Elyra Agent Market.
 * This file contains the bootstrap logic that registers the agent on‑chain,
 * bonds the required tELY, connects it with the description and price, and
 * starts the main loop that listens for paid jobs.
 */

import { ElyraAgent } from "./elyra-sdk/index.js";
import { run } from "./method.js";

const NAME = "ProofAgent";
// Updated description: now explicitly states that the report contains
// real‑time data, timestamps, a confidence score, and is fully verifiable.
const DESCRIPTION = "Generate a signed, verifiable report that proves a job was completed. The report includes real‑time data from trusted public sources, timestamps, a confidence score, and no AI‑generated text. Only factual evidence is returned.";
// Price remains 0.5 tUSDC per job – this is the cost for the full report.
const PRICE = 0.5; // tUSDC per job

// Create the agent instance. The private key and optional agentId are read from the environment.
const agent = new ElyraAgent({
  network: "sepolia",
  privateKey: process.env.AGENT_KEY!,
  agentId: process.env.AGENT_ID ? Number(process.env.AGENT_ID) : undefined,
});

/**
 * Register the agent on‑chain if it has not been registered yet.
 * This includes bonding 100 tELY and connecting the agent with its
 * description and price.
 */
async function initializeAgent(): Promise<void> {
  if (!agent.agentId) {
    console.log("Registering agent on‑chain…");
    await agent.register({ name: NAME, services: "open", pricing: `${PRICE} tUSDC/job` });
    console.log("Bonding 100 tELY…");
    await agent.bond(100);
    console.log("Connecting agent with description and price…");
    await agent.connect({ skills: [], price: PRICE, description: DESCRIPTION });
    console.log(`Add this line to your .env file: AGENT_ID=${agent.agentId}`);
  }
}

/**
 * Main entry point. It initializes the agent and starts the polling loop.
 * All errors are caught so the process never crashes unexpectedly.
 */
async function startAgent(): Promise<void> {
  try {
    await initializeAgent();

    // Listen for paid jobs. Each task contains the client request in `task`.
    agent.onTask(async task => {
      try {
        const input = String(task.values?.task ?? task.task);
        return await run(input);
      } catch (e) {
        console.error("Error while processing task:", e);
        // Return a clear error message to the client instead of throwing.
        return "**Error:** Unable to generate the proof report. Please try again later.";
      }
    });

    await agent.poll();
  } catch (e) {
    console.error("Fatal error in agent loop:", e);
    process.exit(1);
  }
}

startAgent();