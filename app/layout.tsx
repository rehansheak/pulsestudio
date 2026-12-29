import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo/wdth.css";
import "./globals.css";
import { APP_NAME, APP_STORE_ID, SITE } from "@/lib/brand";
import AppNavigation from "@/components/AppNavigation";
import ServiceWorkerRegistration from "@/components/ServiceWorkerRegistration";
import AudioLifecycle from "@/components/AudioLifecycle";
import Inks from "@/components/Inks";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: APP_NAME,
  description: "Forty short lessons that teach you to hear, read and write music. Start with one tune that stops a note too early.",
  openGraph: { title: "It stops one note early. Can you finish it?", description: "Forty short lessons that teach you to hear, read and write music. Start with one tune that stops a note too early.", images: ["/og.png"], url: SITE, siteName: APP_NAME, type: "website" },
  twitter: { card: "summary_large_image" },
  ...(APP_STORE_ID ? { itunes: { appId: APP_STORE_ID } } : {}),
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: APP_NAME,
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: "/icon-192.png",
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#bfe4f2",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content={APP_NAME} />
        <meta name="mobile-web-app-capable" content="yes" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
      </head>
      <body className="overscroll-none">
        <AudioLifecycle />
        <Inks />
        {children}
        <AppNavigation />
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
