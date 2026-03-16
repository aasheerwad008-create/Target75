"use client";

import { motion, useMotionValue, useTransform, animate } from "framer-motion";
import { useEffect } from "react";

interface ProgressRingProps {
  percentage: number;
  size?: number;
  strokeWidth?: number;
}

/** Returns Tailwind color classes based on attendance percentage */
function getColors(pct: number) {
  if (pct >= 80) {
    return {
      stroke: "#10b981", // emerald-500
      textClass: "text-emerald-400",
      glowClass: "shadow-emerald-500/30",
      label: "You're in the Safe Zone! 🎉",
      labelClass: "text-emerald-400",
    };
  }
  if (pct >= 75) {
    return {
      stroke: "#f59e0b", // amber-500
      textClass: "text-amber-400",
      glowClass: "shadow-amber-500/30",
      label: "Warning Zone – Stay Alert! ⚠️",
      labelClass: "text-amber-400",
    };
  }
  return {
    stroke: "#ef4444", // red-500
    textClass: "text-red-400",
    glowClass: "shadow-red-500/30",
    label: "Danger Zone – Take Action! 🚨",
    labelClass: "text-red-400",
  };
}

export default function ProgressRing({
  percentage,
  size = 280,
  strokeWidth = 18,
}: ProgressRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const cx = size / 2;
  const cy = size / 2;

  // Animated percentage counter
  const count = useMotionValue(0);
  const displayValue = useTransform(count, (v) => v.toFixed(1));

  // Animated stroke dash offset
  const progress = useMotionValue(circumference);
  const targetOffset = circumference - (percentage / 100) * circumference;

  useEffect(() => {
    const countAnim = animate(count, percentage, {
      duration: 1.8,
      ease: "easeOut",
    });
    const progressAnim = animate(progress, targetOffset, {
      duration: 1.8,
      ease: "easeOut",
    });
    return () => {
      countAnim.stop();
      progressAnim.stop();
    };
  }, [percentage, count, progress, targetOffset]);

  const { stroke, textClass, label, labelClass } = getColors(percentage);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          className="-rotate-90"
          viewBox={`0 0 ${size} ${size}`}
        >
          {/* Background track */}
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            stroke="#1e1e2e"
            strokeWidth={strokeWidth}
            fill="none"
          />
          {/* Animated progress arc */}
          <motion.circle
            cx={cx}
            cy={cy}
            r={radius}
            stroke={stroke}
            strokeWidth={strokeWidth}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={circumference}
            style={{ strokeDashoffset: progress }}
            filter={`drop-shadow(0 0 8px ${stroke}80)`}
          />
          {/* Target 75% marker */}
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            stroke="#6366f1"
            strokeWidth={3}
            fill="none"
            strokeDasharray={`${(75 / 100) * circumference} ${circumference}`}
            strokeDashoffset={0}
            strokeLinecap="round"
            opacity={0.5}
          />
        </svg>

        {/* Center text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.span className={`text-5xl font-black tracking-tight ${textClass}`}>
            {displayValue}
          </motion.span>
          <span className="mt-1 text-xs font-semibold uppercase tracking-widest text-gray-500">
            Overall
          </span>
          <span className="mt-0.5 text-[11px] text-gray-600">Target: 75%</span>
        </div>
      </div>

      <motion.p
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8, duration: 0.5 }}
        className={`text-sm font-semibold ${labelClass}`}
      >
        {label}
      </motion.p>
    </div>
  );
}
