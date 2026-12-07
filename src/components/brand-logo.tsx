"use client";

import { useId, useState } from "react";
import { site } from "@/config/site";
import { cn } from "@/lib/utils";

const C_PATH =
  "M 85.24 20.43 A 46 46 0 1 0 85.24 79.57 L 69.53 66.39 A 25.5 25.5 0 1 1 69.53 33.61 Z";

// Right-side closing wedge (-42 deg to +42 deg) that turns the C into a complete clock O
const WEDGE_PATH =
  "M 84.18 19.22 A 46 46 0 0 1 84.18 80.78 L 68.95 67.06 A 25.5 25.5 0 0 0 68.95 32.94 Z";

const C_TICKS: ReadonlyArray<{ isHour: boolean; x1: number; y1: number; x2: number; y2: number }> = [
  { isHour: true, x1: 50, y1: 5.5, x2: 50, y2: 11.2 },
  { isHour: false, x1: 54.65, y1: 5.74, x2: 54.21, y2: 9.89 },
  { isHour: false, x1: 59.25, y1: 6.47, x2: 58.38, y2: 10.55 },
  { isHour: false, x1: 63.75, y1: 7.67, x2: 62.45, y2: 11.63 },
  { isHour: false, x1: 68.09, y1: 9.34, x2: 66.38, y2: 13.14 },
  { isHour: true, x1: 72.25, y1: 11.46, x2: 69.4, y2: 16.4 },
  { isHour: false, x1: 76.17, y1: 14.01, x2: 73.7, y2: 17.4 },
  { isHour: false, x1: 79.82, y1: 16.97, x2: 77.01, y2: 20.08 },
  { isHour: false, x1: 83.14, y1: 20.29, x2: 80.02, y2: 23.09 },
  { isHour: false, x1: 83.14, y1: 79.71, x2: 80.02, y2: 76.91 },
  { isHour: false, x1: 79.82, y1: 83.03, x2: 77.01, y2: 79.92 },
  { isHour: false, x1: 76.17, y1: 85.99, x2: 73.7, y2: 82.6 },
  { isHour: true, x1: 72.25, y1: 88.54, x2: 69.4, y2: 83.6 },
  { isHour: false, x1: 68.09, y1: 90.66, x2: 66.38, y2: 86.86 },
  { isHour: false, x1: 63.75, y1: 92.33, x2: 62.45, y2: 88.37 },
  { isHour: false, x1: 59.25, y1: 93.53, x2: 58.38, y2: 89.45 },
  { isHour: false, x1: 54.65, y1: 94.26, x2: 54.21, y2: 90.11 },
  { isHour: true, x1: 50, y1: 94.5, x2: 50, y2: 88.8 },
  { isHour: false, x1: 45.35, y1: 94.26, x2: 45.79, y2: 90.11 },
  { isHour: false, x1: 40.75, y1: 93.53, x2: 41.62, y2: 89.45 },
  { isHour: false, x1: 36.25, y1: 92.33, x2: 37.55, y2: 88.37 },
  { isHour: false, x1: 31.91, y1: 90.66, x2: 33.62, y2: 86.86 },
  { isHour: true, x1: 27.75, y1: 88.54, x2: 30.6, y2: 83.6 },
  { isHour: false, x1: 23.83, y1: 85.99, x2: 26.3, y2: 82.6 },
  { isHour: false, x1: 20.18, y1: 83.03, x2: 22.99, y2: 79.92 },
  { isHour: false, x1: 16.86, y1: 79.71, x2: 19.98, y2: 76.91 },
  { isHour: false, x1: 13.89, y1: 76.06, x2: 17.29, y2: 73.6 },
  { isHour: true, x1: 11.46, y1: 72.25, x2: 16.4, y2: 69.4 },
  { isHour: false, x1: 9.34, y1: 68.09, x2: 13.14, y2: 66.38 },
  { isHour: false, x1: 7.67, y1: 63.75, x2: 11.63, y2: 62.45 },
  { isHour: false, x1: 6.47, y1: 59.25, x2: 10.55, y2: 58.38 },
  { isHour: false, x1: 5.74, y1: 54.65, x2: 9.89, y2: 54.21 },
  { isHour: true, x1: 5.5, y1: 50, x2: 11.2, y2: 50 },
  { isHour: false, x1: 5.74, y1: 45.35, x2: 9.89, y2: 45.79 },
  { isHour: false, x1: 6.47, y1: 40.75, x2: 10.55, y2: 41.62 },
  { isHour: false, x1: 7.67, y1: 36.25, x2: 11.63, y2: 37.55 },
  { isHour: false, x1: 9.34, y1: 31.91, x2: 13.14, y2: 33.62 },
  { isHour: true, x1: 11.46, y1: 27.75, x2: 16.4, y2: 30.6 },
  { isHour: false, x1: 14.01, y1: 23.83, x2: 17.4, y2: 26.3 },
  { isHour: false, x1: 16.97, y1: 20.18, x2: 20.08, y2: 22.99 },
  { isHour: false, x1: 20.29, y1: 16.86, x2: 23.09, y2: 19.98 },
  { isHour: false, x1: 23.94, y1: 13.89, x2: 26.4, y2: 17.29 },
  { isHour: true, x1: 27.75, y1: 11.46, x2: 30.6, y2: 16.4 },
  { isHour: false, x1: 31.91, y1: 9.34, x2: 33.62, y2: 13.14 },
  { isHour: false, x1: 36.25, y1: 7.67, x2: 37.55, y2: 11.63 },
  { isHour: false, x1: 40.75, y1: 6.47, x2: 41.62, y2: 10.55 },
  { isHour: false, x1: 45.35, y1: 5.74, x2: 45.79, y2: 9.89 },
];

const C_HOURS: ReadonlyArray<{ label: string; x: number; y: number }> = [
  { label: "12", x: 50, y: 16.5 },
  { label: "1", x: 66.8, y: 21.0 },
  { label: "5", x: 66.8, y: 79.0 },
  { label: "6", x: 50, y: 83.5 },
  { label: "7", x: 33.2, y: 79.0 },
  { label: "8", x: 21.0, y: 66.8 },
  { label: "9", x: 16.5, y: 50 },
  { label: "10", x: 21.0, y: 33.2 },
  { label: "11", x: 33.2, y: 21.0 },
];

const WEDGE_TICKS: ReadonlyArray<{ isHour: boolean; x1: number; y1: number; x2: number; y2: number }> = [
  { isHour: false, x1: 86.0, y1: 23.84, x2: 83.82, y2: 25.43 },
  { isHour: true, x1: 88.54, y1: 27.75, x2: 83.95, y2: 30.4 },
  { isHour: false, x1: 90.65, y1: 31.9, x2: 88.19, y2: 33.0 },
  { isHour: false, x1: 92.32, y1: 36.25, x2: 89.75, y2: 37.08 },
  { isHour: false, x1: 93.53, y1: 40.75, x2: 90.89, y2: 41.31 },
  { isHour: false, x1: 94.26, y1: 45.35, x2: 91.57, y2: 45.63 },
  { isHour: true, x1: 94.5, y1: 50.0, x2: 89.2, y2: 50.0 },
  { isHour: false, x1: 94.26, y1: 54.65, x2: 91.57, y2: 54.37 },
  { isHour: false, x1: 93.53, y1: 59.25, x2: 90.89, y2: 58.69 },
  { isHour: false, x1: 92.32, y1: 63.75, x2: 89.75, y2: 62.92 },
  { isHour: false, x1: 90.65, y1: 68.1, x2: 88.19, y2: 67.0 },
  { isHour: true, x1: 88.54, y1: 72.25, x2: 83.95, y2: 69.6 },
  { isHour: false, x1: 86.0, y1: 76.16, x2: 83.82, y2: 74.57 },
];

const WEDGE_HOURS: ReadonlyArray<{ label: string; x: number; y: number }> = [
  { label: "2", x: 79.62, y: 32.9 },
  { label: "3", x: 84.2, y: 50.0 },
  { label: "4", x: 79.62, y: 67.1 },
];

export function BrandMark({
  size = 30,
  onDark = false,
  morphing = false,
  className,
}: {
  size?: number;
  onDark?: boolean;
  morphing?: boolean;
  className?: string;
}) {
  const maskId = useId();
  const arcColor = onDark ? "#CDFF8C" : "var(--logo-arc, #082A1C)";
  const markColor = onDark ? "#082A1C" : "var(--logo-mark, #CDFF8C)";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden
      className={cn("shrink-0 transition-colors duration-200", className)}
    >
      <defs>
        <mask id={maskId}>
          {/* Symmetric top & bottom jaws sweeping from -41deg and +41deg to meet at 3 o'clock */}
          <path
            d="M 76.98 26.55 A 35.75 35.75 0 0 1 85.75 50"
            pathLength={100}
            fill="none"
            stroke="white"
            strokeWidth={24}
            strokeDasharray={100}
            className={cn("logo-jaw", morphing && "is-morphing")}
          />
          <path
            d="M 76.98 73.45 A 35.75 35.75 0 0 0 85.75 50"
            pathLength={100}
            fill="none"
            stroke="white"
            strokeWidth={24}
            strokeDasharray={100}
            className={cn("logo-jaw", morphing && "is-morphing")}
          />
        </mask>
      </defs>

      {/* Closing right-side wedge (revealed C -> O -> C during hover morph) */}
      <g mask={`url(#${maskId})`}>
        <path d={WEDGE_PATH} fill={arcColor} />
        {WEDGE_TICKS.map((t, idx) => (
          <line
            key={idx}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            stroke={markColor}
            strokeWidth={t.isHour ? 1.7 : 0.95}
            strokeLinecap="round"
          />
        ))}
        {WEDGE_HOURS.map((h) => (
          <text
            key={h.label}
            x={h.x}
            y={h.y}
            fill={markColor}
            fontSize="5.8"
            fontWeight="700"
            fontFamily="ui-sans-serif, system-ui, -apple-system, sans-serif"
            textAnchor="middle"
            dominantBaseline="central"
          >
            {h.label}
          </text>
        ))}
      </g>

      {/* Base C clock-dial logo */}
      <path d={C_PATH} fill={arcColor} />
      {C_TICKS.map((t, idx) => (
        <line
          key={idx}
          x1={t.x1}
          y1={t.y1}
          x2={t.x2}
          y2={t.y2}
          stroke={markColor}
          strokeWidth={t.isHour ? 1.7 : 0.95}
          strokeLinecap="round"
        />
      ))}
      {C_HOURS.map((h) => (
        <text
          key={h.label}
          x={h.x}
          y={h.y}
          fill={markColor}
          fontSize="5.8"
          fontWeight="700"
          fontFamily="ui-sans-serif, system-ui, -apple-system, sans-serif"
          textAnchor="middle"
          dominantBaseline="central"
        >
          {h.label}
        </text>
      ))}
    </svg>
  );
}

export function BrandWordmark({
  onDark = false,
  size = 30,
  textClassName,
}: {
  onDark?: boolean;
  size?: number;
  textClassName?: string;
}) {
  const [morphing, setMorphing] = useState(false);

  const trigger = () => {
    if (morphing) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    setMorphing(true);
  };

  return (
    <span
      className="inline-flex items-center gap-2.5"
      onMouseEnter={trigger}
      onAnimationEnd={() => setMorphing(false)}
    >
      <BrandMark size={size} onDark={onDark} morphing={morphing} />
      <span
        className={cn(
          "text-[20px] font-semibold tracking-[-0.05em] lowercase leading-none",
          textClassName,
        )}
      >
        {site.name}
      </span>
    </span>
  );
}
