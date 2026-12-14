import type { Metadata, Viewport } from "next";
import { Geist, Noto_Sans_Bengali, Playfair_Display } from "next/font/google";
import Script from "next/script";
import "lenis/dist/lenis.css";
import "./globals.css";
import { THEME_COLORS } from "@/lib/design-tokens";
import { AppProviders } from "@/components/layout/AppProviders";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
  fallback: ["system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  style: ["normal", "italic"],
  display: "swap",
  fallback: ["Georgia", "serif"],
});

// Noto Sans Bengali covers U+09F3 BENGALI TAKA SIGN (৳) and Bengali numerals (০১২৩).
// Loaded across weights 400-700 and bound via `--font-bengali` so every <Money> symbol
// and Bangla view renders cleanly without falling back to mismatched system faces.
const bengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-bengali",
  display: "swap",
  fallback: ["sans-serif"],
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.dark },
    { media: "(prefers-color-scheme: light)", color: THEME_COLORS.light },
  ],
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://easyassets.vercel.app"),
  title: {
    default: "EasyAssets · Personal Finance & Wealth Workspace",
    template: "%s · EasyAssets",
  },
  alternates: {
    canonical: "/",
  },
  description:
    "EasyAssets unifies BDT and multi-currency accounts, budgets, interactive monthly ledgers, FIRE modeling, and collaborative trip splits in one private, encrypted workspace.",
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
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/easyassets-icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/easyassets-icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "EasyAssets — Every asset. Every decision. One intelligent platform.",
    description:
      "Track BDT and multi-currency accounts, model FIRE timelines, inspect daily cash flow, and split group expenses in one encrypted workspace.",
    type: "website",
    siteName: "EasyAssets",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "EasyAssets — Personal Wealth Platform" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "EasyAssets — Every asset. Every decision. One intelligent platform.",
    description:
      "BDT-first net worth tracking, My Month ledgers, FIRE modeling, and collaborative trip budgets.",
    images: ["/og-image.png"],
  },
};

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var root = document.documentElement;
    var saved = localStorage.getItem('easyassets-theme');
    var path = window.location.pathname;
    var isMarketing = path === '/' || path.indexOf('/login') === 0 || path.indexOf('/register') === 0;
    var prefersDark = !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    var prefersLight = !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches);
    var theme;
    if (saved === 'dark' || saved === 'light') {
      theme = saved;
    } else if (prefersDark) {
      theme = 'dark';
    } else if (prefersLight) {
      theme = 'light';
    } else {
      theme = isMarketing ? 'light' : 'dark';
    }
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    var cookieMatch = document.cookie.match(/(?:^|; )ea-motion=(full|reduced|off)/);
    var savedMotion = cookieMatch ? cookieMatch[1] : localStorage.getItem('easyassets-motion');
    var osReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var motionMode = (savedMotion === 'full' || savedMotion === 'reduced' || savedMotion === 'off')
      ? savedMotion
      : (osReduced ? 'reduced' : 'full');
    root.dataset.motion = motionMode;
  } catch (err) {
    var rootEl = document.documentElement;
    var marketingPath = window.location.pathname === '/' || window.location.pathname.indexOf('/login') === 0 || window.location.pathname.indexOf('/register') === 0;
    if (!marketingPath) {
      rootEl.classList.add('dark');
      rootEl.dataset.theme = 'dark';
      rootEl.style.colorScheme = 'dark';
    } else {
      rootEl.classList.remove('dark');
      rootEl.dataset.theme = 'light';
      rootEl.style.colorScheme = 'light';
    }
    rootEl.dataset.motion = 'full';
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
      className={`${geist.variable} ${playfair.variable} ${bengali.variable}`}
      suppressHydrationWarning
    >
      <head>
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="EasyAssets" />
        <script
          id="ea-theme-init"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
        />
      </head>
      <body className="ea-grain min-h-dvh antialiased">
        <AppProviders>{children}</AppProviders>
        <Script
          id="ea-sw-register"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{ __html: SW_REGISTER_SCRIPT }}
        />
      </body>
    </html>
  );
}
