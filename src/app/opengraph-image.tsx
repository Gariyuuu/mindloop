import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          justifyContent: "center",
          padding: 80,
          background: "linear-gradient(135deg, #1E1B3A 0%, #2D2456 50%, #3B2F63 100%)",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20, marginBottom: 36 }}>
          <svg width="64" height="64" viewBox="0 0 32 32" fill="none">
            <path
              d="M16 4C9.373 4 4 9.373 4 16c0 4.29 2.25 8.05 5.63 10.18a1.5 1.5 0 0 0 1.9-2.3C8.9 22.1 7 19.26 7 16c0-4.97 4.03-9 9-9 2.9 0 5.47 1.37 7.12 3.5"
              stroke="#A78BFA"
              strokeWidth="3.4"
              strokeLinecap="round"
            />
            <path
              d="M16 28c6.627 0 12-5.373 12-12 0-4.29-2.25-8.05-5.63-10.18a1.5 1.5 0 0 0-1.9 2.3C23.1 9.9 25 12.74 25 16c0 4.97-4.03 9-9 9-2.9 0-5.47-1.37-7.12-3.5"
              stroke="#FBBF24"
              strokeWidth="3.4"
              strokeLinecap="round"
            />
            <circle cx="16" cy="16" r="2.8" fill="#FDE68A" />
          </svg>
          <span style={{ fontSize: 44, fontWeight: 700, letterSpacing: -1 }}>Mindloop</span>
        </div>
        <div style={{ display: "flex", fontSize: 34, fontWeight: 600, maxWidth: 900, lineHeight: 1.25 }}>
          Turn any study guide into flashcards, tests, and an AI tutor.
        </div>
        <div style={{ display: "flex", fontSize: 22, opacity: 0.7, marginTop: 20 }}>
          Paste your notes. Mindloop builds the study loop.
        </div>
      </div>
    ),
    { ...size }
  );
}
