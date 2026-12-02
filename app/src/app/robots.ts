import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://easyassets.app";

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/blocks", "/motion-lab", "/login", "/register"],
        disallow: [
          "/api/",
          "/accounts",
          "/achievements",
          "/analytics",
          "/automation-rules",
          "/bank-import",
          "/benchmarks",
          "/bill-split",
          "/budget",
          "/chat",
          "/dashboard",
          "/debts",
          "/documents",
          "/fire",
          "/forecast",
          "/goals",
          "/history",
          "/household",
          "/investments",
          "/my-month",
          "/networth",
          "/notifications",
          "/overview",
          "/recurring-subscriptions",
          "/reports",
          "/settings",
          "/snapshot/",
          "/tax-center",
          "/tours",
          "/transactions",
          "/wealth-goals",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
