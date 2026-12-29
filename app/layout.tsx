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
  description: "Learn how music works by ear. Twenty short lessons, practice that comes back before you forget, and your own tunes to try it on.",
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
