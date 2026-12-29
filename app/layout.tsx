import type { Metadata, Viewport } from "next";
import "@fontsource-variable/archivo/wdth.css";
import "./globals.css";
import { APP_NAME } from "@/lib/brand";
import AppNavigation from "@/components/AppNavigation";
import ServiceWorkerRegistration from "@/components/ServiceWorkerRegistration";
import AudioLifecycle from "@/components/AudioLifecycle";
import Inks from "@/components/Inks";

export const metadata: Metadata = {
  title: APP_NAME,
  description: "Draw a tune with your finger, then learn music theory by changing it. Twelve labs, twelve variations, all yours.",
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
  themeColor: "#ff9f8c",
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
