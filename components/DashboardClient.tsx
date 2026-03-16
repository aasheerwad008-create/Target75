"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import {
  LogOut,
  RefreshCw,
  Bell,
  GraduationCap,
  Calendar,
  Clock,
} from "lucide-react";
import ProgressRing from "@/components/ProgressRing";
import InsightsCards from "@/components/InsightsCards";
import SubjectGrid from "@/components/SubjectGrid";
import { StudentData } from "@/lib/mockData";

interface DashboardClientProps {
  data: StudentData;
  htNo: string;
}

export default function DashboardClient({ data, htNo }: DashboardClientProps) {
  const syncedDate = new Date(data.last_synced);
  const formattedSync = syncedDate.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white">
      {/* Background glow */}
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute left-1/4 top-0 h-[600px] w-[600px] -translate-y-1/2 rounded-full bg-violet-600/8 blur-[140px]" />
        <div className="absolute right-1/4 bottom-0 h-[400px] w-[400px] translate-y-1/2 rounded-full bg-indigo-600/8 blur-[120px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
        {/* ── Header ─────────────────────────────────────────────── */}
        <motion.header
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8 flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600">
              <GraduationCap className="h-5 w-5 text-white" strokeWidth={1.5} />
            </div>
            <div>
              <h1 className="text-lg font-black tracking-tight text-white">
                Target<span className="text-violet-400">75</span>
              </h1>
              <p className="text-xs text-gray-500 font-mono">{htNo}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-gray-400 transition hover:border-white/20 hover:text-white"
              title="Alerts"
            >
              <Bell className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Alerts</span>
            </button>
            <Link
              href="/"
              className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-gray-400 transition hover:border-white/20 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Switch Student</span>
            </Link>
          </div>
        </motion.header>

        {/* ── Student Meta Bar ────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.15, duration: 0.5 }}
          className="mb-8 flex flex-wrap items-center gap-3"
        >
          <MetaBadge icon={<Calendar className="h-3.5 w-3.5" />} label={`Sem: ${data.semester}`} />
          <MetaBadge icon={<GraduationCap className="h-3.5 w-3.5" />} label={`${data.branch} – Section ${data.section}`} />
          <MetaBadge
            icon={<RefreshCw className="h-3.5 w-3.5" />}
            label={`Synced: ${formattedSync}`}
            dimmed
          />
          <MetaBadge
            icon={<Clock className="h-3.5 w-3.5" />}
            label="Next sync: Tonight 8 PM"
            dimmed
          />
        </motion.div>

        {/* ── Hero Section – Circular Progress Ring ───────────────── */}
        <motion.section
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2, duration: 0.6 }}
          className="mb-8 flex justify-center rounded-3xl border border-white/8 bg-white/3 p-8 backdrop-blur-sm"
        >
          <ProgressRing percentage={data.overall_percentage} />
        </motion.section>

        {/* ── Actionable Insights ──────────────────────────────────── */}
        <section className="mb-8">
          <SectionTitle title="Actionable Insights" subtitle="What you need to do right now" />
          <InsightsCards
            status={data.status}
            safeMiss={data.safe_to_miss}
            needAttend={data.need_to_attend}
            percentage={data.overall_percentage}
            attended={data.overall_attended}
            total={data.overall_total}
          />
        </section>

        {/* ── Subject-Wise Breakdown ───────────────────────────────── */}
        <section className="mb-8">
          <SectionTitle
            title="Subject-Wise Breakdown"
            subtitle="Individual attendance with 75% target marker"
          />
          <SubjectGrid subjects={data.subjects} />
        </section>

        {/* ── Footer ──────────────────────────────────────────────── */}
        <footer className="mt-12 border-t border-white/5 pt-6 text-center text-xs text-gray-700">
          <p>
            Target75 is a read-only intelligence layer. It never modifies data on the official portal.
          </p>
          <p className="mt-1">
            Data synced nightly via Vignan ITS • Powered by Supabase & GitHub Actions
          </p>
        </footer>
      </div>
    </div>
  );
}

// ─── Small helper components ────────────────────────────────────────────────

function MetaBadge({
  icon,
  label,
  dimmed = false,
}: {
  icon: React.ReactNode;
  label: string;
  dimmed?: boolean;
}) {
  return (
    <span
      className={`flex items-center gap-1.5 rounded-lg border border-white/8 bg-white/4 px-2.5 py-1 text-xs ${
        dimmed ? "text-gray-600" : "text-gray-400"
      }`}
    >
      {icon}
      {label}
    </span>
  );
}

function SectionTitle({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div className="mb-4">
      <h2 className="text-lg font-bold text-white">{title}</h2>
      <p className="text-xs text-gray-500">{subtitle}</p>
    </div>
  );
}
