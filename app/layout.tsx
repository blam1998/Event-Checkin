import type { Metadata } from "next";
import { Bebas_Neue, Source_Sans_3 } from "next/font/google";

import "@cloudscape-design/global-styles/index.css";
import "@/app/globals.css";

const headingFont = Bebas_Neue({
  subsets: ["latin"],
  variable: "--font-heading",
  weight: ["400"]
});

const bodyFont = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-body",
  weight: ["400", "500", "600", "700"]
});

export const metadata: Metadata = {
  title: "OFFKAI Event Check-In",
  description: "Event attendee check-in powered by Google Sheets."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${headingFont.variable} ${bodyFont.variable}`}>{children}</body>
    </html>
  );
}

