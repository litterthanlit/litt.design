import type { Metadata } from "next";
import type { ReactNode } from "react";
import { GeistMono } from "geist/font/mono";
import { SiteHeader } from "@/components/site-header";
import { DitherBackground } from "@/components/dither-background";
import { GraffitiLayer } from "@/components/graffiti-layer";
import { OG_IMAGE } from "@/data/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://litt.design"),
  title: {
    default: "litt.design — Nick Georgiev",
    template: "%s | litt.design",
  },
  description:
    "Designer who builds. Sites, products, tools, and agent skills — simple, usable, and considered.",
  openGraph: {
    title: "litt.design — Nick Georgiev",
    description:
      "Designer who builds. Sites, products, tools, and agent skills.",
    type: "website",
    url: "https://litt.design",
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "litt.design — Nick Georgiev",
    description:
      "Designer who builds. Sites, products, tools, and agent skills.",
    images: [OG_IMAGE],
  },
};

const THEME_INIT = `
(function(){
  try {
    var t = localStorage.getItem('theme');
    var dark = t === 'dark' || (!t && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (dark) document.documentElement.classList.add('dark');
    if (sessionStorage.getItem('litt:intro-seen') === '1' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.documentElement.dataset.introDone = '1';
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en" className={GeistMono.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
      </head>
      <body className="bg-canvas text-ink antialiased transition-colors duration-150 ease-out">
        <DitherBackground />
        <GraffitiLayer />
        <div className="grain" aria-hidden="true" />
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
