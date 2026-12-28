import type { Metadata } from "next";
import { Archivo, Fraunces, Space_Mono } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { Chrome } from "@/lib/ui";

const fraunces = Fraunces({ subsets: ["latin"], weight: ["400", "500", "600", "700", "900"], style: ["normal", "italic"], variable: "--font-fraunces", display: "swap" });
const archivo = Archivo({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800", "900"], variable: "--font-archivo", display: "swap" });
const mono = Space_Mono({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-mono2", display: "swap" });
const SITE = "https://jackmia220022-ux.github.io/aruvi-silk";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "ARUVI — Silk for the woven divine",
  description: "Handwoven silk sarees from the temple looms of Kanchipuram, bordered in real zari. Twelve silks, six moods, one rail.",
  alternates: { canonical: `${SITE}/` },
  openGraph: {
    title: "ARUVI — Silk for the woven divine",
    description: "Handwoven Kanchipuram silk sarees in real zari — magenta shot silk, temple maroon, bridal sindoor and more.",
    url: `${SITE}/`, siteName: "ARUVI", type: "website",
    images: [{ url: `${SITE}/img/magenta-model.jpg`, width: 900, height: 1200, alt: "Model draped in ARUVI Magenta Shot Silk saree with gold zari border" }],
  },
  twitter: { card: "summary_large_image", title: "ARUVI — Silk for the woven divine", description: "Handwoven silk sarees from Kanchipuram, bordered in real zari.", images: [`${SITE}/img/magenta-model.jpg`] },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${archivo.variable} ${mono.variable}`}>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-[#4a0e18] focus:px-5 focus:py-3 focus:text-[#f7efe0]">Skip to content</a>
        <StoreProvider>
          <Chrome>{children}</Chrome>
        </StoreProvider>
      </body>
    </html>
  );
}
