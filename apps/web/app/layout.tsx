import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PanelShell } from "@/components/PanelShell";
import { Toaster } from "@/components/Toaster";
import "./globals.css";

const cairo = Cairo({ subsets: ["arabic", "latin"], variable: "--font-cairo", display: "swap" });

export const metadata: Metadata = {
  title: "موثوق | أماكن موثوقة",
  description: "منصة اكتشاف والتحقق من الأماكن والأنشطة الموثوقة",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={cairo.variable}>
      <body className="flex min-h-screen flex-col">
        <Header />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8"><PanelShell>{children}</PanelShell></main>
        <Footer />
        <Toaster />
      </body>
    </html>
  );
}
