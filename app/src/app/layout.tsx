import type { Metadata, Viewport } from "next";
import { Geist, Outfit, Playfair_Display } from "next/font/google";
import "material-symbols/outlined.css";
import "./globals.css";
import { AppProviders } from "@/components/layout/AppProviders";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  style: ["normal", "italic"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0A0E1B" },
    { media: "(prefers-color-scheme: light)", color: "#F7F9FC" },
  ],
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://easyassets.vercel.app"),
  title: {
    default: "EasyAssets — Every asset. Every decision. One intelligent platform.",
    template: "%s | EasyAssets",
  },
  description:
    "EasyAssets unifies net-worth tracking, budgets, cash flow, savings goals, AI financial coaching, what-if modeling, FIRE planning, and group trip budgets in one calm, precise workspace.",
  keywords: [
    "EasyAssets",
    "personal finance",
    "net worth tracker",
    "budgeting",
    "AI financial coach",
    "FIRE calculator",
    "multi-currency",
    "BDT finance",
  ],
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/easyassets-logo.png", sizes: "512x512", type: "image/png" },
      { url: "/easyassets-icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/easyassets-icon-192.png",
  },
  openGraph: {
    title: "EasyAssets — Every asset. Every decision. One intelligent platform.",
    description:
      "Calm, precise personal wealth intelligence: net worth, budgets, AI coaching, FIRE planning, and collaborative trip ledgers.",
    type: "website",
    siteName: "EasyAssets",
    images: [{ url: "/easyassets-logo.png", width: 512, height: 512, alt: "EasyAssets Logo" }],
  },
  twitter: {
    card: "summary",
    title: "EasyAssets — Intelligent Personal Finance",
    description:
      "Every asset. Every decision. One intelligent platform.",
    images: ["/easyassets-logo.png"],
  },
};

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var saved = localStorage.getItem('easyassets-theme');
    var path = window.location.pathname;
    var isMarketing = path === '/' || path.indexOf('/login') === 0 || path.indexOf('/register') === 0;
    if (saved === 'dark') {
      document.documentElement.classList.add('dark');
    } else if (saved === 'light') {
      document.documentElement.classList.remove('dark');
    } else if (isMarketing) {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
  } catch (err) {
    document.documentElement.classList.add('dark');
  }
})();
`;

const SW_REGISTER_SCRIPT = `
(function() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  if (window.location.search.indexOf('clear-sw=1') !== -1 || window.location.search.indexOf('reset=') !== -1) {
    navigator.serviceWorker.getRegistrations().then(function(regs) {
      return Promise.all(regs.map(function(r) { return r.unregister(); }));
    }).then(function() {
      if ('caches' in window) {
        return caches.keys().then(function(keys) {
          return Promise.all(keys.map(function(k) { return caches.delete(k); }));
        });
      }
    }).catch(function() {});
    return;
  }
  window.addEventListener('load', function() {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then(function(reg) {
      reg.update().catch(function() {});
      reg.addEventListener('updatefound', function() {
        var next = reg.installing;
        if (!next) return;
        next.addEventListener('statechange', function() {
          if (next.state === 'installed' && navigator.serviceWorker.controller) {
            next.postMessage({ type: 'SKIP_WAITING' });
          }
        });
      });
      navigator.serviceWorker.addEventListener('message', function(ev) {
        if (ev.data && ev.data.type === 'SW_ACTIVATED' && ev.data.clientUpdate) {
          window.dispatchEvent(new CustomEvent('ea:sw-updated', { detail: ev.data }));
        }
      });
    }).catch(function() {});
  });
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geist.variable} ${outfit.variable} ${playfair.variable}`}
      suppressHydrationWarning
    >
      <head>
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="EasyAssets" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: SW_REGISTER_SCRIPT }} />
      </head>
      <body className="min-h-dvh antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
