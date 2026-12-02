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
          background: "linear-gradient(135deg, #0b1120 0%, #0f172a 55%, #064e3b 100%)",
          color: "#f8fafc",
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
                background: "#136dec",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#ffffff",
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
              color: "#34d399",
              border: "1px solid rgba(52, 211, 153, 0.35)",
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
          <div style={{ fontSize: "24px", color: "#cbd5e1", lineHeight: 1.4 }}>{desc}</div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "16px", color: "#94a3b8" }}>
          <span>Every asset. Every decision. One intelligent platform.</span>
          <span>easyassets.app</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
