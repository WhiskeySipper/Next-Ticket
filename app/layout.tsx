import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import { IdentityProvider } from "@/components/identity";
import { RoomGate } from "@/components/room-gate";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

// Playfair Display is a variable font: asking for no explicit weights keeps the
// single variable file instead of one static file per weight and style.
const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

export const metadata: Metadata = {
  title: "NEXT TICKET — Your next story starts here",
  description:
    "A cinematic movie and TV discovery lobby. Find your next obsession, explore hidden gems, map connections between films, and let NEXT TICKET pick tonight's watch.",
  applicationName: "NEXT TICKET",
  keywords: ["movies", "tv shows", "anime", "movie discovery", "watchlist", "film recommendations"],
  openGraph: {
    title: "NEXT TICKET — Your next story starts here",
    description: "Two Tickets. Infinite Stories.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#0d0b09",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable}`}>
      <body className="font-sans antialiased">
        <IdentityProvider>
          <RoomGate>
            <SiteNav />
            <main className="min-h-[70vh]">{children}</main>
            <SiteFooter />
          </RoomGate>
        </IdentityProvider>
      </body>
    </html>
  );
}
