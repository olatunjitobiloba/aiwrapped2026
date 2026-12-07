"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, Loader2 } from "lucide-react";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { springSnappy } from "@/lib/motion";
import { ChromaShaderCanvas } from "@/components/chroma-shader-canvas";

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
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  async function handleGoogleSignIn() {
    setErrorMsg(null);
    setGoogleLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/dashboard`,
        },
      });
      if (error) throw error;
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Google sign-in failed.");
      setGoogleLoading(false);
    }
  }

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
    <main className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden bg-[#0A0A0D] px-4 py-12 text-white">
      <div className="pointer-events-none fixed inset-0 z-0">
        <ChromaShaderCanvas provider="default" framing="ambient" className="opacity-65" />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(13,13,15,0.58)_0%,rgba(13,13,15,0.94)_100%)]"
        />
      </div>

      <div className="relative z-10 w-full max-w-md space-y-6 rounded-[28px] border border-white/[0.14] bg-white/[0.06] backdrop-blur-xl p-6 sm:p-8 shadow-[0_28px_80px_rgba(0,0,0,0.55)]">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-white/70 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </Link>
          <span className="text-sm font-bold tracking-tight text-white">
            AIwrapped
          </span>
        </div>

        <div>
          <h1 className="text-2xl font-bold tracking-[-0.02em] text-white">
            {isSignUp ? "Save your AIwrapped" : "Sign in to sync"}
          </h1>
          <p className="mt-1 text-sm text-white/70">
            Optional account sync for saving your 2026 AIwrapped across devices.
          </p>
        </div>

        {errorMsg && (
          <div className="rounded-lg border border-rose-400/30 bg-rose-500/15 px-4 py-3 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}
        {infoMsg && (
          <div className="rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-4 py-3 text-xs text-emerald-200">
            {infoMsg}
          </div>
        )}

        <motion.button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={googleLoading}
          whileTap={{ scale: 0.98 }}
          transition={springSnappy}
          className="flex w-full items-center justify-center gap-2.5 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-[#0A0A0D] hover:bg-white/90 disabled:opacity-60 transition-colors"
        >
          {googleLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <span className="font-mono text-xs font-bold text-[#E25436]">G</span>
          )}
          Continue with Google
        </motion.button>

        <div className="flex items-center gap-3 text-[11px] font-mono uppercase tracking-wider text-white/50">
          <span className="h-px flex-1 bg-white/15" />
          <span>or email</span>
          <span className="h-px flex-1 bg-white/15" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignUp && (
            <div>
              <label className="block text-xs font-medium text-white/70">
                Full name (optional)
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Maya Lin"
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-[16px] md:text-sm text-white placeholder-white/40 focus:border-[#E25436] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-white/70">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@gmail.com"
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-[16px] md:text-sm text-white placeholder-white/40 focus:border-[#E25436] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-white/70">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-[16px] md:text-sm text-white placeholder-white/40 focus:border-[#E25436] focus:outline-none"
            />
          </div>

          <motion.button
            type="submit"
            disabled={loading}
            whileTap={{ scale: 0.98 }}
            transition={springSnappy}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-[#0D0D0F] hover:bg-zinc-200 disabled:opacity-60 transition-colors"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {isSignUp ? "Create account" : "Sign in"}
          </motion.button>
        </form>

        <div className="border-t border-white/10 pt-4 text-center text-xs text-zinc-400">
          {isSignUp ? "Already have an account?" : "New to AIwrapped?"}{" "}
          <button
            type="button"
            onClick={() => {
              setIsSignUp(!isSignUp);
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className="font-semibold text-white hover:text-zinc-300 transition-colors"
          >
            {isSignUp ? "Sign in" : "Create one"}
          </button>
        </div>
      </div>
    </main>
  );
}
