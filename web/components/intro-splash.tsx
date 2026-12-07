"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BrandMark } from "./brand-logo";
import { springFluid } from "@/lib/motion";

const INTRO_KEY = "ai_wrapped_intro_seen_v1";

export function IntroSplash() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(INTRO_KEY) === "1") return;
      setVisible(true);
      sessionStorage.setItem(INTRO_KEY, "1");
      const timer = setTimeout(() => setVisible(false), 1250);
      return () => clearTimeout(timer);
    } catch {
      return;
    }
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.04 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          onClick={() => setVisible(false)}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#0A0A0D] px-6 text-center cursor-pointer select-none"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(99,102,241,0.35)_0%,rgba(52,211,153,0.18)_45%,transparent_72%)] blur-2xl"
          />
          <motion.div
            initial={{ scale: 0.72, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={springFluid}
            className="relative z-10 flex items-center gap-3"
          >
            <BrandMark size={48} />
            <div className="text-left">
              <p className="bg-[linear-gradient(120deg,#A5B4FC_0%,#4ADE80_48%,#FB7185_100%)] bg-clip-text text-3xl font-black tracking-[-0.04em] text-transparent">
                AI-Wrapped
              </p>
              <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-zinc-400">
                2026 EDITION
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
