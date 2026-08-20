import type { Metadata } from "next";
import { headers } from "next/headers";
import Script from "next/script";
import { InstallPrompt } from "./locava/install-prompt";
import { ServiceWorkerRegistration } from "./locava/service-worker-registration";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (host.includes("localhost") ? "http" : "https");
  const origin = `${protocol}://${host}`;
  return {
    metadataBase: new URL(origin),
    title: "Locava — What’s happening nearby",
    description: "Share and discover useful location updates around you, right now.",
    applicationName: "Locava",
    manifest: "/manifest.webmanifest",
    appleWebApp: {
      capable: true,
      statusBarStyle: "default",
      title: "Locava",
    },
    formatDetection: { telephone: false },
    openGraph: {
      title: "Locava — What’s happening nearby",
      description: "Fresh location updates from people who are already there.",
      images: [{ url: `${origin}/og.png`, width: 1200, height: 630, alt: "Locava — Know what’s happening nearby" }],
    },
    twitter: { card: "summary_large_image", images: [`${origin}/og.png`] },
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const themeScript = `(function(){try{var t=localStorage.getItem('locava-theme');if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t}catch(e){}})()`;
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Script id="locava-theme" strategy="beforeInteractive">{themeScript}</Script>
        <ServiceWorkerRegistration />
        <InstallPrompt />
        {children}
      </body>
    </html>
  );
}
