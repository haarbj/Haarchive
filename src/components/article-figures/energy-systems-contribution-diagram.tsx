"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";

import { scaleLinear } from "@/components/article-figures/svg-scale";
import { Diagram } from "@/components/ui/diagram";
import { Button } from "@/components/ui/button";

const CHART_WIDTH = 640;
const CHART_HEIGHT = 340;
const PAD_LEFT = 44;
const PAD_RIGHT = 12;
const PAD_TOP = 48;
const PAD_BOTTOM = 56;
const PLOT_WIDTH = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
const PLOT_HEIGHT = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;

// Deliberately a unitless 0-100 "exercise duration" axis, not minutes or any
// other real time unit -- the brief this figure was built from is explicit
// that no fixed time boundary should read as a universal physiological
// rule. Same reasoning for the y-axis: no tick numbers at all, since this
// is a conceptual illustration of each curve's SHAPE (what rises, what
// falls, what dominates when), not digitized data -- same convention as
// GastricEmptyingExplorer's "relative" axis and IntensityDomainsDiagram's
// illustrative lactate curve.
const DURATION_MIN = 0;
const DURATION_MAX = 100;
const xScale = scaleLinear([DURATION_MIN, DURATION_MAX], [PAD_LEFT, PAD_LEFT + PLOT_WIDTH]);
const yScale = scaleLinear([0, 100], [PAD_TOP + PLOT_HEIGHT, PAD_TOP]);

// All three curves start above zero (every system contributes from the
// beginning) and none of them are forced to sum to a fixed total -- a
// stacked-area treatment would read as precise, measured proportions,
// which this figure explicitly is not.
function phosphagenCurve(t: number): number {
  return 90 * Math.exp(-t / 12);
}
function glycolysisCurve(t: number): number {
  return 15 + 45 * Math.exp(-((t - 20) * (t - 20)) / (2 * 25 * 25));
}
function oxidativeCurve(t: number): number {
  return 5 + 95 / (1 + Math.exp(-(t - 35) / 15));
}

const SAMPLE_COUNT = 51;
function curvePath(curve: (t: number) => number): string {
  return Array.from({ length: SAMPLE_COUNT }, (_, i) => {
    const t = DURATION_MIN + i * ((DURATION_MAX - DURATION_MIN) / (SAMPLE_COUNT - 1));
    const x = xScale(t);
    const y = yScale(curve(t));
    return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
}

const SWEEP_DURATION_MS = 1000;
const SWEEP_EASE = "cubic-bezier(0.23, 1, 0.32, 1)"; // emil-design-eng's strong ease-out
const HIDDEN_CLIP = "inset(0 100% 0 0)";
const REVEALED_CLIP = "inset(0 0% 0 0)";

export function EnergySystemsContributionDiagram() {
  const containerRef = useRef<HTMLDivElement>(null);
  const sweepRef = useRef<HTMLDivElement>(null);
  const [reducedMotion] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [hasPlayedOnce, setHasPlayedOnce] = useState(false);

  function reveal() {
    const el = sweepRef.current;
    if (!el) return;
    el.style.transition = `clip-path ${SWEEP_DURATION_MS}ms ${SWEEP_EASE}`;
    el.style.clipPath = REVEALED_CLIP;
  }

  function handleReplay() {
    const el = sweepRef.current;
    if (!el) return;
    el.style.transition = "none";
    el.style.clipPath = HIDDEN_CLIP;
    el.offsetHeight; // eslint-disable-line @typescript-eslint/no-unused-expressions -- force a reflow before re-triggering
    requestAnimationFrame(reveal);
  }

  useEffect(() => {
    if (reducedMotion || hasPlayedOnce) return;
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setHasPlayedOnce(true);
          reveal();
          observer.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reducedMotion, hasPlayedOnce]);

  const staticFallback = reducedMotion;

  return (
    <div ref={containerRef}>
      <Diagram
        aspect="wide"
        alt="A conceptual chart showing how the three energy systems contribute to ATP resynthesis over the course of continuous exercise. All three contribute from the very beginning. The phosphagen system starts particularly high and declines rapidly. Glycolysis contributes early, rises somewhat, and remains relevant before gradually declining. Oxidative (aerobic) metabolism contributes from the beginning, rises steadily, and becomes the dominant source during prolonged exercise. The curves are illustrative, not measured data, and the relative contributions vary with exercise intensity, duration, and training status."
      >
        <div ref={sweepRef} className="h-full w-full" style={{ clipPath: staticFallback ? REVEALED_CLIP : HIDDEN_CLIP }}>
          <svg viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`} className="h-auto w-full" aria-hidden="true">
            <text x={PAD_LEFT} y={22} className="fill-zinc-200 text-[16px] font-semibold dark:fill-zinc-100">
              How the Energy Systems Contribute Over Time
            </text>
            <text x={PAD_LEFT} y={38} className="fill-zinc-500 text-[11px] dark:fill-zinc-400">
              A simplified illustration during continuous exercise at a given workload
            </text>

            <line x1={PAD_LEFT} y1={PAD_TOP} x2={PAD_LEFT} y2={PAD_TOP + PLOT_HEIGHT} strokeWidth="1" className="stroke-zinc-300 dark:stroke-zinc-700" />
            <line x1={PAD_LEFT} y1={PAD_TOP + PLOT_HEIGHT} x2={PAD_LEFT + PLOT_WIDTH} y2={PAD_TOP + PLOT_HEIGHT} strokeWidth="1" className="stroke-zinc-300 dark:stroke-zinc-700" />

            <text
              x={14}
              y={PAD_TOP + PLOT_HEIGHT / 2}
              textAnchor="middle"
              transform={`rotate(-90 14 ${PAD_TOP + PLOT_HEIGHT / 2})`}
              className="fill-zinc-500 text-[11px] dark:fill-zinc-400"
            >
              Relative contribution to ATP resynthesis
            </text>
            <text x={xScale(DURATION_MIN)} y={PAD_TOP + PLOT_HEIGHT + 20} textAnchor="start" className="fill-zinc-500 text-[11px] dark:fill-zinc-400">
              Exercise begins
            </text>
            <text x={xScale((DURATION_MIN + DURATION_MAX) / 2)} y={PAD_TOP + PLOT_HEIGHT + 20} textAnchor="middle" className="fill-zinc-500 text-[11px] dark:fill-zinc-400">
              As exercise continues
            </text>
            <text x={xScale(DURATION_MAX)} y={PAD_TOP + PLOT_HEIGHT + 20} textAnchor="end" className="fill-zinc-500 text-[11px] dark:fill-zinc-400">
              Prolonged exercise
            </text>
            <text x={PAD_LEFT + PLOT_WIDTH / 2} y={CHART_HEIGHT - 20} textAnchor="middle" className="fill-zinc-500 text-[12px] dark:fill-zinc-400">
              Exercise duration
            </text>

            <path d={curvePath(phosphagenCurve)} fill="none" strokeWidth="2.5" className="stroke-[var(--accent-warning)]" strokeLinecap="round" />
            <path d={curvePath(glycolysisCurve)} fill="none" strokeWidth="2.5" className="stroke-[var(--accent-tip)]" strokeLinecap="round" />
            <path d={curvePath(oxidativeCurve)} fill="none" strokeWidth="2.5" className="stroke-[var(--accent-research)]" strokeLinecap="round" />

            <g transform={`translate(${PAD_LEFT}, ${CHART_HEIGHT - 2})`}>
              <line x1="0" y1="-4" x2="16" y2="-4" strokeWidth="2.5" className="stroke-[var(--accent-warning)]" strokeLinecap="round" />
              <text x="20" y="0" className="fill-zinc-400 text-[11px] dark:fill-zinc-500">
                Phosphagen system
              </text>
              <line x1="140" y1="-4" x2="156" y2="-4" strokeWidth="2.5" className="stroke-[var(--accent-tip)]" strokeLinecap="round" />
              <text x="160" y="0" className="fill-zinc-400 text-[11px] dark:fill-zinc-500">
                Glycolysis
              </text>
              <line x1="252" y1="-4" x2="268" y2="-4" strokeWidth="2.5" className="stroke-[var(--accent-research)]" strokeLinecap="round" />
              <text x="272" y="0" className="fill-zinc-400 text-[11px] dark:fill-zinc-500">
                Oxidative metabolism
              </text>
            </g>
          </svg>
        </div>
      </Diagram>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Conceptual illustration, not measured data. Relative contributions vary with exercise intensity, duration,
          training status, and other factors.
        </p>
        {!staticFallback ? (
          <Button type="button" variant="outline" size="md" onClick={handleReplay} aria-label="Replay the energy systems contribution animation">
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
            Replay
          </Button>
        ) : null}
      </div>
    </div>
  );
}
