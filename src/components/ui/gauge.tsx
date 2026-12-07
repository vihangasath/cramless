import type { Plan } from "@/schemas";

const LABEL = { comfortable: "Comfortable", tight: "Tight", "over-capacity": "More to do than time" } as const;
const COLOR = { comfortable: "var(--success)", tight: "var(--warning)", "over-capacity": "var(--warning)" } as const;

/** Soft semicircle. Never a red siren: over-capacity is amber and comes with options. */
export function HealthGauge({ status, ratio }: { status: Plan["health"]["status"]; ratio: number }) {
  const r = 52, c = Math.PI * r;
  const v = Math.max(0.04, Math.min(1, ratio));
  return (
    <div className="relative mx-auto w-40" role="img" aria-label={`Plan health: ${LABEL[status]}`}>
      <svg viewBox="0 0 120 68" className="w-full">
        <path d="M8 60 A52 52 0 0 1 112 60" fill="none" stroke="var(--border)" strokeWidth="10" strokeLinecap="round" />
        <path d="M8 60 A52 52 0 0 1 112 60" fill="none" stroke={COLOR[status]} strokeWidth="10" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v)} style={{ transition: "stroke-dashoffset var(--dur-slow) var(--ease-out)" }} />
      </svg>
      <p className="absolute inset-x-0 bottom-0 text-center text-[13px] font-semibold">{LABEL[status]}</p>
    </div>
  );
}
