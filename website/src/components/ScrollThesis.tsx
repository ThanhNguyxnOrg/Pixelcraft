import { useEffect, useRef, useState } from "react";
import logoUrl from "../assets/pixelcraft-logo-256.png";
import { THESIS } from "../data";
import { gsap, ScrollTrigger, useGSAP } from "../lib/gsap";
import { EvidenceStamp, PixelLabel, useMotionPause } from "./pixel";

type SampledPixel = {
  // Normalized grid coords [-0.5, 0.5]
  nx: number;
  ny: number;
  // Blueprint quantized coords
  bx: number;
  by: number;
  // Cluster assignment (0..3) for divergence beat
  cluster: number;
  // Deterministic offset inside cluster
  cx: number;
  cy: number;
  r: number;
  g: number;
  b: number;
};

const STEP_META = [
  {
    resLabel: "001 × 001 px",
    code: "BEAT 01 · CONVENTIONAL MEAN",
    stat: "p(template) = 0.85",
  },
  {
    resLabel: "004 × 004 px",
    code: "BEAT 02 · PLAN & STRUCTURE",
    stat: "facts classified · thresholds locked",
  },
  {
    resLabel: "016 × 016 px",
    code: "BEAT 03 · 4-AXIS DIVERGENCE",
    stat: "3 priors dimmed · 0.10 locked",
  },
  {
    resLabel: "512 × 512 px",
    code: "BEAT 04 · VERIFIED CRAFT",
    stat: "slop-scan: 0 · rendered PASS",
  },
] as const;

const CLUSTER_CENTERS = [
  { x: -0.26, y: -0.16, won: false },
  { x: 0.28, y: -0.16, won: false },
  { x: 0.28, y: 0.22, won: false },
  { x: -0.02, y: 0.04, won: true },
];

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function clamp01(v: number) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function ScrollThesis() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pixelsRef = useRef<SampledPixel[]>([]);
  const avgColorRef = useRef<[number, number, number]>([116, 138, 178]);
  const progressRef = useRef(0);
  const { paused } = useMotionPause();
  const [active, setActive] = useState(0);
  const [resReadout, setResReadout] = useState(1);

  const drawFrame = (progress: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(rect.width * dpr);
    const h = Math.round(rect.height * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    const cw = rect.width;
    const ch = rect.height;
    ctx.clearRect(0, 0, cw, ch);

    const cx = cw * 0.61;
    const cy = ch * 0.5;
    const size = Math.min(cw * 0.44, ch * 0.6);

    // Phase weights derived continuously from scroll progress [0..1]
    const toGrid = smoothstep(0.08, 0.34, progress);
    const toDiverge = smoothstep(0.38, 0.64, progress);
    const toFinal = smoothstep(0.68, 0.94, progress);

    // 1. Calibrated optical drafting grid & registration marks
    const baseGridAlpha = lerp(
      0.09,
      0.22,
      Math.sin(clamp01(progress) * Math.PI),
    );
    const step = Math.max(28, Math.round(size / 11));
    ctx.strokeStyle = `rgba(138, 218, 203, ${baseGridAlpha.toFixed(3)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = cx % step; x < cw; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, ch);
    }
    for (let y = cy % step; y < ch; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(cw, y);
    }
    ctx.stroke();

    // Optical axis crosshair with calibrated tick marks
    const axisAlpha = lerp(0.22, 0.38, Math.sin(clamp01(progress) * Math.PI));
    ctx.strokeStyle = `rgba(185, 239, 210, ${axisAlpha.toFixed(3)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.78, cy);
    ctx.lineTo(cx + size * 0.78, cy);
    ctx.moveTo(cx, cy - size * 0.64);
    ctx.lineTo(cx, cy + size * 0.64);
    ctx.stroke();

    // Corner registration brackets around the specimen frame
    const frameHalf = size * lerp(0.56, 0.54, toFinal);
    const arm = 16;
    ctx.strokeStyle = `rgba(185, 239, 210, ${(0.28 + toFinal * 0.35).toFixed(3)})`;
    ctx.lineWidth = 1.25;
    const corners: [number, number, number, number][] = [
      [cx - frameHalf, cy - frameHalf, 1, 1],
      [cx + frameHalf, cy - frameHalf, -1, 1],
      [cx - frameHalf, cy + frameHalf, 1, -1],
      [cx + frameHalf, cy + frameHalf, -1, -1],
    ];
    for (const [bx, by, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(bx + dx * arm, by);
      ctx.lineTo(bx, by);
      ctx.lineTo(bx, by + dy * arm);
      ctx.stroke();
    }

    // 2. Beat 1: Precision "AI Average" wireframe specimen (centered hero + 2 CTAs + 3 cards + collapsed bell curve)
    const meanAlpha = clamp01(1 - toGrid * 1.25);
    if (meanAlpha > 0.01) {
      const [ar, ag, ab] = avgColorRef.current;
      const wfW = size * 0.96;
      const wfH = size * 0.76;
      const wfX = cx - wfW / 2;
      const wfY = cy - wfH / 2;

      // Outer wireframe viewport card (crisp hairline, zero muddy glow)
      ctx.fillStyle = `rgba(12, 20, 30, ${(meanAlpha * 0.88).toFixed(3)})`;
      ctx.fillRect(wfX, wfY, wfW, wfH);
      ctx.strokeStyle = `rgba(176, 193, 198, ${(meanAlpha * 0.34).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.strokeRect(wfX, wfY, wfW, wfH);

      // Wireframe top browser chrome bar
      const chromeH = 22;
      ctx.beginPath();
      ctx.moveTo(wfX, wfY + chromeH);
      ctx.lineTo(wfX + wfW, wfY + chromeH);
      ctx.stroke();
      ctx.font = '500 9.5px "IBM Plex Mono", monospace';
      ctx.fillStyle = `rgba(176, 193, 198, ${(meanAlpha * 0.65).toFixed(3)})`;
      ctx.fillText(
        "MODAL DEFAULT · CENTERED HERO + 2 CTAS + 3 CARDS",
        wfX + 12,
        wfY + 14.5,
      );

      // Centered hero wireframe block
      const heroY = wfY + chromeH + wfH * 0.12;
      ctx.fillStyle = `rgba(176, 193, 198, ${(meanAlpha * 0.24).toFixed(3)})`;
      ctx.fillRect(cx - wfW * 0.28, heroY, wfW * 0.56, 12);
      ctx.fillStyle = `rgba(176, 193, 198, ${(meanAlpha * 0.14).toFixed(3)})`;
      ctx.fillRect(cx - wfW * 0.2, heroY + 20, wfW * 0.4, 7);

      // Two centered pill CTAs
      const ctaY = heroY + 38;
      ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, ${(meanAlpha * 0.72).toFixed(3)})`;
      ctx.fillRect(cx - 64, ctaY, 58, 16);
      ctx.strokeStyle = `rgba(176, 193, 198, ${(meanAlpha * 0.38).toFixed(3)})`;
      ctx.strokeRect(cx + 6, ctaY, 58, 16);

      // Three identical Bento cards underneath
      const cardY = ctaY + 32;
      const cardGap = 10;
      const cardPad = 18;
      const cardW = (wfW - cardPad * 2 - cardGap * 2) / 3;
      const cardH = wfY + wfH - cardY - 46;
      for (let i = 0; i < 3; i += 1) {
        const kx = wfX + cardPad + i * (cardW + cardGap);
        ctx.strokeStyle = `rgba(176, 193, 198, ${(meanAlpha * 0.26).toFixed(3)})`;
        ctx.strokeRect(kx, cardY, cardW, cardH);
        ctx.fillStyle = `rgba(176, 193, 198, ${(meanAlpha * 0.12).toFixed(3)})`;
        ctx.fillRect(kx + 10, cardY + 12, cardW * 0.52, 7);
        ctx.fillRect(kx + 10, cardY + 26, cardW * 0.75, 5);
        ctx.fillRect(kx + 10, cardY + 36, cardW * 0.62, 5);
      }

      // Probability collapse bell curve along bottom edge (p = 0.85 spike at mean)
      const curveBaseY = wfY + wfH - 12;
      ctx.strokeStyle = `rgba(185, 239, 210, ${(meanAlpha * 0.75).toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const samples = 48;
      for (let i = 0; i <= samples; i += 1) {
        const t = i / samples;
        const px = wfX + 18 + t * (wfW - 36);
        const d = (t - 0.5) * 7.5;
        const py = curveBaseY - Math.exp(-d * d) * 24;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Calibrated 1px mean swatch loupe at optical center
      const loupe = 42;
      ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, ${(meanAlpha * 0.96).toFixed(3)})`;
      ctx.fillRect(cx - loupe / 2, cy - loupe / 2, loupe, loupe);
      ctx.strokeStyle = `rgba(185, 239, 210, ${(meanAlpha * 0.9).toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(
        cx - loupe / 2 - 4,
        cy - loupe / 2 - 4,
        loupe + 8,
        loupe + 8,
      );
      ctx.font = '600 10px "IBM Plex Mono", monospace';
      ctx.fillStyle = `rgba(185, 239, 210, ${(meanAlpha * 0.92).toFixed(3)})`;
      ctx.fillText(
        `1PX MEAN · RGB(${ar},${ag},${ab})`,
        cx + loupe / 2 + 12,
        cy + 3,
      );
    }

    // 3. Real sampled Pixelcraft logo particles morphing continuously
    const pixels = pixelsRef.current;
    const [ar, ag, ab] = avgColorRef.current;
    const baseCell = Math.max(3, size / 44);
    const sweepX = lerp(-0.7, 0.9, smoothstep(0.82, 1.0, progress));

    if (pixels.length > 0 && toGrid > 0.02) {
      const particleVisibility = clamp01(toGrid * 1.25);
      for (let i = 0; i < pixels.length; i += 1) {
        const p = pixels[i];
        const cluster = CLUSTER_CENTERS[p.cluster];

        // Position 0: collapsed average center
        const x0 = cx + p.bx * size * 0.25;
        const y0 = cy + p.by * size * 0.25;

        // Position 1: 4x4 / 12x12 quantized architectural blueprint
        const x1 = cx + p.bx * size * 1.04;
        const y1 = cy + p.by * size * 1.04;

        // Position 2: 4 divergent orbital clusters (winner slightly larger & centered cleanly)
        const clusterSpread = cluster.won ? 0.27 : 0.18;
        const x2 = cx + (cluster.x + p.cx * clusterSpread) * size * 1.28;
        const y2 = cy + (cluster.y + p.cy * clusterSpread) * size * 1.18;

        // Position 3: razor-sharp final Pixelcraft mark
        const x3 = cx + p.nx * size;
        const y3 = cy + p.ny * size;

        // Continuous piecewise interpolation
        let x = lerp(x0, x1, toGrid);
        let y = lerp(y0, y1, toGrid);
        x = lerp(x, x2, toDiverge);
        y = lerp(y, y2, toDiverge);
        x = lerp(x, x3, toFinal);
        y = lerp(y, y3, toFinal);

        // Cell size shrinks from chunky mosaic blocks to razor-sharp pixels
        const cell = lerp(
          lerp(baseCell * 3.1, baseCell * 1.55, toGrid),
          baseCell * 0.92,
          toFinal,
        );

        // Color transitions from averaged slate -> true mark color; rejected priors desaturate cleanly during Beat 3
        const colorMix = smoothstep(0.2, 0.85, progress);
        let r = Math.round(lerp(ar, p.r, colorMix));
        let g = Math.round(lerp(ag, p.g, colorMix));
        let b = Math.round(lerp(ab, p.b, colorMix));

        const divergeWeight = toDiverge * (1 - toFinal);
        if (!cluster.won && divergeWeight > 0.01) {
          const lum = Math.round(r * 0.299 + g * 0.587 + b * 0.114);
          r = Math.round(lerp(r, lum * 0.88 + 18, divergeWeight * 0.88));
          g = Math.round(lerp(g, lum * 0.96 + 24, divergeWeight * 0.88));
          b = Math.round(lerp(b, lum * 1.04 + 30, divergeWeight * 0.88));
        }

        const divergeDim = !cluster.won ? 1 - divergeWeight * 0.68 : 1;

        // Specular diagonal light sweep on Beat 4 lock-in
        const diag = p.nx * 0.75 + p.ny * 0.65;
        const sweepBoost =
          toFinal > 0.5
            ? Math.max(0, 1 - Math.abs(diag - sweepX) * 5.5) * 0.55 * toFinal
            : 0;

        const alpha = particleVisibility * divergeDim;
        ctx.fillStyle =
          sweepBoost > 0.05
            ? `rgba(${Math.min(255, Math.round(r + 140 * sweepBoost))}, ${Math.min(255, Math.round(g + 160 * sweepBoost))}, ${Math.min(255, Math.round(b + 140 * sweepBoost))}, ${alpha.toFixed(3)})`
            : `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
        ctx.fillRect(x - cell / 2, y - cell / 2, cell, cell);
      }
    }

    // 4. Divergence compass orbit, trajectories & lock-on brackets (only during Beat 3)
    const divergePeak = toDiverge * (1 - toFinal);
    if (divergePeak > 0.08) {
      // Subtle dashed compass orbit linking the 4 directions
      ctx.save();
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = `rgba(138, 218, 203, ${(divergePeak * 0.22).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.41, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.font = '600 10.5px "IBM Plex Mono", monospace';
      ctx.textAlign = "center";
      const labels = [
        "DIR A · p=0.55 · REJECTED",
        "DIR B · p=0.15 · REJECTED",
        "DIR C · p=0.20 · REJECTED",
        "DIR D · p=0.10 · SELECTED",
      ];
      CLUSTER_CENTERS.forEach((c, idx) => {
        const lx = cx + c.x * size * 1.28;
        const ly = cy + c.y * size * 1.18;

        // Trajectory leader from optical origin to cluster center
        ctx.strokeStyle = c.won
          ? `rgba(185, 239, 210, ${(divergePeak * 0.45).toFixed(3)})`
          : `rgba(148, 168, 184, ${(divergePeak * 0.16).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(lx, ly);
        ctx.stroke();

        if (c.won) {
          // 4 delicate mint corner brackets around winning specimen (never a heavy closed box)
          const boxR = size * 0.22;
          const bArm = 14;
          ctx.strokeStyle = `rgba(185, 239, 210, ${(divergePeak * 0.9).toFixed(3)})`;
          ctx.lineWidth = 1.5;
          const bCorners: [number, number, number, number][] = [
            [lx - boxR, ly - boxR, 1, 1],
            [lx + boxR, ly - boxR, -1, 1],
            [lx - boxR, ly + boxR, 1, -1],
            [lx + boxR, ly + boxR, -1, -1],
          ];
          for (const [bx, by, dx, dy] of bCorners) {
            ctx.beginPath();
            ctx.moveTo(bx + dx * bArm, by);
            ctx.lineTo(bx, by);
            ctx.lineTo(bx, by + dy * bArm);
            ctx.stroke();
          }

          // Crisp pill badge above winning direction
          const pillW = 186;
          const pillH = 22;
          const pillY = ly - boxR - 28;
          ctx.fillStyle = `rgba(185, 239, 210, ${(divergePeak * 0.94).toFixed(3)})`;
          ctx.fillRect(lx - pillW / 2, pillY, pillW, pillH);
          ctx.fillStyle = `rgba(8, 15, 23, ${(divergePeak * 0.98).toFixed(3)})`;
          ctx.fillText(labels[idx], lx, pillY + 14.5);
        } else {
          // Subtle diagonal rejection slash + muted centered label
          const rRad = size * 0.13;
          ctx.strokeStyle = `rgba(148, 168, 184, ${(divergePeak * 0.28).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(lx - rRad, ly + rRad);
          ctx.lineTo(lx + rRad, ly - rRad);
          ctx.stroke();

          ctx.fillStyle = `rgba(176, 193, 198, ${(divergePeak * 0.56).toFixed(3)})`;
          ctx.fillText(labels[idx], lx, ly - size * 0.16);
        }
      });
      ctx.textAlign = "start";
    }

    ctx.restore();
  };

  // Sample pixelcraft-logo-256.png once offscreen into live pixel coordinates
  useEffect(() => {
    let alive = true;
    const img = new Image();
    img.src = logoUrl;
    img.onload = () => {
      if (!alive) return;
      const grid = 44;
      const off = document.createElement("canvas");
      off.width = grid;
      off.height = grid;
      const octx = off.getContext("2d");
      if (!octx) return;
      octx.drawImage(img, 0, 0, grid, grid);
      const data = octx.getImageData(0, 0, grid, grid).data;
      const list: SampledPixel[] = [];
      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      for (let y = 0; y < grid; y += 1) {
        for (let x = 0; x < grid; x += 1) {
          const idx = (y * grid + x) * 4;
          const a = data[idx + 3];
          if (a < 80) continue;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          sumR += r;
          sumG += g;
          sumB += b;
          const nx = x / (grid - 1) - 0.5;
          const ny = y / (grid - 1) - 0.5;
          // Quantized 6x6 architectural grid coordinates
          const bx = Math.round(nx * 6) / 6;
          const by = Math.round(ny * 6) / 6;
          // Deterministic cluster split (weighted toward winning cluster 3)
          const hash = (x * 73 + y * 137) % 10;
          const cluster = hash < 2 ? 0 : hash < 4 ? 1 : hash < 6 ? 2 : 3;
          list.push({
            nx,
            ny,
            bx,
            by,
            cluster,
            cx: nx,
            cy: ny,
            r,
            g,
            b,
          });
        }
      }
      if (list.length > 0) {
        avgColorRef.current = [
          Math.round(sumR / list.length),
          Math.round(sumG / list.length),
          Math.round(sumB / list.length),
        ];
      }
      pixelsRef.current = list;
      drawFrame(paused ? 1 : progressRef.current);
    };
    return () => {
      alive = false;
    };
  }, [paused]);

  useGSAP(
    () => {
      if (paused) {
        progressRef.current = 1;
        setActive(3);
        setResReadout(512);
        drawFrame(1);
        return;
      }
      const mm = gsap.matchMedia();
      mm.add(
        "(prefers-reduced-motion: no-preference) and (min-width: 1024px)",
        () => {
          const st = ScrollTrigger.create({
            trigger: stage.current,
            start: "top top",
            end: "+=260%",
            pin: true,
            scrub: 0.45,
            anticipatePin: 1,
            onUpdate: (self) => {
              progressRef.current = self.progress;
              drawFrame(self.progress);
              const idx = Math.min(
                THESIS.length - 1,
                Math.floor(self.progress * THESIS.length),
              );
              setActive(idx);
              const res = Math.round(Math.pow(2, self.progress * 9));
              setResReadout(Math.min(512, Math.max(1, res)));
            },
          });

          gsap.fromTo(
            '[data-thesis="rail"]',
            { scaleX: 0.04 },
            {
              scaleX: 1,
              ease: "none",
              scrollTrigger: {
                trigger: stage.current,
                start: "top top",
                end: "+=260%",
                scrub: 0.45,
              },
            },
          );

          drawFrame(st.progress);
          return () => st.kill();
        },
      );
      return () => mm.revert();
    },
    { scope: root, dependencies: [paused], revertOnUpdate: true },
  );

  const current = THESIS[active];
  const meta = STEP_META[active];

  return (
    <section
      ref={root}
      id="thesis"
      aria-labelledby="thesis-title"
      className="relative overflow-x-clip border-y border-line bg-void"
    >
      {/* Full-bleed desktop scroll-craft pinned canvas stage */}
      <div
        ref={stage}
        className="relative hidden h-[100svh] w-full overflow-hidden lg:block"
      >
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 h-full w-full"
        />

        {/* Subtle editorial vignette scrim so typography stays AAA contrast */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 [background:linear-gradient(90deg,var(--color-void)_0%,color-mix(in_oklab,var(--color-void)_78%,transparent)_34%,transparent_64%)]"
        />

        <div className="relative mx-auto flex h-full max-w-[88rem] flex-col justify-between px-8 pt-24 pb-12">
          {/* Top HUD bar */}
          <div className="flex items-start justify-between gap-8">
            <div>
              <PixelLabel>{meta.code}</PixelLabel>
              <p className="mt-2 font-mono text-[0.75rem] text-ink-faint">
                Scroll to resolve the specimen · {meta.stat}
              </p>
            </div>
            <div className="text-end font-mono tabular">
              <p className="display-wide text-[2rem] leading-none text-action">
                {String(resReadout).padStart(3, "0")}
                <span className="ms-1 text-[0.875rem] text-ink-faint">px</span>
              </p>
              <ol
                aria-label="Thesis chapters"
                className="mt-3 flex items-center justify-end gap-2 text-[0.75rem]"
              >
                {THESIS.map((ch, idx) => (
                  <li
                    key={ch.res}
                    className={`rounded-full border px-2.5 py-0.5 transition-colors duration-200 motion-reduce:transition-none ${
                      idx === active
                        ? "border-action bg-action text-on-action"
                        : "border-white/12 text-ink-faint"
                    }`}
                  >
                    0{idx + 1}
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* Lower-left editorial headline (zero box/card clutter) */}
          <div className="max-w-[34rem]">
            <h2
              id="thesis-title"
              className="display-wide text-[clamp(2.5rem,4.6vw,4.5rem)] leading-[0.94] text-ink"
            >
              {current.title}
            </h2>
            <p className="mt-5 max-w-[44ch] text-[1.0625rem] leading-relaxed text-ink-muted">
              {current.body}
            </p>
            {active === 3 ? (
              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <EvidenceStamp label="rendered" />
                <EvidenceStamp label="static" />
                <span className="font-mono text-[0.75rem] text-action">
                  pixelcraft verify → exit 0
                </span>
              </div>
            ) : null}

            <div
              aria-hidden="true"
              className="mt-8 h-[2px] w-full max-w-[24rem] overflow-hidden rounded-full bg-white/10"
            >
              <div
                data-thesis="rail"
                className="h-full origin-left rounded-full bg-[linear-gradient(90deg,var(--color-glow-cyan),var(--color-action),var(--color-glow-orchid))]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Mobile / reduced-motion editorial stack (no pinned scroll trap) */}
      <div className="mx-auto max-w-[88rem] px-5 py-16 sm:px-8 lg:hidden">
        <PixelLabel>Resolution to verification</PixelLabel>
        <h2 className="mt-4 display-wide text-[clamp(1.85rem,6vw,2.75rem)] leading-[1.02]">
          From one blurred average to verified craft.
        </h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2">
          {THESIS.map((ch, idx) => (
            <li key={ch.res} className="surface rounded-card p-5" data-reveal>
              <p className="font-pixel text-[0.6875rem] text-action uppercase tabular">
                {STEP_META[idx].resLabel}
              </p>
              <h3 className="mt-3 display-wide text-[1.25rem] leading-tight">
                {ch.title}
              </h3>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-muted">
                {ch.body}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
