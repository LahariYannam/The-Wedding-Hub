import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "The Wedding Hub",
  description: "Plan your Indian wedding together, from Mehendi to the wedding day.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="bg-ivory text-plum">{children}</body>
    </html>
  );
}
