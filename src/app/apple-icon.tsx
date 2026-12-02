import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** The home screen icon on iPhone and iPad, drawn from the same mark as icon.svg. */
export default function AppleIcon() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#1d1d1f" }}>
      <svg width="120" height="120" viewBox="0 0 32 32">
        <path d="M8 19.5 16 23l8-3.5M8 15.5 16 19l8-3.5L16 12z" fill="none" stroke="#f5f5f7" strokeWidth="2" strokeLinejoin="round" />
        <path d="M16 7.5V12" stroke="#f5f5f7" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </div>,
    size,
  );
}
