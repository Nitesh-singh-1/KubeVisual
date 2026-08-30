"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Search, Terminal, BookOpen, Target, Sparkles, Layers, RefreshCw, X } from "lucide-react";
import { MASTER_CURRICULUM } from "@/data/curriculum";
import { MISSIONS } from "@/data/missions";
import { SCENARIOS } from "@/lib/kubernetes/scenarios";
import { getKubernetesProvider } from "@/lib/kubernetes/simulated-provider";
import { useProgressStore } from "@/lib/storage/progress-store";

export interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectResource?: (kind: string) => void;
}

export function CommandPalette({ isOpen, onClose, onSelectResource }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const setCurrentScenario = useProgressStore((s) => s.setCurrentScenario);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        isOpen ? onClose() : null;
      }
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const items = useMemo(() => {
    const list: Array<{
      id: string;
      title: string;
      subtitle: string;
      category: "Curriculum" | "Missions" | "Resources" | "Scenarios" | "Actions";
      icon: React.ReactNode;
      action: () => void;
    }> = [];

    // Curriculum
    MASTER_CURRICULUM.forEach((ch) => {
      list.push({
        id: `ch-${ch.id}`,
        title: `Chapter ${ch.number}: ${ch.title}`,
        subtitle: ch.shortDescription,
        category: "Curriculum",
        icon: <BookOpen className="w-4 h-4 text-sky-400" />,
        action: () => {
          router.push(`/playground?chapter=${ch.id}`);
          onClose();
        },
      });
    });

    // Missions
    MISSIONS.forEach((m) => {
      list.push({
        id: `m-${m.id}`,
        title: `Mission ${m.number}: ${m.title}`,
        subtitle: m.tagline,
        category: "Missions",
        icon: <Target className="w-4 h-4 text-amber-400" />,
        action: () => {
          router.push(`/playground?mission=${m.id}`);
          onClose();
        },
      });
    });

    // Resources
    const resources = ["Pods", "Deployments", "Services", "Nodes", "ConfigMaps", "Secrets", "Namespaces", "Jobs"];
    resources.forEach((r) => {
      list.push({
        id: `res-${r.toLowerCase()}`,
        title: `Explore ${r}`,
        subtitle: `Inspect live ${r} in the simulated cluster`,
        category: "Resources",
        icon: <Layers className="w-4 h-4 text-emerald-400" />,
        action: () => {
          if (onSelectResource) onSelectResource(r.toLowerCase());
          router.push(`/playground?tab=explorer&resource=${r.toLowerCase()}`);
          onClose();
        },
      });
    });

    // Scenarios
    SCENARIOS.forEach((s) => {
      list.push({
        id: `scen-${s.id}`,
        title: `Load Scenario: ${s.title}`,
        subtitle: s.description,
        category: "Scenarios",
        icon: <Sparkles className="w-4 h-4 text-purple-400" />,
        action: () => {
          const provider = getKubernetesProvider();
          provider.loadScenario(s.id);
          setCurrentScenario(s.id);
          router.push("/playground");
          onClose();
        },
      });
    });

    // Actions
    list.push({
      id: "act-reset",
      title: "Reset Cluster to Clean State",
      subtitle: "Clear all user-created workloads and reset to initial nodes",
      category: "Actions",
      icon: <RefreshCw className="w-4 h-4 text-rose-400" />,
      action: () => {
        const provider = getKubernetesProvider();
        provider.resetCluster("all");
        router.push("/playground");
        onClose();
      },
    });

    if (!query.trim()) return list.slice(0, 15);

    const q = query.toLowerCase();
    return list.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [query, router, onClose, onSelectResource, setCurrentScenario]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const handleKeyDownList = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, items.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + items.length) % Math.max(1, items.length));
    } else if (e.key === "Enter" && items[selectedIndex]) {
      e.preventDefault();
      items[selectedIndex].action();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4">
      <div className="fixed inset-0 bg-black/75 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <div className="relative w-full max-w-2xl bg-surface-100 border border-border-subtle rounded-2xl shadow-2xl overflow-hidden z-10 animate-scale-in flex flex-col max-h-[75vh]">
        {/* Search bar */}
        <div className="flex items-center px-4 py-3.5 border-b border-border-subtle bg-surface-200/50">
          <Search className="w-5 h-5 text-slate-400 mr-3" />
          <input
            type="text"
            autoFocus
            placeholder="Search chapters, missions, commands, resources, scenarios... (Esc to close)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDownList}
            className="flex-1 bg-transparent text-sm text-slate-100 placeholder-slate-500 focus:outline-none"
          />
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-200">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results List */}
        <div className="overflow-y-auto p-2 space-y-1 divide-y divide-border-subtle/30">
          {items.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-sm">
              No matching items found for &quot;{query}&quot;
            </div>
          ) : (
            items.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  onClick={item.action}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`w-full flex items-center justify-between p-3 rounded-xl text-left transition-all ${
                    isSelected ? "bg-blue-600/15 border border-blue-500/30 text-white" : "text-slate-300 hover:bg-surface-50"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2 rounded-lg bg-surface-200 border border-border-subtle/50">
                      {item.icon}
                    </div>
                    <div className="truncate">
                      <div className="text-sm font-medium text-slate-100 truncate">{item.title}</div>
                      <div className="text-xs text-slate-400 truncate">{item.subtitle}</div>
                    </div>
                  </div>
                  <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-surface-200 border border-border-subtle text-slate-400">
                    {item.category}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="px-4 py-2 border-t border-border-subtle bg-surface-200/30 flex items-center justify-between text-[11px] text-slate-400">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-surface-50 border border-border-subtle font-mono text-[10px]">↑</kbd>{" "}
              <kbd className="px-1.5 py-0.5 rounded bg-surface-50 border border-border-subtle font-mono text-[10px]">↓</kbd> to navigate
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-surface-50 border border-border-subtle font-mono text-[10px]">↵</kbd> to select
            </span>
          </div>
          <span>
            <kbd className="px-1.5 py-0.5 rounded bg-surface-50 border border-border-subtle font-mono text-[10px]">ESC</kbd> to dismiss
          </span>
        </div>
      </div>
    </div>
  );
}
