import { cookies, headers } from "next/headers";
import type { Metadata } from "next";
import Script from "next/script";
import { Instrument_Serif, Inter, Geist_Mono } from "next/font/google";
import { getSessionCookieName } from "@/lib/session";
import { Providers } from "@/components/layout/providers";
import { AiAssistant } from "@/components/chat/ai-assistant";
import "./globals.css";

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
});
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  preload: false,
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "FestoUG | Festo Wampamba — Software Engineer & Digital Store",
    template: "%s | FestoUG",
  },
  description:
    "FestoUG is the software engineering studio of Festo Wampamba in Kampala — building web applications, backend systems, and the infrastructure that keeps them running.",
  keywords: [
    "FestoUG",
    "Festo Wampamba",
    "software engineer",
    "full-stack developer",
    "React",
    "Next.js",
    "Python",
    "Uganda",
    "web development",
    "portfolio",
  ],
  authors: [{ name: "Festo Wampamba" }],
  creator: "Festo Wampamba",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://www.festoug.com"),
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "FestoUG",
    title: "FestoUG — Software built around your business",
    description:
      "Web applications, backend systems, and IT infrastructure by Festo Wampamba in Kampala, Uganda.",
    images: [{ url: "/brand/og-image.png", width: 1200, height: 630, alt: "FestoUG — Software built around your business" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "FestoUG — Software built around your business",
    description:
      "Web applications, backend systems, and IT infrastructure by Festo Wampamba in Kampala, Uganda.",
    images: ["/brand/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Dynamic lookup via `env` prevents Next.js from inlining NEXT_PUBLIC_* as
  // `undefined` during the CI Docker build, so the VPS .env configures Umami
  // at container runtime without rebuilding the image.
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const hasSession = (await cookies()).has(getSessionCookieName());
  const env = process.env;
  const umamiScriptUrl = (env.UMAMI_SCRIPT_URL || env.NEXT_PUBLIC_UMAMI_SCRIPT_URL)?.trim();
  const umamiWebsiteId = (env.UMAMI_WEBSITE_ID || env.NEXT_PUBLIC_UMAMI_WEBSITE_ID)?.trim();

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script nonce={nonce}
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("theme");document.documentElement.classList.toggle("dark",t==="dark")}catch(e){}})()`,
          }}
        />
      </head>
      <body className={`${inter.variable} ${instrumentSerif.variable} ${geistMono.variable} antialiased min-h-dvh bg-background text-foreground`}>
        <a href="#main-content" className="skip-nav">Skip to main content</a>
        <Providers hasSession={hasSession}>
          {children}
          <AiAssistant />
        </Providers>
        {umamiScriptUrl && umamiWebsiteId && (
          <Script nonce={nonce}
            src={umamiScriptUrl}
            data-website-id={umamiWebsiteId}
            strategy="afterInteractive"
          />
        )}
      </body>
    </html>
  );
}
