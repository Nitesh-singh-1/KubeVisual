"use client";

import React, { useState, useEffect } from "react";
import { Activity, AlertTriangle, CheckCircle2, RotateCcw, Clock } from "lucide-react";
import { getKubernetesProvider } from "@/lib/kubernetes/simulated-provider";
import { KubernetesEvent } from "@/lib/kubernetes/types";
import { Badge } from "../common/Badge";
import { formatAge } from "@/lib/utils";

export function EventTimeline() {
  const [events, setEvents] = useState<KubernetesEvent[]>([]);
  const [filterType, setFilterType] = useState<"all" | "Normal" | "Warning">("all");

  useEffect(() => {
    const provider = getKubernetesProvider();
    const unsubscribe = provider.subscribe((state) => {
      setEvents(state.events);
    });
    return () => unsubscribe();
  }, []);

  const filtered = events.filter((e) => (filterType === "all" ? true : e.type === filterType));

  return (
    <div className="flex flex-col h-full bg-[#080c14] border border-border-subtle rounded-xl overflow-hidden shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-border-subtle bg-surface-200/80">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-sky-400" />
          <span className="text-xs font-semibold text-slate-100">Live Kubernetes Event Stream</span>
          <Badge variant="neutral" size="sm">
            {events.length} events
          </Badge>
        </div>

        <div className="flex items-center gap-1.5">
          {(["all", "Normal", "Warning"] as const).map((type) => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
                filterType === type
                  ? "bg-blue-600/20 text-sky-300 border border-blue-500/30"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Events List */}
      <div className="flex-1 p-3 overflow-y-auto space-y-2 font-mono text-xs">
        {filtered.length === 0 ? (
          <div className="py-12 text-center text-slate-500">No events recorded in cluster timeline.</div>
        ) : (
          filtered.map((ev) => (
            <div
              key={ev.id}
              className={`p-3 rounded-lg border transition-colors ${
                ev.type === "Warning"
                  ? "bg-rose-500/10 border-rose-500/30 text-rose-200"
                  : "bg-surface-200/60 border-border-subtle/70 text-slate-300"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-2">
                  <Badge variant={ev.type === "Normal" ? "info" : "danger"} size="sm">
                    {ev.reason}
                  </Badge>
                  <span className="font-semibold text-slate-100">
                    {ev.object.kind}/{ev.object.name}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-[10px] text-slate-400">
                  <Clock className="w-3 h-3" />
                  <span>{formatAge(ev.timestamp)} ago</span>
                </div>
              </div>
              <p className="text-[11px] leading-relaxed text-slate-300 opacity-90">{ev.message}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
