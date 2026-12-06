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
  title: "AIwrapped | Your Year Across Every AI",
  description:
    "Sign in with your Gmail, bring your conversations from ChatGPT, Claude, Gemini, DeepSeek, Claude Code, Codex, Antigravity, and Copilot into one AI Wrapped.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body className="min-h-[100dvh] bg-[#FBF8F3] font-sans text-[#141416] antialiased selection:bg-[#E25436]/20 selection:text-[#141416]">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
