import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "浮世道中 Ukiyo Dochu | 名所江戶百景",
  description:
    "帶著歌川廣重的浮世繪走進現代東京，收集《名所江戶百景》的實地探索遊戲。A location-based game: walk modern Tokyo with Hiroshige's One Hundred Famous Views of Edo.",
  appleWebApp: { capable: true, title: "浮世道中", statusBarStyle: "black-translucent" }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#1f3a5f"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-Hant" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;700&family=Noto+Serif+TC:wght@600;900&family=Noto+Sans+JP:wght@400;500;700&family=Noto+Serif+JP:wght@600;900&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
