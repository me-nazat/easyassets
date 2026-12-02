import type { Metadata } from "next";
import en from "@/locales/en.json";
import bn from "@/locales/bn.json";

export type MetaRouteKey = keyof typeof en.meta;

export function getMetaStrings(routeKey: MetaRouteKey, locale: "en" | "bn" = "en") {
  const dict = locale === "bn" ? bn.meta : en.meta;
  return dict[routeKey];
}

export function buildRouteMetadata(
  routeKey: MetaRouteKey,
  canonicalPath: string,
  options?: { isHome?: boolean; locale?: "en" | "bn" }
): Metadata {
  const entry = getMetaStrings(routeKey, options?.locale ?? "en");
  const fullTitle = options?.isHome ? entry.title : `${entry.title} · EasyAssets`;
  const ogUrl = `/api/og?title=${encodeURIComponent(entry.title)}&desc=${encodeURIComponent(entry.description)}`;

  return {
    title: options?.isHome ? { absolute: entry.title } : entry.title,
    description: entry.description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      title: fullTitle,
      description: entry.description,
      url: canonicalPath,
      type: "website",
      siteName: "EasyAssets",
      images: [
        {
          url: ogUrl,
          width: 1200,
          height: 630,
          alt: fullTitle,
        },
      ],
    },
  };
}
