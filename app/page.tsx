"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { GraduationCap, ArrowRight, Loader2, AlertCircle } from "lucide-react";

// Regex to validate HT No. format (e.g. 24891A6601, 23481A05B2)
const HT_NO_REGEX = /^[0-9]{5}[A-Z][0-9A-Z]{4}$/i;

export default function LoginPage() {
  const router = useRouter();
  const [htNo, setHtNo] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = htNo.trim().toUpperCase();

    if (!HT_NO_REGEX.test(trimmed)) {
      setError("Please enter a valid HT No. (e.g. 24891A6601)");
      return;
    }

    setError("");
    setLoading(true);

    // Simulate authentication — replace with real Supabase query
    await new Promise((r) => setTimeout(r, 800));
    router.push(`/dashboard/${trimmed}`);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0a0a0f] px-4">
      {/* Background glow effect */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute left-1/2 top-1/4 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-600/10 blur-[120px]" />
        <div className="absolute right-1/4 bottom-1/4 h-[350px] w-[350px] rounded-full bg-indigo-600/10 blur-[100px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 32 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="relative z-10 w-full max-w-md"
      >
        {/* Logo / Brand */}
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 shadow-lg shadow-violet-500/30">
            <GraduationCap className="h-8 w-8 text-white" strokeWidth={1.5} />
          </div>
          <h1 className="text-4xl font-black tracking-tight text-white">
            Target<span className="text-violet-400">75</span>
          </h1>
          <p className="text-sm text-gray-400">
            Your intelligent attendance guardian
          </p>
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-white/10 bg-white/5 p-8 shadow-2xl backdrop-blur-md">
          <h2 className="mb-1 text-xl font-bold text-white">Welcome Back</h2>
          <p className="mb-6 text-sm text-gray-400">
            Enter your Hall Ticket Number to view your attendance dashboard.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="htno"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-widest text-gray-400"
              >
                Hall Ticket No.
              </label>
              <input
                id="htno"
                type="text"
                value={htNo}
                onChange={(e) => {
                  setHtNo(e.target.value);
                  setError("");
                }}
                placeholder="e.g. 24891A6601"
                maxLength={10}
                autoComplete="off"
                spellCheck={false}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 font-mono text-lg uppercase tracking-widest text-white placeholder:text-gray-600 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/30"
              />
              {error && (
                <motion.p
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-2 flex items-center gap-1.5 text-xs text-red-400"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  {error}
                </motion.p>
              )}
            </div>

            <motion.button
              type="submit"
              disabled={loading || htNo.trim().length === 0}
              whileTap={{ scale: 0.97 }}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-3 font-semibold text-white shadow-lg shadow-violet-500/25 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Fetching your data…
                </>
              ) : (
                <>
                  View My Dashboard
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </motion.button>
          </form>
        </div>

        <p className="mt-6 text-center text-xs text-gray-600">
          Data is synced nightly from the official Vignan portal.
          <br />
          Target75 is read-only and never modifies official records.
        </p>
      </motion.div>
    </div>
  );
}
