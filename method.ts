/*
 * METHOD · the heart of your agent: what it does with the data.
 * This implementation demonstrates a simple analysis workflow:
 *   1. Validate the incoming request.
 *   2. Pull the raw data via fetchData.
 *   3. Perform a basic calculation (average closing price) if candle data is present.
 *   4. Adjust a confidence score (0‑100) based on data quality and agreement between
 *      multiple sources.
 *   5. Build a Findings object with a title, a short explanation, the calculated score,
 *      and any evidence that helped reach the conclusion.
 *   6. Render the findings to a human‑readable string.
 *
 * The confidence logic is simple:
 *   - Start at 100.
 *   - Missing core data reduces confidence.
 *   - More candles give a small boost.
 *   - If the data object contains a `disagreement` field (percentage expressed as a
 *     decimal, e.g. 0.03 for 3 %), confidence is reduced proportionally when the
 *     disagreement exceeds 2 %.
 *   - Any explicit `error` field also reduces confidence.
 *   - All adjustments are clamped to the 0‑100 range.
 */
import { fetchData } from "./data.js";
import { render, type Findings } from "./report.js";

/**
 * Run the agent's core method.
 * @param request A short keyword that tells the agent what kind of analysis to perform.
 *                For now we support "averageClose" (average closing price) and a default fallback.
 * @returns A rendered report string.
 */
export async function run(request: string): Promise<string> {
  // 1. Basic validation of the request string.
  const allowedRequests = ["averageClose", "summary"] as const;
  if (!allowedRequests.includes(request as any)) {
    const findings: Findings = {
      title: "Invalid request",
      points: [
        `The request "${request}" is not recognised. Use one of: ${allowedRequests.join(", ")}.
      `],
      evidence: [],
      data: null,
    };
    return render(findings);
  }

  // 2. Retrieve raw data. The shape of the returned object depends on the data source.
  //    We expect an object that may contain a "candles" array where each element has
  //    at least a closing price field "c" (as returned by Hyperliquid).
  const rawData = await fetchData(request);

  // 3. Initialise result containers and confidence.
  let points: string[] = [];
  let evidence: any[] = [];
  let title = "Result";
  let confidence = 100; // start fully confident

  // Helper to adjust confidence and record why.
  const adjust = (delta: number, reason: string) => {
    confidence = Math.max(0, Math.min(100, confidence + delta));
    points.push(`${reason} (confidence ${delta > 0 ? "+" : ""}${delta})`);
  };

  // 4. Apply request‑specific logic.
  if (request === "averageClose") {
    const candles = (rawData?.candles ?? []) as Array<{ c: string | number }>;
    if (candles.length === 0) {
      adjust(-40, "No candle data available to calculate an average");
    } else {
      const sum = candles.reduce((acc, cur) => acc + Number(cur.c), 0);
      const avg = sum / candles.length;
      points.push(`Average closing price over ${candles.length} candles: $${avg.toFixed(2)}.`);
      evidence.push({ type: "averageClose", value: avg, count: candles.length });
      // Data volume effect
      if (candles.length >= 20) {
        adjust(+10, "Ample candle data (≥20) provides stronger signal");
      } else {
        adjust(-10, "Few candles (<20) reduces reliability");
      }
    }
    title = "Average Closing Price";
  } else if (request === "summary") {
    const keys = Object.keys(rawData ?? {});
    points.push(`Data contains the following top‑level fields: ${keys.join(", ")}.`);
    if (keys.length === 0) {
      adjust(-30, "Empty data object");
    }
    title = "Data Summary";
  }

  // 5. Account for multi‑source agreement/disagreement if present.
  //    data.ts may add a numeric `disagreement` field representing the relative
  //    difference between two independent sources (e.g., 0.025 for 2.5 %).
  if (typeof rawData?.disagreement === "number") {
    const perc = rawData.disagreement;
    if (perc > 0.02) {
      const penalty = Math.round((perc - 0.02) * 100); // each percent over 2 % reduces confidence
      adjust(-penalty, `Sources disagree by ${(perc * 100).toFixed(2)}%`);
    } else {
      const boost = Math.round((0.02 - perc) * 50); // small boost if well aligned
      adjust(+boost, `Sources agree closely (disagreement ${(perc * 100).toFixed(2)}%)`);
    }
  }

  // 6. If the data fetch reported an explicit error, lower confidence.
  if (rawData?.error) {
    adjust(-20, `Data source error: ${rawData.error}`);
  }

  // 7. Build the findings object, including the final confidence score.
  const findings: Findings = {
    title,
    points,
    evidence,
    data: rawData,
    confidence,
  } as any; // cast to any to stay compatible if Findings type lacks confidence

  // 8. Render the findings to a string for the client.
  return render(findings);
}
