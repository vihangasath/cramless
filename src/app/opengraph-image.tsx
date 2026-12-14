import { ImageResponse } from "next/og";
import { site } from "@/config/site";

export const alt = `${site.name} — Exam Timetable & Deterministic Study Schedule Planner`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#082A1C",
          color: "#FFFFFF",
          padding: "64px 72px",
          fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
          position: "relative",
        }}
      >
        {/* Top brand bar */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "999px",
                backgroundColor: "#CDFF8C",
                color: "#082A1C",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "24px",
                fontWeight: 800,
              }}
            >
              C
            </div>
            <span style={{ fontSize: "30px", fontWeight: 700, letterSpacing: "-0.04em" }}>
              cramless
            </span>
          </div>
          <div
            style={{
              backgroundColor: "rgba(205, 255, 140, 0.14)",
              border: "1px solid rgba(205, 255, 140, 0.35)",
              color: "#CDFF8C",
              padding: "8px 18px",
              borderRadius: "999px",
              fontSize: "18px",
              fontWeight: 600,
            }}
          >
            Exam Timetable → Study Schedule
          </div>
        </div>

        {/* Main headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "960px" }}>
          <div
            style={{
              fontSize: "62px",
              fontWeight: 700,
              lineHeight: 1.08,
              letterSpacing: "-0.04em",
            }}
          >
            Stop cramming blind. Turn your exam timetable into a calm plan.
          </div>
          <div style={{ fontSize: "24px", color: "rgba(255, 255, 255, 0.78)", lineHeight: 1.35 }}>
            {site.tagline}
          </div>
        </div>

        {/* Bottom feature pills */}
        <div style={{ display: "flex", gap: "16px" }}>
          {[
            "Deterministic Engine (< 300ms)",
            "+1 / +3 / +7d Spaced Reviews",
            "One-Tap Replan",
            "100% Local-First",
          ].map((label) => (
            <div
              key={label}
              style={{
                backgroundColor: "#0E3826",
                border: "1px solid rgba(205, 255, 140, 0.25)",
                color: "#CDFF8C",
                padding: "10px 18px",
                borderRadius: "12px",
                fontSize: "17px",
                fontWeight: 600,
              }}
            >
              {label}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size },
  );
}
