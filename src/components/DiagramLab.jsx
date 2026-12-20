"use client";

import { useState, useMemo, useRef } from "react";
import {
  Activity,
  Compass,
  Cpu,
  Crosshair,
  RotateCcw,
  X,
} from "lucide-react";
import { RegistrationTicks } from "./BrandMark";
import {
  STEM_PRESETS,
  detectExpressionFromTopic,
  numericalDerivative,
  parseExpression,
  simpsonIntegral,
} from "../lib/mathEval";

const LAB_MODES = [
  { id: "calculus", label: "Function & Calculus", shortLabel: "Calculus", icon: Activity },
  { id: "vectors", label: "2D Vector Lab", shortLabel: "Vectors", icon: Compass },
  { id: "circuits", label: "Circuit / System", shortLabel: "Schematic", icon: Cpu },
];

const DOMAIN_OPTIONS = [
  { id: "sym5", label: "[-5, 5]", min: -5, max: 5 },
  { id: "pos10", label: "[0, 10]", min: 0, max: 10 },
  { id: "sym10", label: "[-10, 10]", min: -10, max: 10 },
];

const SCHEMATIC_SYSTEMS = [
  { id: "rc", label: "RC Charging/Discharging" },
  { id: "network", label: "Series / Parallel Network" },
  { id: "carnot", label: "Carnot Heat Engine" },
];

const CALC_PLOT_BOX = Object.freeze({
  left: 48,
  right: 542,
  top: 18,
  bottom: 232,
  width: 542 - 48,
  height: 232 - 18,
});

const RC_GRAPH_BOX = Object.freeze({
  left: 312,
  right: 536,
  top: 34,
  bottom: 222,
  width: 536 - 312,
  height: 222 - 34,
});

function clamp(val, lo, hi) {
  return Math.min(hi, Math.max(lo, val));
}

function fmtNum(val, digits = 3) {
  if (!Number.isFinite(val)) return "undef";
  const cleaned = Math.abs(val) < 1e-10 ? 0 : val;
  return cleaned.toFixed(digits);
}

function arrowHeadPoints(x1, y1, x2, y2, length = 8.5, halfWidth = 3.8) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 1e-3) return null;
  const ux = dx / len;
  const uy = dy / len;
  const bx = x2 - ux * length;
  const by = y2 - uy * length;
  const px = -uy * halfWidth;
  const py = ux * halfWidth;
  return `${x2.toFixed(2)},${y2.toFixed(2)} ${(bx + px).toFixed(2)},${(by + py).toFixed(2)} ${(bx - px).toFixed(2)},${(by - py).toFixed(2)}`;
}

function BlueprintSvgCorners({ x = 12, y = 10, w = 536, h = 240 }) {
  const r = x + w;
  const b = y + h;
  const s = 6;
  return (
    <g stroke="#B38F5B" strokeWidth="1" fill="none" aria-hidden="true">
      <path d={`M ${x} ${y + s} V ${y} H ${x + s}`} />
      <path d={`M ${r - s} ${y} H ${r} V ${y + s}`} />
      <path d={`M ${x} ${b - s} V ${b} H ${x + s}`} />
      <path d={`M ${r - s} ${b} H ${r} V ${b - s}`} />
    </g>
  );
}

function CalculusMode({ topic, initialExpression }) {
  const seed = useMemo(
    () => detectExpressionFromTopic(topic, initialExpression),
    [topic, initialExpression]
  );

  const initialDomainId = seed.expr.includes("exp(-x/1.5)") ? "pos10" : "sym5";

  const [expr, setExpr] = useState(seed.expr);
  const [domainId, setDomainId] = useState(initialDomainId);
  const [paramA, setParamA] = useState(1.5);
  const [paramB, setParamB] = useState(0.5);
  const [paramK, setParamK] = useState(1.5);
  const [showTangent, setShowTangent] = useState(true);
  const [showIntegral, setShowIntegral] = useState(false);
  const [intBounds, setIntBounds] = useState({ x0: 0.5, x1: 3.5 });
  const [probeX, setProbeX] = useState(1.5);

  const svgRef = useRef(null);

  const domain = DOMAIN_OPTIONS.find((d) => d.id === domainId) || DOMAIN_OPTIONS[0];
  const xMin = domain.min;
  const xMax = domain.max;

  const parsed = useMemo(
    () =>
      parseExpression(expr, {
        a: paramA,
        b: paramB,
        k: paramK,
      }),
    [expr, paramA, paramB, paramK]
  );

  const plotBox = CALC_PLOT_BOX;
  const plotW = CALC_PLOT_BOX.width;
  const plotH = CALC_PLOT_BOX.height;

  const sampled = useMemo(() => {
    const count = 240;
    const pts = [];
    let minY = Number.POSITIVE_INFINITY;
    let maxY = Number.NEGATIVE_INFINITY;

    for (let i = 0; i <= count; i += 1) {
      const x = xMin + (i / count) * (xMax - xMin);
      const y = parsed.ok ? parsed.fn(x) : Number.NaN;
      const finite = Number.isFinite(y) && Math.abs(y) < 1e6;
      pts.push({ x, y: finite ? y : Number.NaN });
      if (finite) {
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }

    if (!Number.isFinite(minY) || !Number.isFinite(maxY)) {
      minY = -5;
      maxY = 5;
    } else {
      if (minY > 0 && minY < (maxY - minY) * 0.65) minY = 0;
      if (maxY < 0 && Math.abs(maxY) < (maxY - minY) * 0.65) maxY = 0;
      const span = Math.max(0.8, maxY - minY);
      minY -= span * 0.14;
      maxY += span * 0.14;
    }

    return { pts, yMin: minY, yMax: maxY };
  }, [parsed, xMin, xMax]);

  const { pts, yMin, yMax } = sampled;

  const toSvgX = (x) =>
    CALC_PLOT_BOX.left + ((x - xMin) / (xMax - xMin)) * CALC_PLOT_BOX.width;
  const toSvgY = (y) =>
    CALC_PLOT_BOX.bottom - ((y - yMin) / (yMax - yMin)) * CALC_PLOT_BOX.height;

  const curvePath = useMemo(() => {
    const mapX = (x) =>
      CALC_PLOT_BOX.left + ((x - xMin) / (xMax - xMin)) * CALC_PLOT_BOX.width;
    const mapY = (y) =>
      CALC_PLOT_BOX.bottom - ((y - yMin) / (yMax - yMin)) * CALC_PLOT_BOX.height;

    const cmds = [];
    let penDown = false;
    let prevY = null;
    const jumpThreshold = (yMax - yMin) * 2.2;

    for (let i = 0; i < pts.length; i += 1) {
      const { x, y } = pts[i];
      if (!Number.isFinite(y)) {
        penDown = false;
        prevY = null;
        continue;
      }
      if (penDown && prevY !== null && Math.abs(y - prevY) > jumpThreshold) {
        penDown = false;
      }
      const sx = mapX(x).toFixed(2);
      const sy = clamp(mapY(y), -80, 340).toFixed(2);
      cmds.push(`${penDown ? "L" : "M"} ${sx} ${sy}`);
      penDown = true;
      prevY = y;
    }
    return cmds.join(" ");
  }, [pts, yMin, yMax, xMin, xMax]);

  const clampedX0 = clamp(intBounds.x0, xMin, xMax);
  const clampedX1 = clamp(intBounds.x1, xMin, xMax);

  const integralAreaPath = useMemo(() => {
    if (!showIntegral || !parsed.ok) return "";
    const lo = Math.min(clampedX0, clampedX1);
    const hi = Math.max(clampedX0, clampedX1);
    if (Math.abs(hi - lo) < 1e-6) return "";

    const mapX = (x) =>
      CALC_PLOT_BOX.left + ((x - xMin) / (xMax - xMin)) * CALC_PLOT_BOX.width;
    const mapY = (y) =>
      CALC_PLOT_BOX.bottom - ((y - yMin) / (yMax - yMin)) * CALC_PLOT_BOX.height;

    const baselineY = clamp(mapY(0), CALC_PLOT_BOX.top, CALC_PLOT_BOX.bottom);
    const steps = 96;
    const segments = [`M ${mapX(lo).toFixed(2)} ${baselineY.toFixed(2)}`];

    for (let i = 0; i <= steps; i += 1) {
      const x = lo + (i / steps) * (hi - lo);
      const y = parsed.fn(x);
      const sy = Number.isFinite(y)
        ? clamp(mapY(y), CALC_PLOT_BOX.top - 20, CALC_PLOT_BOX.bottom + 20)
        : baselineY;
      segments.push(`L ${mapX(x).toFixed(2)} ${sy.toFixed(2)}`);
    }

    segments.push(`L ${mapX(hi).toFixed(2)} ${baselineY.toFixed(2)} Z`);
    return segments.join(" ");
  }, [showIntegral, parsed, clampedX0, clampedX1, xMin, xMax, yMin, yMax]);

  const integralValue = useMemo(() => {
    if (!showIntegral || !parsed.ok) return Number.NaN;
    return simpsonIntegral(parsed.fn, clampedX0, clampedX1, 80);
  }, [showIntegral, parsed, clampedX0, clampedX1]);

  const activeX = clamp(probeX, xMin, xMax);
  const activeY = parsed.ok ? parsed.fn(activeX) : Number.NaN;
  const activeSlope = parsed.ok ? numericalDerivative(parsed.fn, activeX) : Number.NaN;

  const handlePointerScrub = (event) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (!rect.width) return;
    const svgX = ((event.clientX - rect.left) / rect.width) * 560;
    const ratio = clamp((svgX - plotBox.left) / plotW, 0, 1);
    const nextX = xMin + ratio * (xMax - xMin);
    setProbeX(Number(nextX.toFixed(3)));
  };

  const handleSelectPreset = (preset) => {
    setExpr(preset.expr);
    const matchDomain = DOMAIN_OPTIONS.find(
      (d) => d.min === preset.domain[0] && d.max === preset.domain[1]
    );
    if (matchDomain) {
      setDomainId(matchDomain.id);
      setProbeX(Number(((matchDomain.min + matchDomain.max) * 0.35 + 0.5).toFixed(2)));
    }
  };

  const handleReset = () => {
    setExpr(seed.expr);
    setParamA(1.5);
    setParamB(0.5);
    setParamK(1.5);
    setProbeX(1.5);
    setIntBounds({ x0: 0.5, x1: 3.5 });
  };

  const xTicks = 8;
  const yTicks = 5;
  const zeroXInView = xMin <= 0 && xMax >= 0;
  const zeroYInView = yMin <= 0 && yMax >= 0;

  // Compute tangent line endpoints across [xMin, xMax]
  let tangentLine = null;
  if (showTangent && Number.isFinite(activeY) && Number.isFinite(activeSlope)) {
    const yAtLeft = activeY + activeSlope * (xMin - activeX);
    const yAtRight = activeY + activeSlope * (xMax - activeX);
    tangentLine = {
      x1: toSvgX(xMin),
      y1: toSvgY(yAtLeft),
      x2: toSvgX(xMax),
      y2: toSvgY(yAtRight),
    };
  }

  const probeSvgX = toSvgX(activeX);
  const probeSvgY = Number.isFinite(activeY) ? toSvgY(activeY) : null;

  return (
    <div className="space-y-3.5">
      {/* Expression bar & STEM presets */}
      <div className="flex flex-col gap-2.5 rounded-[10px] border border-border bg-surface-subtle p-3">
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor="oris-diagram-expr"
            className="font-mono text-[11px] font-semibold tracking-[0.06em] text-accent"
          >
            f(x) =
          </label>
          <input
            id="oris-diagram-expr"
            type="text"
            value={expr}
            onChange={(e) => setExpr(e.target.value)}
            spellCheck={false}
            autoComplete="off"
            placeholder="sin(a*x)*exp(-0.2*x)"
            className="min-w-[200px] flex-1 rounded-[8px] border border-border bg-surface px-3 py-1.5 font-mono text-xs text-ink focus:border-accent"
          />

          <div className="flex items-center gap-1" role="group" aria-label="X domain range">
            {DOMAIN_OPTIONS.map((opt) => {
              const active = opt.id === domain.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDomainId(opt.id)}
                  className={`tabular rounded-[7px] border px-2 py-1 font-mono text-[10px] transition-colors motion-reduce:transition-none ${
                    active
                      ? "border-ink bg-ink text-bg"
                      : "border-border bg-surface text-muted hover:border-border-strong hover:text-ink"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleReset}
            title="Reset parameters"
            aria-label="Reset function parameters"
            className="inline-flex items-center gap-1 rounded-[7px] border border-border bg-surface px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.06em] text-muted transition-colors motion-reduce:transition-none hover:border-border-strong hover:text-ink"
          >
            <RotateCcw size={12} />
            <span>Reset</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
              Presets:
            </span>
            {STEM_PRESETS.map((preset) => {
              const active = expr.trim() === preset.expr;
              return (
                <button
                  key={preset.id}
                  type="button"
                  title={preset.expr}
                  onClick={() => handleSelectPreset(preset)}
                  className={`rounded-[6px] border px-2 py-0.5 font-mono text-[10px] transition-colors motion-reduce:transition-none ${
                    active
                      ? "border-accent bg-accent/12 font-semibold text-accent-linen"
                      : "border-border bg-surface text-muted hover:border-border-strong hover:text-ink"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
            {!STEM_PRESETS.some((p) => p.expr === seed.expr) && (
              <button
                type="button"
                onClick={() => setExpr(seed.expr)}
                className={`rounded-[6px] border px-2 py-0.5 font-mono text-[10px] transition-colors motion-reduce:transition-none ${
                  expr.trim() === seed.expr
                    ? "border-accent bg-accent/12 font-semibold text-accent-linen"
                    : "border-border bg-surface text-muted hover:border-border-strong hover:text-ink"
                }`}
              >
                Topic Formula
              </button>
            )}
          </div>

          {!parsed.ok ? (
            <span className="font-mono text-[10px] font-medium text-accent-linen">
              {parsed.error}
            </span>
          ) : (
            <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-muted">
              Scrub plot to inspect (x, f(x), f&apos;(x))
            </span>
          )}
        </div>
      </div>

      {/* Blueprint SVG Viewport */}
      <div className="overflow-hidden rounded-[12px] border border-border bg-surface-subtle">
        <svg
          ref={svgRef}
          viewBox="0 0 560 260"
          role="img"
          aria-label={`Blueprint function plot for ${expr}`}
          onPointerMove={handlePointerScrub}
          onPointerDown={handlePointerScrub}
          className="block h-auto w-full cursor-crosshair select-none touch-none"
        >
          <defs>
            <clipPath id="oris-calculus-plot-clip">
              <rect
                x={plotBox.left}
                y={plotBox.top}
                width={plotW}
                height={plotH}
              />
            </clipPath>
          </defs>

          <rect x="0" y="0" width="560" height="260" fill="#FAF8F4" />
          <rect
            x={plotBox.left}
            y={plotBox.top}
            width={plotW}
            height={plotH}
            fill="#FFFFFF"
            stroke="#E4DFD5"
            strokeWidth="1"
          />

          {/* Hairline coordinate grid */}
          <g stroke="#E4DFD5" strokeWidth="0.75">
            {Array.from({ length: xTicks + 1 }, (_, i) => {
              const gx = plotBox.left + (i / xTicks) * plotW;
              return (
                <line
                  key={`gx-${i}`}
                  x1={gx}
                  y1={plotBox.top}
                  x2={gx}
                  y2={plotBox.bottom}
                />
              );
            })}
            {Array.from({ length: yTicks + 1 }, (_, i) => {
              const gy = plotBox.top + (i / yTicks) * plotH;
              return (
                <line
                  key={`gy-${i}`}
                  x1={plotBox.left}
                  y1={gy}
                  x2={plotBox.right}
                  y2={gy}
                />
              );
            })}
          </g>

          {/* Zero axes */}
          {zeroXInView && (
            <line
              x1={toSvgX(0)}
              y1={plotBox.top}
              x2={toSvgX(0)}
              y2={plotBox.bottom}
              stroke="#CFC7B8"
              strokeWidth="1.15"
            />
          )}
          {zeroYInView && (
            <line
              x1={plotBox.left}
              y1={toSvgY(0)}
              x2={plotBox.right}
              y2={toSvgY(0)}
              stroke="#CFC7B8"
              strokeWidth="1.15"
            />
          )}

          {/* Clipped mathematical layers */}
          <g clipPath="url(#oris-calculus-plot-clip)">
            {/* Definite integral shaded region */}
            {showIntegral && integralAreaPath && (
              <g>
                <path d={integralAreaPath} fill="rgba(143, 107, 54, 0.16)" />
                <line
                  x1={toSvgX(clampedX0)}
                  y1={plotBox.top}
                  x2={toSvgX(clampedX0)}
                  y2={plotBox.bottom}
                  stroke="#8F6B36"
                  strokeWidth="1.1"
                  strokeDasharray="3 3"
                />
                <line
                  x1={toSvgX(clampedX1)}
                  y1={plotBox.top}
                  x2={toSvgX(clampedX1)}
                  y2={plotBox.bottom}
                  stroke="#8F6B36"
                  strokeWidth="1.1"
                  strokeDasharray="3 3"
                />
              </g>
            )}

            {/* Primary function curve */}
            {parsed.ok && curvePath && (
              <path
                d={curvePath}
                fill="none"
                stroke="#18181B"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Dashed brass tangent line */}
            {tangentLine && (
              <line
                x1={tangentLine.x1}
                y1={tangentLine.y1}
                x2={tangentLine.x2}
                y2={tangentLine.y2}
                stroke="#8F6B36"
                strokeWidth="1.45"
                strokeDasharray="5 3"
              />
            )}

            {/* Pointer scrub crosshair */}
            <line
              x1={probeSvgX}
              y1={plotBox.top}
              x2={probeSvgX}
              y2={plotBox.bottom}
              stroke="#B38F5B"
              strokeWidth="0.9"
              strokeDasharray="2.5 2.5"
            />
            {probeSvgY !== null &&
              probeSvgY >= plotBox.top - 4 &&
              probeSvgY <= plotBox.bottom + 4 && (
                <>
                  <line
                    x1={plotBox.left}
                    y1={probeSvgY}
                    x2={plotBox.right}
                    y2={probeSvgY}
                    stroke="#B38F5B"
                    strokeWidth="0.9"
                    strokeDasharray="2.5 2.5"
                  />
                  <circle
                    cx={probeSvgX}
                    cy={probeSvgY}
                    r="5.5"
                    fill="none"
                    stroke="#8F6B36"
                    strokeWidth="1.1"
                  />
                  <circle cx={probeSvgX} cy={probeSvgY} r="3" fill="#18181B" />
                </>
              )}
          </g>

          {/* Axis numeric tick labels */}
          <g
            fill="#5E5A52"
            fontFamily="JetBrains Mono, ui-monospace, monospace"
            fontSize="9"
          >
            {Array.from({ length: xTicks + 1 }, (_, i) => {
              if (i % 2 !== 0) return null;
              const val = xMin + (i / xTicks) * (xMax - xMin);
              const gx = plotBox.left + (i / xTicks) * plotW;
              return (
                <text
                  key={`xl-${i}`}
                  x={gx}
                  y={plotBox.bottom + 14}
                  textAnchor="middle"
                >
                  {fmtNum(val, 1)}
                </text>
              );
            })}
            {Array.from({ length: yTicks + 1 }, (_, i) => {
              const val = yMax - (i / yTicks) * (yMax - yMin);
              const gy = plotBox.top + (i / yTicks) * plotH;
              return (
                <text
                  key={`yl-${i}`}
                  x={plotBox.left - 6}
                  y={gy + 3}
                  textAnchor="end"
                >
                  {fmtNum(val, 1)}
                </text>
              );
            })}
          </g>

          <BlueprintSvgCorners
            x={plotBox.left}
            y={plotBox.top}
            w={plotW}
            h={plotH}
          />
        </svg>

        {/* Live Tabular Crosshair Telemetry Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface px-3.5 py-2 font-mono text-[11px]">
          <div className="tabular flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1.5 text-ink">
              <Crosshair size={12} className="text-accent" />
              <span className="text-muted">x =</span>
              <strong>{fmtNum(activeX, 3)}</strong>
            </span>
            <span className="text-ink">
              <span className="text-muted">f(x) =</span>{" "}
              <strong>{fmtNum(activeY, 4)}</strong>
            </span>
            <span className="text-accent-linen">
              <span className="text-muted">f&apos;(x) =</span>{" "}
              <strong>{fmtNum(activeSlope, 4)}</strong>
            </span>
          </div>

          {showIntegral && (
            <div className="tabular text-accent-linen">
              <span className="text-muted">
                ∫[{fmtNum(clampedX0, 2)}, {fmtNum(clampedX1, 2)}] f(x)dx =
              </span>{" "}
              <strong>{fmtNum(integralValue, 4)}</strong>
            </div>
          )}
        </div>
      </div>

      {/* Controls: Parameter Sliders + Calculus Layer Toggles */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="space-y-2 rounded-[10px] border border-border bg-surface-subtle p-3">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">
            Parameters (a, b, k)
          </div>
          {[
            { id: "a", label: "a", val: paramA, set: setParamA, min: -5, max: 5 },
            { id: "b", label: "b", val: paramB, set: setParamB, min: -5, max: 5 },
            { id: "k", label: "k", val: paramK, set: setParamK, min: -5, max: 5 },
          ].map((p) => (
            <label key={p.id} className="flex items-center gap-2.5 text-xs">
              <span className="w-5 font-mono font-semibold text-ink">{p.label}</span>
              <input
                type="range"
                min={p.min}
                max={p.max}
                step="0.1"
                value={p.val}
                onChange={(e) => p.set(Number(e.target.value))}
                className="h-1.5 flex-1 cursor-pointer accent-[#8F6B36]"
              />
              <span className="tabular w-12 text-right font-mono text-[11px] text-ink">
                {fmtNum(p.val, 1)}
              </span>
            </label>
          ))}
        </div>

        <div className="space-y-2.5 rounded-[10px] border border-border bg-surface-subtle p-3">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">
            Calculus Overlays
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={showTangent}
              onClick={() => setShowTangent((v) => !v)}
              className={`rounded-[8px] border px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors motion-reduce:transition-none ${
                showTangent
                  ? "border-accent bg-accent/12 text-accent-linen"
                  : "border-border bg-surface text-muted hover:text-ink"
              }`}
            >
              Tangent f&apos;(x)
            </button>

            <button
              type="button"
              aria-pressed={showIntegral}
              onClick={() => setShowIntegral((v) => !v)}
              className={`rounded-[8px] border px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors motion-reduce:transition-none ${
                showIntegral
                  ? "border-accent bg-accent/12 text-accent-linen"
                  : "border-border bg-surface text-muted hover:text-ink"
              }`}
            >
              Area Integral [x0, x1]
            </button>
          </div>

          {showIntegral ? (
            <div className="space-y-1.5 pt-0.5">
              <label className="flex items-center gap-2 text-xs">
                <span className="w-7 font-mono text-[11px] font-semibold text-muted">
                  x0
                </span>
                <input
                  type="range"
                  min={xMin}
                  max={xMax}
                  step="0.1"
                  value={clampedX0}
                  onChange={(e) =>
                    setIntBounds((prev) => ({ ...prev, x0: Number(e.target.value) }))
                  }
                  className="h-1.5 flex-1 cursor-pointer accent-[#8F6B36]"
                />
                <span className="tabular w-12 text-right font-mono text-[11px] text-ink">
                  {fmtNum(clampedX0, 2)}
                </span>
              </label>
              <label className="flex items-center gap-2 text-xs">
                <span className="w-7 font-mono text-[11px] font-semibold text-muted">
                  x1
                </span>
                <input
                  type="range"
                  min={xMin}
                  max={xMax}
                  step="0.1"
                  value={clampedX1}
                  onChange={(e) =>
                    setIntBounds((prev) => ({ ...prev, x1: Number(e.target.value) }))
                  }
                  className="h-1.5 flex-1 cursor-pointer accent-[#8F6B36]"
                />
                <span className="tabular w-12 text-right font-mono text-[11px] text-ink">
                  {fmtNum(clampedX1, 2)}
                </span>
              </label>
            </div>
          ) : (
            <label className="flex items-center gap-2 pt-1 text-xs">
              <span className="w-12 font-mono text-[11px] text-muted">Probe x</span>
              <input
                type="range"
                min={xMin}
                max={xMax}
                step="0.05"
                value={activeX}
                onChange={(e) => setProbeX(Number(e.target.value))}
                className="h-1.5 flex-1 cursor-pointer accent-[#18181B]"
              />
              <span className="tabular w-12 text-right font-mono text-[11px] text-ink">
                {fmtNum(activeX, 2)}
              </span>
            </label>
          )}
        </div>
      </div>
    </div>
  );
}

function VectorLabMode() {
  const [magA, setMagA] = useState(5.5);
  const [angA, setAngA] = useState(28);
  const [magB, setMagB] = useState(4.2);
  const [angB, setAngB] = useState(112);
  const [cursorPt, setCursorPt] = useState(null);
  const svgRef = useRef(null);

  const radA = (angA * Math.PI) / 180;
  const radB = (angB * Math.PI) / 180;

  const ax = magA * Math.cos(radA);
  const ay = magA * Math.sin(radA);
  const bx = magB * Math.cos(radB);
  const by = magB * Math.sin(radB);
  const rx = ax + bx;
  const ry = ay + by;

  const magR = Math.hypot(rx, ry);
  const angR = magR > 1e-9 ? (Math.atan2(ry, rx) * 180) / Math.PI : 0;
  const dotAB = ax * bx + ay * by;
  const crossMagAB = Math.abs(ax * by - ay * bx);

  const box = { left: 24, right: 536, top: 14, bottom: 246 };
  const cx = 280;
  const cy = 130;

  // Isotropic scale so geometric angles remain 1:1 true while fitting large resultants
  const maxExtentY = Math.max(8, Math.abs(ay), Math.abs(by), Math.abs(ry));
  const maxExtentX = Math.max(12, Math.abs(ax), Math.abs(bx), Math.abs(rx));
  const scale = Math.min(102 / maxExtentY, 230 / maxExtentX, 11.5);
  const gridStepUnits = scale < 7.5 ? 2 : 1;

  const toX = (x) => cx + x * scale;
  const toY = (y) => cy - y * scale;

  const handleVectorPointer = (e) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (!rect.width) return;
    const sx = ((e.clientX - rect.left) / rect.width) * 560;
    const sy = ((e.clientY - rect.top) / rect.height) * 260;
    if (sx < box.left || sx > box.right || sy < box.top || sy > box.bottom) {
      setCursorPt(null);
      return;
    }
    setCursorPt({
      x: (sx - cx) / scale,
      y: (cy - sy) / scale,
      sx,
      sy,
    });
  };

  const aEnd = { x: toX(ax), y: toY(ay) };
  const bEnd = { x: toX(bx), y: toY(by) };
  const rEnd = { x: toX(rx), y: toY(ry) };

  const headA = arrowHeadPoints(cx, cy, aEnd.x, aEnd.y, 8, 3.6);
  const headB = arrowHeadPoints(cx, cy, bEnd.x, bEnd.y, 8, 3.6);
  const headR = arrowHeadPoints(cx, cy, rEnd.x, rEnd.y, 9.5, 4.3);

  const xGridIndices = [];
  for (let u = -24; u <= 24; u += gridStepUnits) {
    const gx = toX(u);
    if (gx >= box.left && gx <= box.right) xGridIndices.push({ u, gx });
  }
  const yGridIndices = [];
  for (let u = -20; u <= 20; u += gridStepUnits) {
    const gy = toY(u);
    if (gy >= box.top && gy <= box.bottom) yGridIndices.push({ u, gy });
  }

  return (
    <div className="space-y-3.5">
      <div className="overflow-hidden rounded-[12px] border border-border bg-surface-subtle">
        <svg
          ref={svgRef}
          viewBox="0 0 560 260"
          role="img"
          aria-label="2D Vector addition and projection diagram"
          onPointerMove={handleVectorPointer}
          onPointerLeave={() => setCursorPt(null)}
          className="block h-auto w-full cursor-crosshair select-none touch-none"
        >
          <rect x="0" y="0" width="560" height="260" fill="#FAF8F4" />
          <rect
            x={box.left}
            y={box.top}
            width={box.right - box.left}
            height={box.bottom - box.top}
            fill="#FFFFFF"
            stroke="#E4DFD5"
            strokeWidth="1"
          />

          {/* Isotropic Cartesian hairline grid */}
          <g stroke="#E4DFD5" strokeWidth="0.75">
            {xGridIndices.map(({ u, gx }) => (
              <line key={`vx-${u}`} x1={gx} y1={box.top} x2={gx} y2={box.bottom} />
            ))}
            {yGridIndices.map(({ u, gy }) => (
              <line key={`vy-${u}`} x1={box.left} y1={gy} x2={box.right} y2={gy} />
            ))}
          </g>

          {/* Reference polar circle at r = 5 */}
          <circle
            cx={cx}
            cy={cy}
            r={5 * scale}
            fill="none"
            stroke="#E4DFD5"
            strokeWidth="0.9"
            strokeDasharray="3 3"
          />

          {/* Principal axes */}
          <line
            x1={box.left}
            y1={cy}
            x2={box.right}
            y2={cy}
            stroke="#CFC7B8"
            strokeWidth="1.2"
          />
          <line
            x1={cx}
            y1={box.top}
            x2={cx}
            y2={box.bottom}
            stroke="#CFC7B8"
            strokeWidth="1.2"
          />

          {/* Resultant component projection guides & axis ticks */}
          <g stroke="#8F6B36" strokeWidth="0.95" strokeDasharray="3 3">
            <line x1={rEnd.x} y1={rEnd.y} x2={rEnd.x} y2={cy} />
            <line x1={rEnd.x} y1={rEnd.y} x2={cx} y2={rEnd.y} />
          </g>

          {/* Component projection ticks on axes for A, B, and R */}
          <g strokeWidth="1.6">
            <line x1={aEnd.x} y1={cy - 3.5} x2={aEnd.x} y2={cy + 3.5} stroke="#18181B" />
            <line x1={cx - 3.5} y1={aEnd.y} x2={cx + 3.5} y2={aEnd.y} stroke="#18181B" />
            <line x1={bEnd.x} y1={cy - 3} x2={bEnd.x} y2={cy + 3} stroke="#5E5A52" />
            <line x1={cx - 3} y1={bEnd.y} x2={cx + 3} y2={bEnd.y} stroke="#5E5A52" />
            <line x1={rEnd.x} y1={cy - 4.5} x2={rEnd.x} y2={cy + 4.5} stroke="#8F6B36" />
            <line x1={cx - 4.5} y1={rEnd.y} x2={cx + 4.5} y2={rEnd.y} stroke="#8F6B36" />
          </g>

          {/* Tip-to-tail parallelogram dashed brass construction */}
          <g stroke="#B38F5B" strokeWidth="1.1" strokeDasharray="4 3">
            <line x1={aEnd.x} y1={aEnd.y} x2={rEnd.x} y2={rEnd.y} />
            <line x1={bEnd.x} y1={bEnd.y} x2={rEnd.x} y2={rEnd.y} />
          </g>

          {/* Vector B */}
          <line
            x1={cx}
            y1={cy}
            x2={bEnd.x}
            y2={bEnd.y}
            stroke="#5E5A52"
            strokeWidth="1.65"
            strokeLinecap="round"
          />
          {headB && <polygon points={headB} fill="#5E5A52" />}

          {/* Vector A */}
          <line
            x1={cx}
            y1={cy}
            x2={aEnd.x}
            y2={aEnd.y}
            stroke="#18181B"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          {headA && <polygon points={headA} fill="#18181B" />}

          {/* Resultant Vector R = A + B */}
          <line
            x1={cx}
            y1={cy}
            x2={rEnd.x}
            y2={rEnd.y}
            stroke="#8F6B36"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          {headR && <polygon points={headR} fill="#8F6B36" />}

          {/* Origin brass registration bullseye */}
          <circle cx={cx} cy={cy} r="2.6" fill="#FFFFFF" stroke="#18181B" strokeWidth="1.2" />

          {/* Vector tip labels */}
          <g fontFamily="JetBrains Mono, ui-monospace, monospace" fontSize="9.5" fontWeight="600">
            {magA > 0.2 && (
              <text x={aEnd.x + (ax >= 0 ? 6 : -14)} y={aEnd.y + (ay >= 0 ? -5 : 11)} fill="#18181B">
                A
              </text>
            )}
            {magB > 0.2 && (
              <text x={bEnd.x + (bx >= 0 ? 6 : -14)} y={bEnd.y + (by >= 0 ? -5 : 11)} fill="#5E5A52">
                B
              </text>
            )}
            {magR > 0.2 && (
              <text x={rEnd.x + (rx >= 0 ? 7 : -32)} y={rEnd.y + (ry >= 0 ? -6 : 12)} fill="#8F6B36">
                R=A+B
              </text>
            )}
          </g>

          {/* Optional scrub crosshair */}
          {cursorPt && (
            <g stroke="#B38F5B" strokeWidth="0.8" strokeDasharray="2 2">
              <line x1={cursorPt.sx} y1={box.top} x2={cursorPt.sx} y2={box.bottom} />
              <line x1={box.left} y1={cursorPt.sy} x2={box.right} y2={cursorPt.sy} />
            </g>
          )}

          <BlueprintSvgCorners
            x={box.left}
            y={box.top}
            w={box.right - box.left}
            h={box.bottom - box.top}
          />
        </svg>

        {/* Live Vector Telemetry Readout */}
        <div className="grid grid-cols-2 gap-2 border-t border-border bg-surface px-3.5 py-2.5 font-mono text-[11px] sm:grid-cols-4">
          <div className="tabular">
            <div className="text-[10px] uppercase tracking-[0.06em] text-muted">|R| Mag</div>
            <div className="font-semibold text-accent-linen">
              {fmtNum(magR, 3)} <span className="text-[10px] font-normal text-muted">({fmtNum(rx, 1)}, {fmtNum(ry, 1)})</span>
            </div>
          </div>
          <div className="tabular">
            <div className="text-[10px] uppercase tracking-[0.06em] text-muted">Angle θ_R</div>
            <div className="font-semibold text-ink">{fmtNum(angR, 1)}°</div>
          </div>
          <div className="tabular">
            <div className="text-[10px] uppercase tracking-[0.06em] text-muted">Dot A·B</div>
            <div className="font-semibold text-ink">{fmtNum(dotAB, 3)}</div>
          </div>
          <div className="tabular">
            <div className="text-[10px] uppercase tracking-[0.06em] text-muted">Cross |A×B|</div>
            <div className="font-semibold text-ink">{fmtNum(crossMagAB, 3)}</div>
          </div>
        </div>
      </div>

      {/* Vector A and Vector B Sliders */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="space-y-2 rounded-[10px] border border-border bg-surface-subtle p-3">
          <div className="flex items-center justify-between font-mono text-[10px] font-semibold uppercase tracking-[0.08em]">
            <span className="text-ink">Vector A (Ink)</span>
            <span className="tabular text-muted">
              ({fmtNum(ax, 2)}, {fmtNum(ay, 2)})
            </span>
          </div>
          <label className="flex items-center gap-2.5 text-xs">
            <span className="w-14 font-mono text-[11px] text-muted">|A|</span>
            <input
              type="range"
              min="0"
              max="10"
              step="0.1"
              value={magA}
              onChange={(e) => setMagA(Number(e.target.value))}
              className="h-1.5 flex-1 cursor-pointer accent-[#18181B]"
            />
            <span className="tabular w-12 text-right font-mono text-[11px] text-ink">
              {fmtNum(magA, 1)}
            </span>
          </label>
          <label className="flex items-center gap-2.5 text-xs">
            <span className="w-14 font-mono text-[11px] text-muted">angle°</span>
            <input
              type="range"
              min="-180"
              max="180"
              step="1"
              value={angA}
              onChange={(e) => setAngA(Number(e.target.value))}
              className="h-1.5 flex-1 cursor-pointer accent-[#18181B]"
            />
            <span className="tabular w-12 text-right font-mono text-[11px] text-ink">
              {angA}°
            </span>
          </label>
        </div>

        <div className="space-y-2 rounded-[10px] border border-border bg-surface-subtle p-3">
          <div className="flex items-center justify-between font-mono text-[10px] font-semibold uppercase tracking-[0.08em]">
            <span className="text-muted">Vector B (Graphite)</span>
            <span className="tabular text-muted">
              ({fmtNum(bx, 2)}, {fmtNum(by, 2)})
            </span>
          </div>
          <label className="flex items-center gap-2.5 text-xs">
            <span className="w-14 font-mono text-[11px] text-muted">|B|</span>
            <input
              type="range"
              min="0"
              max="10"
              step="0.1"
              value={magB}
              onChange={(e) => setMagB(Number(e.target.value))}
              className="h-1.5 flex-1 cursor-pointer accent-[#5E5A52]"
            />
            <span className="tabular w-12 text-right font-mono text-[11px] text-ink">
              {fmtNum(magB, 1)}
            </span>
          </label>
          <label className="flex items-center gap-2.5 text-xs">
            <span className="w-14 font-mono text-[11px] text-muted">angle°</span>
            <input
              type="range"
              min="-180"
              max="180"
              step="1"
              value={angB}
              onChange={(e) => setAngB(Number(e.target.value))}
              className="h-1.5 flex-1 cursor-pointer accent-[#5E5A52]"
            />
            <span className="tabular w-12 text-right font-mono text-[11px] text-ink">
              {angB}°
            </span>
          </label>
        </div>
      </div>
    </div>
  );
}

function ResistorSymbol({ x, y, horizontal = true, label = "R" }) {
  if (horizontal) {
    const d = `M ${x} ${y} l 5 -6 l 8 12 l 8 -12 l 8 12 l 8 -12 l 5 6`;
    return (
      <g>
        <path
          d={d}
          fill="none"
          stroke="#18181B"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <text
          x={x + 21}
          y={y - 11}
          textAnchor="middle"
          fill="#18181B"
          fontFamily="JetBrains Mono, ui-monospace, monospace"
          fontSize="9.5"
          fontWeight="600"
        >
          {label}
        </text>
      </g>
    );
  }
  const d = `M ${x} ${y} l 6 5 l -12 8 l 12 8 l -12 8 l 12 8 l -6 5`;
  return (
    <g>
      <path
        d={d}
        fill="none"
        stroke="#18181B"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <text
        x={x + 12}
        y={y + 23}
        fill="#18181B"
        fontFamily="JetBrains Mono, ui-monospace, monospace"
        fontSize="9.5"
        fontWeight="600"
      >
        {label}
      </text>
    </g>
  );
}

function CircuitSchematicMode() {
  const [systemId, setSystemId] = useState("rc");
  const [rcMode, setRcMode] = useState("charge"); // "charge" | "discharge"
  const [topology, setTopology] = useState("series"); // "series" | "parallel"

  // Shared circuit parameters: R in kOhm, C in uF, V in Volts
  const [resKOhm, setResKOhm] = useState(10);
  const [capUF, setCapUF] = useState(47);
  const [voltage, setVoltage] = useState(12);
  const [res2KOhm, setRes2KOhm] = useState(20);

  // Carnot heat engine parameters
  const [tempHot, setTempHot] = useState(650);
  const [tempCold, setTempCold] = useState(300);
  const [heatIn, setHeatIn] = useState(120);

  // RC calculations: R (kOhm) * C (uF) = ms; / 1000 = seconds
  const tauSec = (resKOhm * 1e3 * capUF * 1e-6);
  const tauMs = resKOhm * capUF;
  const iMaxMa = voltage / resKOhm; // V / kOhm = mA
  const vcAtTau =
    rcMode === "charge"
      ? voltage * (1 - Math.exp(-1))
      : voltage * Math.exp(-1);
  const storedEnergyMj = 0.5 * (capUF * 1e-6) * voltage * voltage * 1000;

  // Series / Parallel calculations
  const rEqKOhm =
    topology === "series"
      ? resKOhm + res2KOhm
      : (resKOhm * res2KOhm) / (resKOhm + res2KOhm);
  const iTotalMa = voltage / rEqKOhm;
  const powerMw = voltage * iTotalMa;
  const vDrop1 = topology === "series" ? iTotalMa * resKOhm : voltage;
  const vDrop2 = topology === "series" ? iTotalMa * res2KOhm : voltage;
  const iBranch1 = topology === "parallel" ? voltage / resKOhm : iTotalMa;
  const iBranch2 = topology === "parallel" ? voltage / res2KOhm : iTotalMa;

  // Carnot calculations
  const safeCold = Math.min(tempCold, tempHot - 25);
  const carnotEta = 1 - safeCold / tempHot;
  const workOutKj = carnotEta * heatIn;
  const heatRejectedKj = heatIn - workOutKj;

  // Build RC transient response curve over t in [0, 5*tau]
  const rcGraph = RC_GRAPH_BOX;
  const rcW = RC_GRAPH_BOX.width;
  const rcH = RC_GRAPH_BOX.height;
  const rcPath = useMemo(() => {
    const steps = 80;
    const pts = [];
    for (let i = 0; i <= steps; i += 1) {
      const u = (i / steps) * 5; // t / tau in [0, 5]
      const ratio = rcMode === "charge" ? 1 - Math.exp(-u) : Math.exp(-u);
      const sx = RC_GRAPH_BOX.left + (u / 5) * RC_GRAPH_BOX.width;
      const sy = RC_GRAPH_BOX.bottom - ratio * (RC_GRAPH_BOX.height - 16);
      pts.push(`${i === 0 ? "M" : "L"} ${sx.toFixed(2)} ${sy.toFixed(2)}`);
    }
    return pts.join(" ");
  }, [rcMode]);

  const tauX = rcGraph.left + (1 / 5) * rcW;
  const tauRatio = rcMode === "charge" ? 1 - Math.exp(-1) : Math.exp(-1);
  const tauY = rcGraph.bottom - tauRatio * (rcH - 16);

  return (
    <div className="space-y-3.5">
      {/* System selector bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-border bg-surface-subtle p-2.5">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Schematic system type">
          {SCHEMATIC_SYSTEMS.map((sys) => {
            const active = sys.id === systemId;
            return (
              <button
                key={sys.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSystemId(sys.id)}
                className={`rounded-[7px] border px-2.5 py-1 font-mono text-[10px] font-medium transition-colors motion-reduce:transition-none ${
                  active
                    ? "border-ink bg-ink text-bg"
                    : "border-border bg-surface text-muted hover:border-border-strong hover:text-ink"
                }`}
              >
                {sys.label}
              </button>
            );
          })}
        </div>

        {systemId === "rc" && (
          <div className="flex items-center gap-1">
            {["charge", "discharge"].map((state) => (
              <button
                key={state}
                type="button"
                onClick={() => setRcMode(state)}
                className={`rounded-[7px] border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.06em] transition-colors motion-reduce:transition-none ${
                  rcMode === state
                    ? "border-accent bg-accent/12 font-semibold text-accent-linen"
                    : "border-border bg-surface text-muted hover:text-ink"
                }`}
              >
                {state === "charge" ? "Charging" : "Discharging"}
              </button>
            ))}
          </div>
        )}

        {systemId === "network" && (
          <div className="flex items-center gap-1">
            {["series", "parallel"].map((top) => (
              <button
                key={top}
                type="button"
                onClick={() => setTopology(top)}
                className={`rounded-[7px] border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.06em] transition-colors motion-reduce:transition-none ${
                  topology === top
                    ? "border-accent bg-accent/12 font-semibold text-accent-linen"
                    : "border-border bg-surface text-muted hover:text-ink"
                }`}
              >
                {top}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Parametric Blueprint Schematic SVG */}
      <div className="overflow-hidden rounded-[12px] border border-border bg-surface-subtle">
        <svg
          viewBox="0 0 560 260"
          role="img"
          aria-label={`Blueprint schematic for ${systemId}`}
          className="block h-auto w-full select-none"
        >
          <rect x="0" y="0" width="560" height="260" fill="#FAF8F4" />
          <rect
            x="14"
            y="12"
            width="532"
            height="236"
            fill="#FFFFFF"
            stroke="#E4DFD5"
            strokeWidth="1"
          />

          {/* Subtle Blueprint drafting background grid */}
          <g stroke="#E4DFD5" strokeWidth="0.55" opacity="0.7">
            {Array.from({ length: 18 }, (_, i) => {
              const gx = 14 + (i + 1) * 29.5;
              return <line key={`sgx-${i}`} x1={gx} y1="12" x2={gx} y2="248" />;
            })}
            {Array.from({ length: 7 }, (_, i) => {
              const gy = 12 + (i + 1) * 29.5;
              return <line key={`sgy-${i}`} x1="14" y1={gy} x2="546" y2={gy} />;
            })}
          </g>

          {systemId === "rc" && (
            <g>
              {/* Schematic Loop on Left (x: 34..278) */}
              <text
                x="30"
                y="30"
                fill="#5E5A52"
                fontFamily="JetBrains Mono, ui-monospace, monospace"
                fontSize="9"
                letterSpacing="0.08em"
              >
                FIG 3.1 · RC TRANSIENT LOOP
              </text>

              {/* DC Voltage Source Branch */}
              <line x1="56" y1="58" x2="56" y2="118" stroke="#18181B" strokeWidth="1.6" />
              <circle cx="56" cy="136" r="18" fill="#FAF8F4" stroke="#18181B" strokeWidth="1.6" />
              <text x="56" y="133" textAnchor="middle" fill="#18181B" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="700">+</text>
              <text x="56" y="146" textAnchor="middle" fill="#5E5A52" fontFamily="JetBrains Mono, monospace" fontSize="11">-</text>
              <text x="30" y="139" textAnchor="end" fill="#8F6B36" fontFamily="JetBrains Mono, monospace" fontSize="9.5" fontWeight="600">
                {voltage}V
              </text>
              <line x1="56" y1="154" x2="56" y2="214" stroke="#18181B" strokeWidth="1.6" />

              {/* Discharge bypass wire at x=106 */}
              <line x1="106" y1="84" x2="106" y2="214" stroke="#5E5A52" strokeWidth="1.3" strokeDasharray="3 3" />

              {/* SPDT Switch */}
              <line x1="56" y1="58" x2="94" y2="58" stroke="#18181B" strokeWidth="1.6" />
              <circle cx="94" cy="58" r="2.6" fill="#FFFFFF" stroke="#18181B" strokeWidth="1.4" />
              <circle cx="106" cy="84" r="2.6" fill="#FFFFFF" stroke="#5E5A52" strokeWidth="1.4" />
              <circle cx="132" cy="58" r="2.8" fill="#8F6B36" />
              {/* Switch blade */}
              <line
                x1="132"
                y1="58"
                x2={rcMode === "charge" ? "94" : "106"}
                y2={rcMode === "charge" ? "58" : "84"}
                stroke="#8F6B36"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
              <text x="114" y="45" textAnchor="middle" fill="#8F6B36" fontFamily="JetBrains Mono, monospace" fontSize="8.5" fontWeight="600">
                SW: {rcMode === "charge" ? "CHG" : "DIS"}
              </text>

              {/* Top rail through Resistor R */}
              <line x1="132" y1="58" x2="156" y2="58" stroke="#18181B" strokeWidth="1.6" />
              <ResistorSymbol x={156} y={58} horizontal label={`R=${resKOhm}kΩ`} />
              <line x1="198" y1="58" x2="246" y2="58" stroke="#18181B" strokeWidth="1.6" />

              {/* Current direction arrow */}
              <line
                x1={rcMode === "charge" ? "204" : "236"}
                y1="72"
                x2={rcMode === "charge" ? "236" : "204"}
                y2="72"
                stroke="#8F6B36"
                strokeWidth="1.3"
              />
              <polygon
                points={arrowHeadPoints(
                  rcMode === "charge" ? 204 : 236,
                  72,
                  rcMode === "charge" ? 236 : 204,
                  72,
                  6.5,
                  3
                )}
                fill="#8F6B36"
              />
              <text x="220" y="84" textAnchor="middle" fill="#8F6B36" fontFamily="JetBrains Mono, monospace" fontSize="8.5">
                I₀={fmtNum(iMaxMa, 2)}mA
              </text>

              {/* Capacitor C on right branch */}
              <line x1="246" y1="58" x2="246" y2="128" stroke="#18181B" strokeWidth="1.6" />
              <line x1="228" y1="128" x2="264" y2="128" stroke="#18181B" strokeWidth="2.2" />
              <rect
                x="231"
                y="131"
                width={30 * tauRatio}
                height="7"
                fill="rgba(143, 107, 54, 0.25)"
              />
              <line x1="228" y1="140" x2="264" y2="140" stroke="#18181B" strokeWidth="2.2" />
              <line x1="246" y1="140" x2="246" y2="214" stroke="#18181B" strokeWidth="1.6" />
              <text x="270" y="133" fill="#18181B" fontFamily="JetBrains Mono, monospace" fontSize="9.5" fontWeight="600">
                C={capUF}μF
              </text>
              <text x="270" y="146" fill="#8F6B36" fontFamily="JetBrains Mono, monospace" fontSize="8.5">
                V_C(τ)={fmtNum(vcAtTau, 2)}V
              </text>

              {/* Bottom ground return rail */}
              <line x1="56" y1="214" x2="246" y2="214" stroke="#18181B" strokeWidth="1.6" />
              <line x1="150" y1="214" x2="150" y2="224" stroke="#18181B" strokeWidth="1.4" />
              <line x1="140" y1="224" x2="160" y2="224" stroke="#18181B" strokeWidth="1.4" />
              <line x1="144" y1="228" x2="156" y2="228" stroke="#18181B" strokeWidth="1.4" />
              <line x1="148" y1="232" x2="152" y2="232" stroke="#18181B" strokeWidth="1.4" />

              {/* Divider rule */}
              <line x1="294" y1="22" x2="294" y2="238" stroke="#E4DFD5" strokeWidth="1" />

              {/* Right Panel: Live V_C(t) Transient Curve */}
              <text
                x="312"
                y="27"
                fill="#5E5A52"
                fontFamily="JetBrains Mono, ui-monospace, monospace"
                fontSize="9"
                letterSpacing="0.06em"
              >
                V_C(t) RESPONSE (0 TO 5τ)
              </text>

              <rect
                x={rcGraph.left}
                y={rcGraph.top}
                width={rcW}
                height={rcH}
                fill="#FAF8F4"
                stroke="#E4DFD5"
                strokeWidth="1"
              />
              {/* Asymptote V line */}
              <line
                x1={rcGraph.left}
                y1={rcGraph.bottom - (rcH - 16)}
                x2={rcGraph.right}
                y2={rcGraph.bottom - (rcH - 16)}
                stroke="#B38F5B"
                strokeWidth="0.9"
                strokeDasharray="3 3"
              />
              {/* t = tau marker */}
              <line
                x1={tauX}
                y1={rcGraph.top}
                x2={tauX}
                y2={rcGraph.bottom}
                stroke="#8F6B36"
                strokeWidth="1.1"
                strokeDasharray="3 3"
              />
              <line
                x1={rcGraph.left}
                y1={tauY}
                x2={tauX}
                y2={tauY}
                stroke="#8F6B36"
                strokeWidth="1.1"
                strokeDasharray="3 3"
              />

              <path
                d={rcPath}
                fill="none"
                stroke="#18181B"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <circle cx={tauX} cy={tauY} r="3.6" fill="#FFFFFF" stroke="#8F6B36" strokeWidth="1.8" />

              <g fill="#5E5A52" fontFamily="JetBrains Mono, monospace" fontSize="8.5">
                <text x={rcGraph.left} y={rcGraph.bottom + 13}>0</text>
                <text x={tauX} y={rcGraph.bottom + 13} textAnchor="middle" fill="#8F6B36" fontWeight="600">1τ</text>
                <text x={rcGraph.left + (3 / 5) * rcW} y={rcGraph.bottom + 13} textAnchor="middle">3τ</text>
                <text x={rcGraph.right} y={rcGraph.bottom + 13} textAnchor="end">5τ</text>
                <text x={tauX + 6} y={tauY - 5} fill="#8F6B36" fontWeight="600">
                  {rcMode === "charge" ? "63.2%" : "36.8%"} ({fmtNum(vcAtTau, 2)}V)
                </text>
              </g>
            </g>
          )}

          {systemId === "network" && (
            <g>
              <text
                x="30"
                y="30"
                fill="#5E5A52"
                fontFamily="JetBrains Mono, ui-monospace, monospace"
                fontSize="9"
                letterSpacing="0.08em"
              >
                FIG 3.2 · {topology === "series" ? "SERIES VOLTAGE DIVIDER" : "PARALLEL CURRENT DIVIDER"}
              </text>

              {/* Left DC Source */}
              <line x1="68" y1="60" x2="68" y2="116" stroke="#18181B" strokeWidth="1.6" />
              <circle cx="68" cy="134" r="18" fill="#FAF8F4" stroke="#18181B" strokeWidth="1.6" />
              <text x="68" y="131" textAnchor="middle" fill="#18181B" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="700">+</text>
              <text x="68" y="144" textAnchor="middle" fill="#5E5A52" fontFamily="JetBrains Mono, monospace" fontSize="11">-</text>
              <text x="42" y="138" textAnchor="end" fill="#8F6B36" fontFamily="JetBrains Mono, monospace" fontSize="9.5" fontWeight="600">
                {voltage}V
              </text>
              <line x1="68" y1="152" x2="68" y2="212" stroke="#18181B" strokeWidth="1.6" />

              {topology === "series" ? (
                <g>
                  <line x1="68" y1="60" x2="132" y2="60" stroke="#18181B" strokeWidth="1.6" />
                  <ResistorSymbol x={132} y={60} horizontal label={`R₁=${resKOhm}kΩ`} />
                  <line x1="174" y1="60" x2="262" y2="60" stroke="#18181B" strokeWidth="1.6" />
                  <circle cx="218" cy="60" r="3" fill="#8F6B36" />
                  <text x="218" y="77" textAnchor="middle" fill="#8F6B36" fontFamily="JetBrains Mono, monospace" fontSize="8.5">
                    V_node={fmtNum(vDrop2, 2)}V
                  </text>
                  <line x1="262" y1="60" x2="262" y2="114" stroke="#18181B" strokeWidth="1.6" />
                  <ResistorSymbol x={262} y={114} horizontal={false} label={`R₂=${res2KOhm}kΩ`} />
                  <line x1="262" y1="156" x2="262" y2="212" stroke="#18181B" strokeWidth="1.6" />
                  <line x1="68" y1="212" x2="262" y2="212" stroke="#18181B" strokeWidth="1.6" />
                </g>
              ) : (
                <g>
                  <line x1="68" y1="60" x2="264" y2="60" stroke="#18181B" strokeWidth="1.6" />
                  <line x1="68" y1="212" x2="264" y2="212" stroke="#18181B" strokeWidth="1.6" />
                  {/* Branch 1 */}
                  <circle cx="164" cy="60" r="2.8" fill="#18181B" />
                  <circle cx="164" cy="212" r="2.8" fill="#18181B" />
                  <line x1="164" y1="60" x2="164" y2="114" stroke="#18181B" strokeWidth="1.6" />
                  <ResistorSymbol x={164} y={114} horizontal={false} label={`R₁=${resKOhm}kΩ`} />
                  <line x1="164" y1="156" x2="164" y2="212" stroke="#18181B" strokeWidth="1.6" />
                  <text x="164" y="96" textAnchor="middle" fill="#8F6B36" fontFamily="JetBrains Mono, monospace" fontSize="8.5">
                    I₁={fmtNum(iBranch1, 2)}mA
                  </text>
                  {/* Branch 2 */}
                  <line x1="264" y1="60" x2="264" y2="114" stroke="#18181B" strokeWidth="1.6" />
                  <ResistorSymbol x={264} y={114} horizontal={false} label={`R₂=${res2KOhm}kΩ`} />
                  <line x1="264" y1="156" x2="264" y2="212" stroke="#18181B" strokeWidth="1.6" />
                  <text x="264" y="96" textAnchor="middle" fill="#8F6B36" fontFamily="JetBrains Mono, monospace" fontSize="8.5">
                    I₂={fmtNum(iBranch2, 2)}mA
                  </text>
                </g>
              )}

              <line x1="336" y1="22" x2="336" y2="238" stroke="#E4DFD5" strokeWidth="1" />

              {/* Right Panel: Blueprint Partition Bars */}
              <text
                x="354"
                y="32"
                fill="#5E5A52"
                fontFamily="JetBrains Mono, monospace"
                fontSize="9"
                letterSpacing="0.06em"
              >
                {topology === "series" ? "VOLTAGE PARTITION (V₁ / V₂)" : "CURRENT PARTITION (I₁ / I₂)"}
              </text>

              {[
                {
                  label: topology === "series" ? `V₁ (${fmtNum(vDrop1, 2)} V)` : `I₁ (${fmtNum(iBranch1, 2)} mA)`,
                  frac:
                    topology === "series"
                      ? vDrop1 / Math.max(0.001, voltage)
                      : iBranch1 / Math.max(0.001, iTotalMa),
                  y: 66,
                  color: "#18181B",
                },
                {
                  label: topology === "series" ? `V₂ (${fmtNum(vDrop2, 2)} V)` : `I₂ (${fmtNum(iBranch2, 2)} mA)`,
                  frac:
                    topology === "series"
                      ? vDrop2 / Math.max(0.001, voltage)
                      : iBranch2 / Math.max(0.001, iTotalMa),
                  y: 126,
                  color: "#8F6B36",
                },
              ].map((bar) => (
                <g key={bar.y}>
                  <text
                    x="354"
                    y={bar.y}
                    fill="#18181B"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="9.5"
                    fontWeight="600"
                  >
                    {bar.label}
                  </text>
                  <rect
                    x="354"
                    y={bar.y + 8}
                    width="172"
                    height="14"
                    rx="3"
                    fill="#FAF8F4"
                    stroke="#E4DFD5"
                  />
                  <rect
                    x="354"
                    y={bar.y + 8}
                    width={Math.max(3, 172 * clamp(bar.frac, 0, 1))}
                    height="14"
                    rx="3"
                    fill={bar.color}
                  />
                </g>
              ))}

              <text
                x="354"
                y="196"
                fill="#5E5A52"
                fontFamily="JetBrains Mono, monospace"
                fontSize="9"
              >
                R_eq = {fmtNum(rEqKOhm, 2)} kΩ · P = {fmtNum(powerMw, 2)} mW
              </text>
            </g>
          )}

          {systemId === "carnot" && (
            <g>
              <text
                x="30"
                y="30"
                fill="#5E5A52"
                fontFamily="JetBrains Mono, ui-monospace, monospace"
                fontSize="9"
                letterSpacing="0.08em"
              >
                FIG 3.3 · REVERSIBLE CARNOT ENGINE &amp; P-V LOOP
              </text>

              {/* Hot Reservoir T_H */}
              <rect x="64" y="44" width="132" height="32" rx="5" fill="#FAF8F4" stroke="#8F6B36" strokeWidth="1.5" />
              <text x="130" y="58" textAnchor="middle" fill="#8F6B36" fontFamily="JetBrains Mono, monospace" fontSize="9" fontWeight="700">
                HOT RESERVOIR T_H
              </text>
              <text x="130" y="70" textAnchor="middle" fill="#18181B" fontFamily="JetBrains Mono, monospace" fontSize="9.5" fontWeight="600">
                {tempHot} K
              </text>

              {/* Q_H Flow Arrow */}
              <line x1="130" y1="76" x2="130" y2="108" stroke="#8F6B36" strokeWidth="2.2" />
              <polygon points={arrowHeadPoints(130, 76, 130, 108, 7, 3.5)} fill="#8F6B36" />
              <text x="122" y="96" textAnchor="end" fill="#8F6B36" fontFamily="JetBrains Mono, monospace" fontSize="8.5" fontWeight="600">
                Q_H={heatIn}kJ
              </text>

              {/* Carnot Engine Core */}
              <circle cx="130" cy="134" r="24" fill="#FFFFFF" stroke="#18181B" strokeWidth="1.8" />
              <circle cx="130" cy="134" r="19" fill="none" stroke="#B38F5B" strokeWidth="0.9" strokeDasharray="3 2" />
              <text x="130" y="132" textAnchor="middle" fill="#18181B" fontFamily="JetBrains Mono, monospace" fontSize="8.5" fontWeight="700">
                CARNOT
              </text>
              <text x="130" y="143" textAnchor="middle" fill="#8F6B36" fontFamily="JetBrains Mono, monospace" fontSize="8.5" fontWeight="600">
                {fmtNum(carnotEta * 100, 1)}%
              </text>

              {/* Work W_net Output Arrow */}
              <line x1="154" y1="134" x2="236" y2="134" stroke="#18181B" strokeWidth="2" />
              <polygon points={arrowHeadPoints(154, 134, 236, 134, 8, 3.8)} fill="#18181B" />
              <text x="196" y="125" textAnchor="middle" fill="#18181B" fontFamily="JetBrains Mono, monospace" fontSize="8.5" fontWeight="600">
                W={fmtNum(workOutKj, 1)}kJ
              </text>

              {/* Q_C Rejection Arrow */}
              <line x1="130" y1="158" x2="130" y2="192" stroke="#5E5A52" strokeWidth="1.7" />
              <polygon points={arrowHeadPoints(130, 158, 130, 192, 7, 3.4)} fill="#5E5A52" />
              <text x="122" y="179" textAnchor="end" fill="#5E5A52" fontFamily="JetBrains Mono, monospace" fontSize="8.5">
                Q_C={fmtNum(heatRejectedKj, 1)}kJ
              </text>

              {/* Cold Sink T_C */}
              <rect x="64" y="194" width="132" height="32" rx="5" fill="#FAF8F4" stroke="#5E5A52" strokeWidth="1.4" />
              <text x="130" y="208" textAnchor="middle" fill="#5E5A52" fontFamily="JetBrains Mono, monospace" fontSize="9" fontWeight="700">
                COLD SINK T_C
              </text>
              <text x="130" y="220" textAnchor="middle" fill="#18181B" fontFamily="JetBrains Mono, monospace" fontSize="9.5" fontWeight="600">
                {safeCold} K
              </text>

              <line x1="294" y1="22" x2="294" y2="238" stroke="#E4DFD5" strokeWidth="1" />

              {/* Right Panel: Stylized P-V Carnot Cycle Loop */}
              <text x="314" y="30" fill="#5E5A52" fontFamily="JetBrains Mono, monospace" fontSize="9">
                P-V THERMODYNAMIC CYCLE
              </text>
              <line x1="330" y1="44" x2="330" y2="220" stroke="#CFC7B8" strokeWidth="1.3" />
              <line x1="330" y1="220" x2="526" y2="220" stroke="#CFC7B8" strokeWidth="1.3" />
              <text x="320" y="52" textAnchor="end" fill="#5E5A52" fontFamily="JetBrains Mono, monospace" fontSize="9">P</text>
              <text x="526" y="233" textAnchor="end" fill="#5E5A52" fontFamily="JetBrains Mono, monospace" fontSize="9">V</text>

              {(() => {
                // Parametric cycle opening proportional to Carnot efficiency
                const spread = 22 + carnotEta * 48;
                const p1 = { x: 356, y: 66 };
                const p2 = { x: 438, y: 98 };
                const p3 = { x: 502, y: 148 + spread * 0.6 };
                const p4 = { x: 404, y: 118 + spread * 0.6 };
                const loopD = `M ${p1.x} ${p1.y} Q 396 86 ${p2.x} ${p2.y} Q 468 128 ${p3.x} ${p3.y} Q 450 ${p3.y - 10} ${p4.x} ${p4.y} Q 376 ${p4.y - 26} ${p1.x} ${p1.y} Z`;
                return (
                  <g>
                    <path
                      d={loopD}
                      fill="rgba(143, 107, 54, 0.16)"
                      stroke="#18181B"
                      strokeWidth="1.75"
                    />
                    {[p1, p2, p3, p4].map((pt, idx) => (
                      <g key={idx}>
                        <circle cx={pt.x} cy={pt.y} r="3" fill="#FFFFFF" stroke="#8F6B36" strokeWidth="1.5" />
                        <text
                          x={pt.x + (idx < 2 ? 5 : -10)}
                          y={pt.y + (idx === 0 || idx === 1 ? -6 : 12)}
                          fill="#18181B"
                          fontFamily="JetBrains Mono, monospace"
                          fontSize="8.5"
                          fontWeight="600"
                        >
                          {idx + 1}
                        </text>
                      </g>
                    ))}
                    <text x="424" y="138" textAnchor="middle" fill="#8F6B36" fontFamily="JetBrains Mono, monospace" fontSize="8.5" fontWeight="600">
                      ∮ P dV = W
                    </text>
                  </g>
                );
              })()}
            </g>
          )}

          <BlueprintSvgCorners x={14} y={12} w={532} h={236} />
        </svg>

        {/* Tabular Telemetry Readout Bar */}
        {systemId === "rc" && (
          <div className="grid grid-cols-2 gap-2 border-t border-border bg-surface px-3.5 py-2.5 font-mono text-[11px] sm:grid-cols-4">
            <div className="tabular">
              <div className="text-[10px] uppercase tracking-[0.06em] text-muted">τ = RC</div>
              <div className="font-semibold text-accent-linen">
                {tauSec >= 1 ? `${fmtNum(tauSec, 3)} s` : `${fmtNum(tauMs, 1)} ms`}
              </div>
            </div>
            <div className="tabular">
              <div className="text-[10px] uppercase tracking-[0.06em] text-muted">I_max = V/R</div>
              <div className="font-semibold text-ink">{fmtNum(iMaxMa, 3)} mA</div>
            </div>
            <div className="tabular">
              <div className="text-[10px] uppercase tracking-[0.06em] text-muted">V_C(τ)</div>
              <div className="font-semibold text-ink">{fmtNum(vcAtTau, 3)} V</div>
            </div>
            <div className="tabular">
              <div className="text-[10px] uppercase tracking-[0.06em] text-muted">E = ½CV²</div>
              <div className="font-semibold text-ink">{fmtNum(storedEnergyMj, 3)} mJ</div>
            </div>
          </div>
        )}

        {systemId === "network" && (
          <div className="grid grid-cols-2 gap-2 border-t border-border bg-surface px-3.5 py-2.5 font-mono text-[11px] sm:grid-cols-4">
            <div className="tabular">
              <div className="text-[10px] uppercase tracking-[0.06em] text-muted">R_eq</div>
              <div className="font-semibold text-accent-linen">{fmtNum(rEqKOhm, 2)} kΩ</div>
            </div>
            <div className="tabular">
              <div className="text-[10px] uppercase tracking-[0.06em] text-muted">I_max = V/R_eq</div>
              <div className="font-semibold text-ink">{fmtNum(iTotalMa, 3)} mA</div>
            </div>
            <div className="tabular">
              <div className="text-[10px] uppercase tracking-[0.06em] text-muted">
                {topology === "series" ? "V₁ / V₂" : "I₁ / I₂"}
              </div>
              <div className="font-semibold text-ink">
                {topology === "series"
                  ? `${fmtNum(vDrop1, 1)}V / ${fmtNum(vDrop2, 1)}V`
                  : `${fmtNum(iBranch1, 2)} / ${fmtNum(iBranch2, 2)}mA`}
              </div>
            </div>
            <div className="tabular">
              <div className="text-[10px] uppercase tracking-[0.06em] text-muted">P_total</div>
              <div className="font-semibold text-ink">{fmtNum(powerMw, 2)} mW</div>
            </div>
          </div>
        )}

        {systemId === "carnot" && (
          <div className="grid grid-cols-2 gap-2 border-t border-border bg-surface px-3.5 py-2.5 font-mono text-[11px] sm:grid-cols-4">
            <div className="tabular">
              <div className="text-[10px] uppercase tracking-[0.06em] text-muted">η = 1 - T_C/T_H</div>
              <div className="font-semibold text-accent-linen">{fmtNum(carnotEta * 100, 2)}%</div>
            </div>
            <div className="tabular">
              <div className="text-[10px] uppercase tracking-[0.06em] text-muted">W_net = η·Q_H</div>
              <div className="font-semibold text-ink">{fmtNum(workOutKj, 2)} kJ</div>
            </div>
            <div className="tabular">
              <div className="text-[10px] uppercase tracking-[0.06em] text-muted">Q_C Rejected</div>
              <div className="font-semibold text-ink">{fmtNum(heatRejectedKj, 2)} kJ</div>
            </div>
            <div className="tabular">
              <div className="text-[10px] uppercase tracking-[0.06em] text-muted">ΔS_cycle</div>
              <div className="font-semibold text-ink">0.000 kJ/K</div>
            </div>
          </div>
        )}
      </div>

      {/* Live Sliders per System */}
      {systemId === "rc" && (
        <div className="grid grid-cols-1 gap-2.5 rounded-[10px] border border-border bg-surface-subtle p-3 md:grid-cols-3">
          <label className="flex items-center gap-2 text-xs">
            <span className="w-6 font-mono font-semibold text-ink">R</span>
            <input
              type="range"
              min="1"
              max="100"
              step="1"
              value={resKOhm}
              onChange={(e) => setResKOhm(Number(e.target.value))}
              className="h-1.5 flex-1 cursor-pointer accent-[#8F6B36]"
            />
            <span className="tabular w-14 text-right font-mono text-[11px] text-ink">
              {resKOhm} kΩ
            </span>
          </label>
          <label className="flex items-center gap-2 text-xs">
            <span className="w-6 font-mono font-semibold text-ink">C</span>
            <input
              type="range"
              min="1"
              max="200"
              step="1"
              value={capUF}
              onChange={(e) => setCapUF(Number(e.target.value))}
              className="h-1.5 flex-1 cursor-pointer accent-[#8F6B36]"
            />
            <span className="tabular w-14 text-right font-mono text-[11px] text-ink">
              {capUF} μF
            </span>
          </label>
          <label className="flex items-center gap-2 text-xs">
            <span className="w-6 font-mono font-semibold text-ink">V</span>
            <input
              type="range"
              min="1"
              max="24"
              step="0.5"
              value={voltage}
              onChange={(e) => setVoltage(Number(e.target.value))}
              className="h-1.5 flex-1 cursor-pointer accent-[#8F6B36]"
            />
            <span className="tabular w-14 text-right font-mono text-[11px] text-ink">
              {fmtNum(voltage, 1)} V
            </span>
          </label>
        </div>
      )}

      {systemId === "network" && (
        <div className="grid grid-cols-1 gap-2.5 rounded-[10px] border border-border bg-surface-subtle p-3 md:grid-cols-3">
          <label className="flex items-center gap-2 text-xs">
            <span className="w-7 font-mono font-semibold text-ink">R₁</span>
            <input
              type="range"
              min="1"
              max="100"
              step="1"
              value={resKOhm}
              onChange={(e) => setResKOhm(Number(e.target.value))}
              className="h-1.5 flex-1 cursor-pointer accent-[#18181B]"
            />
            <span className="tabular w-14 text-right font-mono text-[11px] text-ink">
              {resKOhm} kΩ
            </span>
          </label>
          <label className="flex items-center gap-2 text-xs">
            <span className="w-7 font-mono font-semibold text-ink">R₂</span>
            <input
              type="range"
              min="1"
              max="100"
              step="1"
              value={res2KOhm}
              onChange={(e) => setRes2KOhm(Number(e.target.value))}
              className="h-1.5 flex-1 cursor-pointer accent-[#8F6B36]"
            />
            <span className="tabular w-14 text-right font-mono text-[11px] text-ink">
              {res2KOhm} kΩ
            </span>
          </label>
          <label className="flex items-center gap-2 text-xs">
            <span className="w-6 font-mono font-semibold text-ink">V</span>
            <input
              type="range"
              min="1"
              max="24"
              step="0.5"
              value={voltage}
              onChange={(e) => setVoltage(Number(e.target.value))}
              className="h-1.5 flex-1 cursor-pointer accent-[#8F6B36]"
            />
            <span className="tabular w-14 text-right font-mono text-[11px] text-ink">
              {fmtNum(voltage, 1)} V
            </span>
          </label>
        </div>
      )}

      {systemId === "carnot" && (
        <div className="grid grid-cols-1 gap-2.5 rounded-[10px] border border-border bg-surface-subtle p-3 md:grid-cols-3">
          <label className="flex items-center gap-2 text-xs">
            <span className="w-9 font-mono font-semibold text-ink">T_H</span>
            <input
              type="range"
              min="350"
              max="1200"
              step="10"
              value={tempHot}
              onChange={(e) => setTempHot(Number(e.target.value))}
              className="h-1.5 flex-1 cursor-pointer accent-[#8F6B36]"
            />
            <span className="tabular w-14 text-right font-mono text-[11px] text-ink">
              {tempHot} K
            </span>
          </label>
          <label className="flex items-center gap-2 text-xs">
            <span className="w-9 font-mono font-semibold text-ink">T_C</span>
            <input
              type="range"
              min="180"
              max={Math.max(200, tempHot - 25)}
              step="10"
              value={safeCold}
              onChange={(e) => setTempCold(Number(e.target.value))}
              className="h-1.5 flex-1 cursor-pointer accent-[#5E5A52]"
            />
            <span className="tabular w-14 text-right font-mono text-[11px] text-ink">
              {safeCold} K
            </span>
          </label>
          <label className="flex items-center gap-2 text-xs">
            <span className="w-9 font-mono font-semibold text-ink">Q_H</span>
            <input
              type="range"
              min="20"
              max="500"
              step="5"
              value={heatIn}
              onChange={(e) => setHeatIn(Number(e.target.value))}
              className="h-1.5 flex-1 cursor-pointer accent-[#18181B]"
            />
            <span className="tabular w-14 text-right font-mono text-[11px] text-ink">
              {heatIn} kJ
            </span>
          </label>
        </div>
      )}
    </div>
  );
}

function DiagramLabWorkspace({ topic, initialExpression, onClose }) {
  const [mode, setMode] = useState("calculus");

  return (
    <section
      aria-label="Interactive Blueprint Diagram Lab"
      className="oris-plate relative rounded-[14px] border border-border bg-surface p-4 sm:p-5"
    >
      <RegistrationTicks />

      {/* Header Bar */}
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2.5 border-b border-border pb-3">
        <div>
          <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-accent">
            INTERACTIVE BLUEPRINT LAB · PARAMETRIC SVG
          </div>
          <h3 className="m-0 mt-0.5 text-sm font-bold tracking-[-0.01em] text-ink">
            {topic?.title
              ? `${topic.title} — Visual Instrument`
              : "STEM Calculus, Vector & System Workbench"}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div
            role="tablist"
            aria-label="Diagram Lab modes"
            className="flex items-center gap-1 rounded-[9px] border border-border bg-surface-subtle p-1"
          >
            {LAB_MODES.map((item) => {
              const Icon = item.icon;
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setMode(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-[7px] px-2.5 py-1 text-xs font-semibold transition-colors motion-reduce:transition-none ${
                    active
                      ? "bg-ink text-bg"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  <Icon size={13} />
                  <span className="hidden sm:inline">{item.label}</span>
                  <span className="sm:hidden">{item.shortLabel}</span>
                </button>
              );
            })}
          </div>

          {typeof onClose === "function" && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Diagram Lab"
              className="grid size-8 place-items-center rounded-[8px] border border-border bg-surface text-muted transition-colors motion-reduce:transition-none hover:border-border-strong hover:text-ink"
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      {mode === "calculus" && (
        <CalculusMode topic={topic} initialExpression={initialExpression} />
      )}
      {mode === "vectors" && <VectorLabMode />}
      {mode === "circuits" && <CircuitSchematicMode />}
    </section>
  );
}

export function DiagramLab({ topic, initialExpression = "", onClose }) {
  const seedKey = `${topic?.id || topic?.title || "studio"}::${initialExpression || ""}`;
  return (
    <DiagramLabWorkspace
      key={seedKey}
      topic={topic}
      initialExpression={initialExpression}
      onClose={onClose}
    />
  );
}

export default DiagramLab;
