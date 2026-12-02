import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Titip Kopi | Jasa Titip Kopi Nusantara",
  description:
    "Platform jasa titip beli kopi pilihan Nusantara dengan pencatatan format pemesanan terstruktur dan penitipan langsung ke outlet tujuan.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;900&display=swap"
        />
      </head>
      <body className="min-h-screen bg-[#ffffff] text-[#454745] antialiased">
        {children}
      </body>
    </html>
  );
}
