import React from "react";
import { cn } from "@/lib/utils";

export interface ProgressBarProps {
  value: number; // 0 to 100
  label?: string;
  showPercent?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
  color?: "blue" | "emerald" | "purple" | "amber";
}

export function ProgressBar({
  value,
  label,
  showPercent = true,
  size = "md",
  className,
  color = "blue",
}: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, value));

  const heightStyles = {
    sm: "h-1.5",
    md: "h-2.5",
    lg: "h-3.5",
  };

  const colorStyles = {
    blue: "bg-gradient-to-r from-blue-600 to-sky-400",
    emerald: "bg-gradient-to-r from-emerald-600 to-teal-400",
    purple: "bg-gradient-to-r from-purple-600 to-indigo-400",
    amber: "bg-gradient-to-r from-amber-600 to-yellow-400",
  };

  return (
    <div className={cn("w-full", className)}>
      {(label || showPercent) && (
        <div className="flex items-center justify-between text-xs mb-1.5 font-medium">
          {label && <span className="text-slate-300">{label}</span>}
          {showPercent && <span className="text-slate-400 font-mono">{clamped}%</span>}
        </div>
      )}
      <div className={cn("w-full bg-surface-200 rounded-full overflow-hidden border border-border-subtle/50", heightStyles[size])}>
        <div
          className={cn("h-full rounded-full transition-all duration-500 ease-out shadow-sm", colorStyles[color])}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
