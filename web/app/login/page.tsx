"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, Loader2 } from "lucide-react";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { springSnappy } from "@/lib/motion";

const authSchema = z.object({
  email: z.string().email("Please enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export default function LoginPage() {
  const router = useRouter();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const parsed = authSchema.safeParse({ email, password });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Invalid credentials.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: { data: { full_name: fullName.trim() || undefined } },
        });
        if (error) throw error;
        if (data.session) {
          router.push("/dashboard");
          router.refresh();
        } else {
          setInfoMsg("Account created. Check your email to confirm, then sign in.");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: parsed.data.email,
          password: parsed.data.password,
        });
        if (error) throw error;
        router.push("/dashboard");
        router.refresh();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-[100dvh] items-center justify-center bg-[#0A0A0C] bg-grain px-4 py-12 text-[#F4F4F6]">
      <div className="w-full max-w-md space-y-6 rounded-2xl border border-white/[0.08] bg-[#121216] p-6 sm:p-8 shadow-[0_24px_80px_rgba(0,0,0,0.6)]">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8E8E98] hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </Link>
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-white">
            <span className="h-2 w-2 rounded-sm bg-[#FF5436]" />
            SyncWrap
          </span>
        </div>

        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-white">
            {isSignUp ? "Create your SyncWrap account" : "Sign in to SyncWrap"}
          </h1>
          <p className="mt-1 text-sm text-[#8E8E98]">
            {isSignUp
              ? "Build your AI Wrapped and keep context synced across every AI."
              : "Access your AI Wrapped story, connected accounts, and capsules."}
          </p>
        </div>

        {errorMsg && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}
        {infoMsg && (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
            {infoMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignUp && (
            <div>
              <label className="block text-xs font-medium text-[#8E8E98]">
                Full name (optional)
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Maya Lin"
                className="mt-1.5 w-full rounded-xl border border-white/[0.1] bg-[#0A0A0C] px-3.5 py-2.5 text-sm text-white placeholder-[#5A5A64] focus:border-[#FF5436] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#8E8E98]">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full rounded-xl border border-white/[0.1] bg-[#0A0A0C] px-3.5 py-2.5 text-sm text-white placeholder-[#5A5A64] focus:border-[#FF5436] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8E8E98]">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full rounded-xl border border-white/[0.1] bg-[#0A0A0C] px-3.5 py-2.5 text-sm text-white placeholder-[#5A5A64] focus:border-[#FF5436] focus:outline-none"
            />
          </div>

          <motion.button
            type="submit"
            disabled={loading}
            whileTap={{ scale: 0.98 }}
            transition={springSnappy}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#FF5436] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#ff664b] disabled:opacity-60 transition-colors"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {isSignUp ? "Create account" : "Sign in"}
          </motion.button>
        </form>

        <div className="border-t border-white/[0.08] pt-4 text-center text-xs text-[#8E8E98]">
          {isSignUp ? "Already have an account?" : "New to SyncWrap?"}{" "}
          <button
            type="button"
            onClick={() => {
              setIsSignUp(!isSignUp);
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className="font-semibold text-white hover:text-[#FF5436] transition-colors"
          >
            {isSignUp ? "Sign in" : "Create one"}
          </button>
        </div>
      </div>
    </main>
  );
}
