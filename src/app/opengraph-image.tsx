import { ImageResponse } from "next/og";

export const alt = "Planbay: free weekly planner for tasks, projects and focus";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const chips = ["API-12 shipped", "Focus 19.5h", "PR #42 merged", "Where you left off"];

/** The picture shown when a Planbay link is shared. */
export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 80,
        background: "#000",
        color: "#f5f5f7",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 34, fontWeight: 700 }}>
        <svg width="56" height="56" viewBox="0 0 24 24">
          <rect width="24" height="24" rx="12" fill="#f5f5f7" />
          <path d="M6 14.6 12 17.2l6-2.6M6 11.6 12 14.2l6-2.6L12 9z" fill="none" stroke="#000" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M12 5.6V9" stroke="#000" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        Planbay
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ fontSize: 88, fontWeight: 800, letterSpacing: -4, lineHeight: 1 }}>Plan the week. Ship the work.</div>
        <div style={{ fontSize: 32, color: "#a1a1a6" }}>Free weekly planner, tasks and projects in one place.</div>
      </div>
      <div style={{ display: "flex", gap: 14 }}>
        {chips.map((c) => (
          <div key={c} style={{ display: "flex", padding: "12px 22px", borderRadius: 999, border: "1px solid #3a3a3d", fontSize: 24, color: "#d2d2d7" }}>
            {c}
          </div>
        ))}
      </div>
    </div>,
    size,
  );
}
