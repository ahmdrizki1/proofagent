/*
 * REPORT · what the client receives.
 * The report is rendered from a Findings object.  The new format
 * starts with a one‑line verdict, followed by a small table of the
 * most important numbers, and finally the evidence list.  Each key
 * number now carries its own evidence so the client can see where the
 * figure comes from.
 */

export interface FindingPoint {
  /** Human readable label, e.g. "BTC price" */
  label: string;
  /** Value formatted as a string, e.g. "$45,000" */
  value: string;
  /** Evidence object that produced this value */
  evidence: any;
}

export interface Findings {
  title: string;
  /** Array of key numbers.  Use the richer FindingPoint type for
   *   detailed evidence; fall back to plain strings for backward
   *   compatibility. */
  points: (FindingPoint | string)[];
  evidence: any[];
  data: any;
  confidence: number; // 0‑100, higher is better
}

export function render(findings: Findings): string {
  const { title, points, evidence, confidence } = findings;

  // Verdict line – keep it short but include confidence
  const verdict = `${title} – Confidence: ${confidence}%`;

  // Build the key‑numbers table.  If a point is a FindingPoint we can
  // show its label, value and a short hint of its source.  If it is a
  // plain string we keep the original behaviour.
  const table = points.length
    ? points
        .map((p) => {
          if (typeof p === "string") return p;
          const src = p.evidence?.source ?? "unknown source";
          const time = p.evidence?.time ? new Date(p.evidence.time).toISOString() : "";
          return `${p.label}: ${p.value}${src ? ` (source: ${src})` : ""}${time ? ` @ ${time}` : ""}`;
        })
        .join("\n")
    : "No key numbers available";

  // Evidence section – list every evidence entry with its source and time.
  const evidenceSection = evidence.length
    ? "\nEvidence:\n" +
      evidence
        .map((e) => {
          const src = e.source ?? "unknown source";
          const time = e.time ? new Date(e.time).toISOString() : "";
          return `- ${src}${time ? ` @ ${time}` : ""}: ${JSON.stringify(e)}`;
        })
        .join("\n")
    : "";

  return verdict + "\n" + table + evidenceSection;
}

// Export render as the default for compatibility with existing imports
export default render;
