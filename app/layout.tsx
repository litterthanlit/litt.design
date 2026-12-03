import type { Metadata } from "next";
import type { ReactNode } from "react";
import { GeistSans } from "geist/font/sans";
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

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="bg-canvas text-ink antialiased">
        <DitherBackground />
        <GraffitiLayer />
        <div className="grain" aria-hidden="true" />
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
