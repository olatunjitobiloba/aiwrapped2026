import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Analytics } from "@vercel/analytics/next";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AIwrapped | Your Year Across Every AI",
  description:
    "Tap the AIs you use or drop a local chat export to play your 2026 AIwrapped story across ChatGPT, Claude, Gemini, DeepSeek, and coding agents.",
};

export const viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} dark`}>
      <body className="min-h-[100dvh] max-w-full overflow-x-clip bg-[#0A0A0D] font-sans text-white antialiased selection:bg-[#E25436]/35 selection:text-white">
        <Providers>{children}</Providers>
        <Analytics />
      </body>
    </html>
  );
}
