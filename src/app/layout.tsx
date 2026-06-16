import "./globals.css";
import type { Metadata, Viewport } from "next";
import { TopNav } from "@/components/TopNav";
import { BRANDING } from "@/config/branding";

export const metadata: Metadata = {
  title: `${BRANDING.name} — Tracking Dashboard`,
  description: BRANDING.description,
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: BRANDING.name,
  },
  applicationName: BRANDING.name,
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#0a0a0c",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Applies the saved theme before first paint so there's no flash.
  const themeInit = `(function(){try{if(localStorage.getItem("theme")==="light"){var c=document.documentElement.classList;c.remove("dark");c.add("light");}}catch(e){}})();`;

  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-background text-foreground pb-[env(safe-area-inset-bottom)]">
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
        <TopNav />
        {children}
      </body>
    </html>
  );
}
