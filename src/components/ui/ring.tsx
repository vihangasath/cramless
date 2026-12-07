/** Progress ring; `inner` draws a second, smaller ring (coverage). Always paired with a text label. */
export function Ring({ value, inner, size = 48, stroke = 5, colorVar = "var(--module-0)", label, children }: { value: number; inner?: number; size?: number; stroke?: number; colorVar?: string; label: string; children?: React.ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const r2 = r - stroke - 2;
  const c2 = 2 * Math.PI * r2;
  const clamp = (v: number) => Math.max(0, Math.min(1, v));
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={colorVar} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - clamp(value))} style={{ transition: "stroke-dashoffset var(--dur-slow) var(--ease-out)" }} />
        {inner !== undefined && r2 > 4 && (
          <>
            <circle cx={size / 2} cy={size / 2} r={r2} fill="none" stroke="var(--border)" strokeWidth={stroke - 1} />
            <circle cx={size / 2} cy={size / 2} r={r2} fill="none" stroke={colorVar} strokeOpacity={0.55} strokeWidth={stroke - 1} strokeLinecap="round" strokeDasharray={c2} strokeDashoffset={c2 * (1 - clamp(inner))} />
          </>
        )}
      </svg>
      {children && <span className="absolute inset-0 grid place-items-center text-[11px] font-semibold">{children}</span>}
    </div>
  );
}
