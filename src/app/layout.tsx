import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "The Department of Other Lives (D.O.O.L.)",
  description:
    "Every life you could have lived has a file. An interactive multiverse mystery and persistent shared-world experience.",
  icons: {
    icon: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500;700&family=Special+Elite&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-dool-obsidian text-dool-paper antialiased selection:bg-dool-burgundy/70 selection:text-dool-paper overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
