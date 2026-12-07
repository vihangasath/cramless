import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "@/styles/tokens.css";
import { ThemeProvider, themeInitScript } from "@/components/theme-provider";
import { site } from "@/config/site";
import { StoreBoot } from "@/components/store-boot";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });

export const metadata: Metadata = { title: site.name, description: site.tagline, manifest: "/manifest.webmanifest", icons: { icon: "/icon.svg" } };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" data-palette={site.defaultPalette} suppressHydrationWarning className={`${inter.variable} ${jakarta.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <ThemeProvider><StoreBoot>{children}</StoreBoot></ThemeProvider>
      </body>
    </html>
  );
}
