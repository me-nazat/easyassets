import { ImageResponse } from "next/og";

export const runtime = "edge";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = (searchParams.get("title") || "EasyAssets").slice(0, 64);
  const desc = (
    searchParams.get("desc") ||
    "BDT-first personal finance workspace: budgets, ledgers, savings goals & encrypted analytics."
  ).slice(0, 140);

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background: "linear-gradient(135deg, #0A0907 0%, #1C1812 55%, #0D3B2E 100%)",
          color: "#FAF6EE",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              fontSize: "24px",
              fontWeight: 700,
              letterSpacing: "-0.02em",
            }}
          >
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "10px",
                background: "linear-gradient(180deg, #B87D14 0%, #966008 100%)",
                border: "1px solid rgba(232, 193, 102, 0.55)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#FAF6EE",
                fontWeight: 800,
              }}
            >
              ৳
            </div>
            <span>EasyAssets</span>
          </div>
          <div
            style={{
              fontSize: "16px",
              fontWeight: 600,
              color: "#E8C166",
              border: "1px solid rgba(232, 193, 102, 0.40)",
              borderRadius: "999px",
              padding: "6px 16px",
            }}
          >
            BDT (৳) · Private Wealth
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px", maxWidth: "960px" }}>
          <div style={{ fontSize: "58px", fontWeight: 800, lineHeight: 1.08, letterSpacing: "-0.03em" }}>
            {title}
          </div>
          <div style={{ fontSize: "24px", color: "#D4CBB8", lineHeight: 1.4 }}>{desc}</div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "16px", color: "#A69B86" }}>
          <span>Every asset. Every decision. One intelligent platform.</span>
          <span>easyassets.app</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
