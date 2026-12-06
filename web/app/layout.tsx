import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  title: "SyncWrap — AI Wrapped & Cross-AI Sync Hub",
  description:
    "Your Spotify Wrapped for AI, plus seamless memory and agent-config sync across Claude (Free & Paid), ChatGPT, Gemini, DeepSeek, Claude Code, Codex, Antigravity, and Copilot.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
