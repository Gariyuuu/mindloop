import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 180,
          height: 180,
          borderRadius: 40,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #6D28D9 0%, #4F46E5 60%, #F59E0B 130%)",
        }}
      >
        <svg width="120" height="120" viewBox="0 0 32 32" fill="none">
          <path
            d="M16 4C9.373 4 4 9.373 4 16c0 4.29 2.25 8.05 5.63 10.18a1.5 1.5 0 0 0 1.9-2.3C8.9 22.1 7 19.26 7 16c0-4.97 4.03-9 9-9 2.9 0 5.47 1.37 7.12 3.5"
            stroke="white"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <path
            d="M16 28c6.627 0 12-5.373 12-12 0-4.29-2.25-8.05-5.63-10.18a1.5 1.5 0 0 0-1.9 2.3C23.1 9.9 25 12.74 25 16c0 4.97-4.03 9-9 9-2.9 0-5.47-1.37-7.12-3.5"
            stroke="white"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <circle cx="16" cy="16" r="2.8" fill="#FDE68A" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
