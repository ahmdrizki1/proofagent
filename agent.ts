/*
 * AGENT · entry point for the Elyra Agent Market arena.
 * This file exposes a simple CLI that can be used to test the agent
 * manually or by the arena harness. It forwards the request string
 * to the core method and prints the rendered report.
 */
import { run } from "./method.js";

/**
 * Execute the agent with a request taken from the command line.
 * Usage: node agent.js <request>
 * Example: node agent.js averageClose
 */
async function main() {
  const args = process.argv.slice(2);
  if (args.length === 0) {
    console.error("Please provide a request string, e.g. 'averageClose' or 'summary'.");
    process.exit(1);
  }
  const request = args[0];
  try {
    const report = await run(request);
    console.log(report);
  } catch (err) {
    console.error("Agent execution failed:", err);
    process.exit(1);
  }
}

// Run only when this file is executed directly, not when imported.
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { main };
