"use client";

import { motion } from "framer-motion";
import { CheckCircle2, AlertTriangle, XCircle } from "lucide-react";

interface InsightsCardsProps {
  status: "safe" | "warning" | "danger";
  safeMiss: number | null;
  needAttend: number | null;
  percentage: number;
  attended: number;
  total: number;
}

const TARGET = 75;

export default function InsightsCards({
  status,
  safeMiss,
  needAttend,
  percentage,
  attended,
  total,
}: InsightsCardsProps) {
  const cards = buildCards({ status, safeMiss, needAttend, percentage, attended, total });

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {cards.map((card, i) => (
        <motion.div
          key={card.title}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 + i * 0.1, duration: 0.5 }}
          className={`rounded-2xl border p-5 backdrop-blur-sm ${card.wrapperClass}`}
        >
          <div className="flex items-start gap-3">
            <div className={`mt-0.5 rounded-xl p-2 ${card.iconBg}`}>
              {card.icon}
            </div>
            <div className="flex-1">
              <p className={`text-xs font-semibold uppercase tracking-widest ${card.labelClass}`}>
                {card.label}
              </p>
              <h3 className="mt-1 text-base font-bold text-white leading-snug">
                {card.title}
              </h3>
              <p className="mt-1 text-sm text-gray-400 leading-relaxed">
                {card.body}
              </p>
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

// ─── Card builder helpers ───────────────────────────────────────────────────

interface CardConfig {
  label: string;
  title: string;
  body: string;
  icon: React.ReactNode;
  wrapperClass: string;
  labelClass: string;
  iconBg: string;
}

function buildCards(p: InsightsCardsProps): CardConfig[] {
  const cards: CardConfig[] = [];

  // Card 1 – Main insight based on status
  if (p.status === "safe" && p.safeMiss !== null) {
    cards.push({
      label: "Safe Zone",
      title: `You can miss ${p.safeMiss} more class${p.safeMiss !== 1 ? "es" : ""} safely`,
      body: `Your current attendance (${p.percentage}%) is above the 75% threshold. Keep it up!`,
      icon: <CheckCircle2 className="h-5 w-5 text-emerald-400" />,
      wrapperClass: "border-emerald-500/20 bg-emerald-500/5",
      labelClass: "text-emerald-400",
      iconBg: "bg-emerald-500/10",
    });
  } else if (p.status === "warning" && p.safeMiss !== null) {
    cards.push({
      label: "Warning Zone",
      title: `Only ${p.safeMiss} class${p.safeMiss !== 1 ? "es" : ""} away from danger`,
      body: `You're hovering near 75% (${p.percentage}%). Avoid skipping classes for the next few days.`,
      icon: <AlertTriangle className="h-5 w-5 text-amber-400" />,
      wrapperClass: "border-amber-500/20 bg-amber-500/5",
      labelClass: "text-amber-400",
      iconBg: "bg-amber-500/10",
    });
  } else if (p.needAttend !== null) {
    cards.push({
      label: "Danger Zone",
      title: `Attend the next ${p.needAttend} class${p.needAttend !== 1 ? "es" : ""} continuously`,
      body: `Your attendance (${p.percentage}%) is below 75%. Consistent attendance is critical right now.`,
      icon: <XCircle className="h-5 w-5 text-red-400" />,
      wrapperClass: "border-red-500/20 bg-red-500/5",
      labelClass: "text-red-400",
      iconBg: "bg-red-500/10",
    });
  }

  // Card 2 – How many total classes until you hit 90% (stretch goal)
  const classesFor90 = computeClassesNeeded(p.attended, p.total, 0.9);
  if (classesFor90 !== null && classesFor90 > 0) {
    cards.push({
      label: "Stretch Goal",
      title: `${classesFor90} more classes to reach 90%`,
      body: "Aim high! 90% attendance puts you in the top performer bracket and keeps exam eligibility stress-free.",
      icon: <CheckCircle2 className="h-5 w-5 text-violet-400" />,
      wrapperClass: "border-violet-500/20 bg-violet-500/5",
      labelClass: "text-violet-400",
      iconBg: "bg-violet-500/10",
    });
  } else {
    cards.push({
      label: "Goal Achieved",
      title: "You've hit the 90% stretch goal! 🏆",
      body: `Outstanding! Your ${p.percentage}% attendance places you in the top performer bracket.`,
      icon: <CheckCircle2 className="h-5 w-5 text-violet-400" />,
      wrapperClass: "border-violet-500/20 bg-violet-500/5",
      labelClass: "text-violet-400",
      iconBg: "bg-violet-500/10",
    });
  }

  // Card 3 – Raw stats
  cards.push({
    label: "Stats",
    title: `${p.attended} of ${p.total} classes attended`,
    body: `That's ${p.total - p.attended} classes missed so far. Attendance threshold: ${TARGET}%.`,
    icon: <CheckCircle2 className="h-5 w-5 text-blue-400" />,
    wrapperClass: "border-blue-500/20 bg-blue-500/5",
    labelClass: "text-blue-400",
    iconBg: "bg-blue-500/10",
  });

  // Card 4 – Pro-tip
  cards.push({
    label: "Pro Tip",
    title: "Prioritize high-risk subjects",
    body: "Scroll down to see which subjects are dragging your average down. Focus on those first.",
    icon: <AlertTriangle className="h-5 w-5 text-orange-400" />,
    wrapperClass: "border-orange-500/20 bg-orange-500/5",
    labelClass: "text-orange-400",
    iconBg: "bg-orange-500/10",
  });

  return cards;
}

function computeClassesNeeded(
  attended: number,
  total: number,
  target: number
): number | null {
  if (total <= 0) return null;
  if (attended / total >= target) return null;
  return Math.ceil((target * total - attended) / (1 - target));
}
