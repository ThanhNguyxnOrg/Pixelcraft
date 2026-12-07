/**
 * Northgrid Demand — Linear SVG Scale & Tabular Telemetry (TypeScript)
 * Uses true zero-baseline linear scaling, explicit units (MW), direct end labels,
 * and a synchronized accessible data table rather than decorative gradients.
 */

export interface GridSample {
  hourUtc: string;
  demandMw: number;
  windMw: number;
  hydroMw: number;
}

export interface LinearScale {
  yFor: (valueMw: number) => number;
  ticks: number[];
}

export function createLinearMwScale(
  maxMw: number,
  heightPx: number,
  padTop = 16,
  padBottom = 24,
): LinearScale {
  const safeMax = Math.max(100, Math.ceil(maxMw / 500) * 500);
  const plotHeight = heightPx - padTop - padBottom;
  const yFor = (valueMw: number) =>
    padTop + plotHeight * (1 - Math.max(0, valueMw) / safeMax);

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => Math.round(safeMax * ratio));
  return { yFor, ticks };
}

export function buildDemandPolyline(
  samples: GridSample[],
  widthPx: number,
  heightPx: number,
  padX = 48,
): string {
  if (samples.length === 0) return "";
  const maxMw = Math.max(...samples.map((s) => s.demandMw));
  const { yFor } = createLinearMwScale(maxMw, heightPx);
  const stepX = (widthPx - padX * 2) / Math.max(1, samples.length - 1);

  return samples
    .map((s, idx) => {
      const x = (padX + idx * stepX).toFixed(1);
      const y = yFor(s.demandMw).toFixed(1);
      return `${x},${y}`;
    })
    .join(" ");
}
