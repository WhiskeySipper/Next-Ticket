import type { Metadata, Viewport } from "next";
import { preconnect } from "react-dom";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import { IdentityProvider } from "@/components/identity";
import { MobileTabBar } from "@/components/mobile-tab-bar";
import { RoomGate } from "@/components/room-gate";
import { SiteNav } from "@/components/site-nav";
import { ChristmasDecor } from "@/components/christmas-decor";
import { LastPlaceTracker } from "@/components/last-place";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

// Playfair Display is a variable font: no explicit weights, so normal and
// italic are each a single variable file instead of one static file per weight.
const playfair = Playfair_Display({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
});

export const metadata: Metadata = {
  title: "NEXT TICKET — Your next story starts here",
  description:
    "A cinematic movie and TV discovery lobby. Find your next obsession, explore hidden gems, map connections between films, and let NEXT TICKET pick tonight's watch.",
  applicationName: "NEXT TICKET",
  appleWebApp: {
    capable: true,
    title: "NEXT TICKET",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: "/apple-touch-icon.png",
  },
  keywords: ["movies", "tv shows", "anime", "movie discovery", "watchlist", "film recommendations"],
  openGraph: {
    title: "NEXT TICKET — Your next story starts here",
    description: "Two Tickets. Infinite Stories.",
    type: "website",
  },
  // The site is dark-only. Dark Reader injects inline-style/data attributes into
  // the DOM before hydration, which React reports as a mismatch; this lock keeps
  // the extension off the page.
  other: { "darkreader-lock": "darkreader-lock" },
};

export const viewport: Viewport = {
  themeColor: "#0d0b09",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Posters are the heaviest thing on a shelf; open the CDN connection early.
  preconnect("https://image.tmdb.org", { crossOrigin: "anonymous" });

  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable}`}>
      <body className="font-sans antialiased">
        <IdentityProvider>
          <RoomGate>
            <SiteNav />
            <main className="relative z-[1] min-h-[70vh]">{children}</main>
            <MobileTabBar />
          </RoomGate>
          <LastPlaceTracker />
          <ChristmasDecor />
        </IdentityProvider>
      </body>
    </html>
  );
}
