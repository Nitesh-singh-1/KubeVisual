import React from "react";
import { Sparkles, ArrowRight } from "lucide-react";

export interface CommandBreakdownProps {
  breakdown: {
    cli: string;
    verb: string;
    resource?: string;
    name?: string;
    flags: Record<string, string | boolean>;
    explanation: string;
  };
}

export function CommandBreakdown({ breakdown }: CommandBreakdownProps) {
  const flagsList = Object.entries(breakdown.flags || {}).filter(
    ([k, v]) => v !== undefined && v !== false && k !== "fromLiteral"
  );

  return (
    <div className="my-2.5 p-3 rounded-xl bg-surface-200/90 border border-sky-500/20 text-xs shadow-inner animate-fade-in">
      <div className="flex items-center gap-1.5 font-semibold text-sky-400 mb-2">
        <Sparkles className="w-3.5 h-3.5" />
        <span>COMMAND BREAKDOWN (Beginner Mode)</span>
      </div>

      {/* Visual Token Ribbon */}
      <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] mb-2.5">
        <span className="px-2 py-0.5 rounded bg-blue-600/20 border border-blue-500/30 text-blue-300 font-bold">
          {breakdown.cli}
        </span>
        <ArrowRight className="w-3 h-3 text-slate-500" />
        <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/30 text-amber-300">
          {breakdown.verb}
        </span>

        {breakdown.resource && (
          <>
            <ArrowRight className="w-3 h-3 text-slate-500" />
            <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/30 text-emerald-300">
              {breakdown.resource}
            </span>
          </>
        )}

        {breakdown.name && (
          <>
            <ArrowRight className="w-3 h-3 text-slate-500" />
            <span className="px-2 py-0.5 rounded bg-purple-500/20 border border-purple-500/30 text-purple-300">
              {breakdown.name}
            </span>
          </>
        )}

        {flagsList.map(([k, v]) => (
          <span
            key={k}
            className="px-2 py-0.5 rounded bg-slate-700/60 border border-slate-600 text-slate-300 text-[10px]"
          >
            --{k}{typeof v === "boolean" ? "" : `=${v}`}
          </span>
        ))}
      </div>

      <div className="text-slate-300 text-[11px] leading-relaxed border-t border-border-subtle/60 pt-2">
        💡 <strong>What this does:</strong> {breakdown.explanation}
      </div>
    </div>
  );
}
