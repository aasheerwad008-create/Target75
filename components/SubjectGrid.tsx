"use client";

import { motion } from "framer-motion";
import { SubjectData } from "@/lib/mockData";

interface SubjectGridProps {
  subjects: SubjectData[];
}

function getBarColor(pct: number): string {
  if (pct >= 80) return "bg-gradient-to-r from-emerald-600 to-emerald-400";
  if (pct >= 75) return "bg-gradient-to-r from-amber-600 to-amber-400";
  return "bg-gradient-to-r from-red-600 to-red-400";
}

function getTextColor(pct: number): string {
  if (pct >= 80) return "text-emerald-400";
  if (pct >= 75) return "text-amber-400";
  return "text-red-400";
}

function getStatusBadge(pct: number): { label: string; className: string } {
  if (pct >= 80) return { label: "Safe", className: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" };
  if (pct >= 75) return { label: "OK", className: "bg-amber-500/15 text-amber-400 border-amber-500/30" };
  return { label: "Low", className: "bg-red-500/15 text-red-400 border-red-500/30" };
}

export default function SubjectGrid({ subjects }: SubjectGridProps) {
  return (
    <div className="space-y-3">
      {subjects.map((subject, i) => {
        const badge = getStatusBadge(subject.percentage);
        return (
          <motion.div
            key={subject.subject_code}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 + i * 0.07, duration: 0.4 }}
            className="rounded-2xl border border-white/5 bg-white/3 p-4 backdrop-blur-sm hover:border-white/10 transition"
          >
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {/* Subject code badge */}
                <span className="shrink-0 rounded-lg bg-white/8 px-2.5 py-1 text-xs font-mono font-bold text-gray-300 border border-white/10">
                  {subject.subject_code}
                </span>
                <span className="truncate text-sm font-medium text-gray-200">
                  {subject.subject_name}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span
                  className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${badge.className}`}
                >
                  {badge.label}
                </span>
                <span className={`text-sm font-bold tabular-nums ${getTextColor(subject.percentage)}`}>
                  {subject.percentage.toFixed(1)}%
                </span>
              </div>
            </div>

            {/* Progress bar */}
            <div className="relative h-2 w-full overflow-hidden rounded-full bg-white/8">
              {/* 75% target marker */}
              <div
                className="absolute top-0 z-10 h-full w-0.5 bg-violet-400/60"
                style={{ left: "75%" }}
                title="75% target"
              />
              <motion.div
                className={`h-full rounded-full ${getBarColor(subject.percentage)}`}
                initial={{ width: 0 }}
                animate={{ width: `${subject.percentage}%` }}
                transition={{ delay: 0.5 + i * 0.07, duration: 0.8, ease: "easeOut" }}
              />
            </div>

            {/* Footer stats */}
            <div className="mt-2 flex items-center justify-between text-[11px] text-gray-600">
              <span>
                {subject.attended_classes}/{subject.total_classes} classes
              </span>
              {subject.percentage < 75 ? (
                <span className="text-red-500">
                  Need {computeNeeded(subject.attended_classes, subject.total_classes)} more to reach 75%
                </span>
              ) : (
                <span className="text-emerald-600">
                  Can miss {computeSafeMiss(subject.attended_classes, subject.total_classes)} classes
                </span>
              )}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

function computeNeeded(attended: number, total: number, target = 0.75): number {
  return Math.max(0, Math.ceil((target * total - attended) / (1 - target)));
}

function computeSafeMiss(attended: number, total: number, target = 0.75): number {
  return Math.max(0, Math.floor(attended / target - total));
}
