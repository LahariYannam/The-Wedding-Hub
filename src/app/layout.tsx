import type { Metadata } from "next";
import localFont from "next/font/local";
import { SessionSync } from "@/modules/auth/session-sync";
import "./globals.css";

const dmSans = localFont({
  src: "./fonts/dm-sans.woff2",
  weight: "400 700",
  variable: "--font-dm-sans",
});

const cormorant = localFont({
  src: [
    { path: "./fonts/cormorant-garamond.woff2", weight: "500 700", style: "normal" },
    { path: "./fonts/cormorant-garamond-italic.woff2", weight: "500 600", style: "italic" },
  ],
  variable: "--font-cormorant",
  adjustFontFallback: "Times New Roman",
});

export const metadata: Metadata = {
  title: "The Wedding Hub | One wedding. One shared plan.",
  description:
    "Plan your wedding together with family and friends. Organize events, share tasks, and keep track of invitations and RSVPs in one place.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${dmSans.variable} ${cormorant.variable}`}>
      <body className="bg-ivory font-sans text-plum antialiased selection:bg-blush selection:text-wine">
        <SessionSync />
        {children}
      </body>
    </html>
  );
}
