import { createSignal, For } from "solid-js";

interface FlightChannel {
  id: string;
  label: string;
  value: string;
  unit: string;
  nominal: boolean;
}

/**
 * Vektor Avionics Board — SolidJS Fine-Grained Signals
 * Updates individual telemetry cells without virtual-DOM diffing overhead
 * and preserves accessible text status alongside tabular numeric readings.
 */
export function VektorAvionicsBoard() {
  const [busMode, setBusMode] = createSignal<"primary" | "redundant">("primary");

  const channels = (): FlightChannel[] => [
    { id: "ias", label: "Indicated Airspeed", value: "248", unit: "KT", nominal: true },
    { id: "alt", label: "Pressure Altitude", value: "18,400", unit: "FT", nominal: true },
    { id: "bus", label: "Avionics Bus", value: busMode() === "primary" ? "28.1" : "27.9", unit: "VDC", nominal: true },
    { id: "egt", label: "Exhaust Gas Temp", value: "692", unit: "°C", nominal: true },
  ];

  return (
    <section aria-labelledby="vektor-title">
      <header>
        <h1 id="vektor-title">Vektor Avionics Telemetry</h1>
        <button
          type="button"
          aria-pressed={busMode() === "redundant"}
          onClick={() => setBusMode(busMode() === "primary" ? "redundant" : "primary")}
        >
          Switch to {busMode() === "primary" ? "Redundant" : "Primary"} Bus
        </button>
      </header>
      <dl>
        <For each={channels()}>
          {(ch) => (
            <div>
              <dt>{ch.label}</dt>
              <dd>
                <span>{ch.value}</span> <span>{ch.unit}</span> · {ch.nominal ? "Nominal" : "Caution"}
              </dd>
            </div>
          )}
        </For>
      </dl>
    </section>
  );
}
