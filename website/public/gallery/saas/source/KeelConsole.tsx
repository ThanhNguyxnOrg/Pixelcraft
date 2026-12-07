"use client";

import { useMemo, useState } from "react";

type RegionStatus = "healthy" | "degraded";

interface EdgeRegion {
  code: string;
  city: string;
  p95Ms: number;
  rps: number;
  status: RegionStatus;
}

const REGIONS: EdgeRegion[] = [
  { code: "iad1", city: "Ashburn, US", p95Ms: 18, rps: 14280, status: "healthy" },
  { code: "sfo1", city: "San Francisco, US", p95Ms: 21, rps: 11940, status: "healthy" },
  { code: "fra1", city: "Frankfurt, DE", p95Ms: 24, rps: 9810, status: "healthy" },
  { code: "hnd1", city: "Tokyo, JP", p95Ms: 49, rps: 6320, status: "degraded" },
];

/**
 * Keel Edge Console — Next.js 15 App Router + React 19
 * Hairline telemetry ledger with tabular figures, accessible status text,
 * and keyboard-safe region filtering.
 */
export function KeelConsole() {
  const [filter, setFilter] = useState<"all" | RegionStatus>("all");

  const visible = useMemo(
    () => (filter === "all" ? REGIONS : REGIONS.filter((r) => r.status === filter)),
    [filter],
  );

  return (
    <section aria-labelledby="keel-heading" className="keel-console">
      <header className="keel-header">
        <div>
          <p className="keel-kicker">EDGE POP TELEMETRY · US / EU / APAC</p>
          <h1 id="keel-heading">Keel Edge Console</h1>
        </div>
        <div role="group" aria-label="Filter regions by health">
          {(["all", "healthy", "degraded"] as const).map((next) => (
            <button
              key={next}
              type="button"
              aria-pressed={filter === next}
              onClick={() => setFilter(next)}
            >
              {next}
            </button>
          ))}
        </div>
      </header>

      <table className="keel-table">
        <thead>
          <tr>
            <th scope="col">POP</th>
            <th scope="col">Location</th>
            <th scope="col">p95 Latency</th>
            <th scope="col">Throughput</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {visible.map((r) => (
            <tr key={r.code}>
              <td><code>{r.code}</code></td>
              <td>{r.city}</td>
              <td className="tabular">{r.p95Ms} ms</td>
              <td className="tabular">{r.rps.toLocaleString("en-US")} req/s</td>
              <td>{r.status === "healthy" ? "Healthy" : "Degraded · Elevated p95"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
