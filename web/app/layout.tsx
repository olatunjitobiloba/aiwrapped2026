import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AI Wrapped — Your Year in AI, Synced Everywhere",
  description:
    "Spotify Wrapped for AI, paired with cross-AI memory and coding-agent sync across Claude (Free & Paid), ChatGPT, Gemini, DeepSeek, Claude Code, Codex, Antigravity, and Copilot.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body className="min-h-[100dvh] bg-[#0A0A0C] font-sans text-[#F4F4F6] antialiased selection:bg-[#FF5436]/25 selection:text-white">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
