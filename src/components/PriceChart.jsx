import React, { useEffect, useMemo, useRef, useState } from "react";
import { price as fmtPrice } from "../format.js";

/** 24h price path with the tripwire drawn across it and the payout zone shaded. */
export function PriceChart({ candles, live, barrier, direction, symbol, rangeLabel = "24h ago", covers = [] }) {
  const points = useMemo(() => {
    const pts = candles.map((c) => ({ t: c.t, v: c.close }));
    if (live) pts.push({ t: Date.now(), v: live });
    return pts;
  }, [candles, live]);
  // Drawn in real pixels (measured width), so labels stay readable on phones.
  const box = useRef(null);
  const [W, setW] = useState(640);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(200, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, [points.length < 2]); // eslint-disable-line react-hooks/exhaustive-deps
  const H = Math.round(Math.min(300, Math.max(200, W * 0.42)));
  const pad = { l: 4, r: 70, t: 14, b: 22 };

  if (points.length < 2) {
    return (
      <div ref={box} className="w-full">
        <div className="grid h-[240px] place-items-center rounded-xl border border-dashed border-line text-sm text-faint">
          Loading {symbol} price history…
        </div>
      </div>
    );
  }
  const values = points.map((p) => p.v);
  const hasBarrier = Number.isFinite(barrier) && barrier > 0;
  let lo = Math.min(...values, hasBarrier ? barrier : Infinity);
  let hi = Math.max(...values, hasBarrier ? barrier : -Infinity);
  const span = hi - lo || hi * 0.01;
  lo -= span * 0.12;
  hi += span * 0.12;
  const t0 = points[0].t;
  const t1 = points.at(-1).t;
  const x = (t) => pad.l + ((t - t0) / (t1 - t0 || 1)) * (W - pad.l - pad.r);
  const y = (v) => pad.t + (1 - (v - lo) / (hi - lo)) * (H - pad.t - pad.b);
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
  const last = points.at(-1);
  const by = hasBarrier ? y(barrier) : null;
  const zone = hasBarrier ? (direction === 0 ? { y: by, h: H - pad.b - by } : { y: pad.t, h: by - pad.t }) : null;
  const ticks = [hi - span * 0.12, (hi + lo) / 2, lo + span * 0.12];

  return (
    <div ref={box} className="w-full">
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="block h-auto w-full" role="img" aria-label={`${symbol} price, ${rangeLabel} to now${hasBarrier ? ` with the trigger at ${fmtPrice(barrier)}` : ""}`}>
      <defs>
        <linearGradient id="line-fade" x1="0" x2="1">
          <stop offset="0" stopColor="#eceef1" stopOpacity="0.35" />
          <stop offset="1" stopColor="#eceef1" stopOpacity="1" />
        </linearGradient>
        <pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="8" stroke="#ff5a36" strokeOpacity="0.18" strokeWidth="3" />
        </pattern>
      </defs>
      {ticks.map((v) => (
        <g key={v}>
          <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke="rgb(255 255 255 / 0.05)" />
          <text x={W - pad.r + 8} y={y(v) + 4} fill="#878d97" fontSize="11" fontFamily="var(--font-mono)">
            {fmtPrice(v)}
          </text>
        </g>
      ))}
      {covers
        .filter((c) => c > lo && c < hi)
        .map((c, i) => (
          <g key={i}>
            <line x1={pad.l} x2={W - pad.r} y1={y(c)} y2={y(c)} stroke="#f4b860" strokeOpacity="0.55" strokeWidth="1" strokeDasharray="2 4" />
            <text x={pad.l + 4} y={y(c) - 4} fill="#f4b860" fillOpacity="0.85" fontSize="10" fontFamily="var(--font-mono)">your cover {fmtPrice(c)}</text>
          </g>
        ))}
      {zone && zone.h > 0 && <rect x={pad.l} y={zone.y} width={W - pad.l - pad.r} height={zone.h} fill="url(#hatch)" />}
      <path d={path} fill="none" stroke="url(#line-fade)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {hasBarrier && (
        <g>
          <line x1={pad.l} x2={W - pad.r} y1={by} y2={by} stroke="#ff5a36" strokeWidth="2" strokeDasharray="6 5" className="wire-pulse" />
          <rect x={W - pad.r + 4} y={by - 11} width={pad.r - 6} height={22} rx="6" fill="#ff5a36" />
          <text x={W - pad.r + 4 + (pad.r - 6) / 2} y={by + 4} fill="#fff" fontSize="11" fontWeight="600" textAnchor="middle" fontFamily="var(--font-mono)">
            {fmtPrice(barrier)}
          </text>
        </g>
      )}
      <circle cx={x(last.t)} cy={y(last.v)} r="9" fill="#eceef1" opacity="0.12" />
      <circle cx={x(last.t)} cy={y(last.v)} r="4" fill="#eceef1" />
      <text x={pad.l} y={H - 6} fill="#878d97" fontSize="11">{rangeLabel}</text>
      <text x={W - pad.r} y={H - 6} fill="#878d97" fontSize="11" textAnchor="end">now</text>
    </svg>
    </div>
  );
}
