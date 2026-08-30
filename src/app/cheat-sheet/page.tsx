"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  FileCode,
  Search,
  Copy,
  Check,
  Terminal,
  Sparkles,
  ArrowRight,
  ExternalLink,
} from "lucide-react";
import { CHEAT_SHEET, CheatSheetEntry } from "@/data/cheat-sheet";
import { Button } from "@/components/common/Button";
import { Badge } from "@/components/common/Badge";
import { getKubernetesProvider } from "@/lib/kubernetes/simulated-provider";

export default function CheatSheetPage() {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const categories = [
    "all",
    "Cluster Info",
    "Pods & Containers",
    "Deployments & Scaling",
    "Services & Networking",
    "Config & Secrets",
    "Storage",
    "Troubleshooting",
  ];

  const filtered = CHEAT_SHEET.filter((entry) => {
    const matchesCat = selectedCategory === "all" || entry.category === selectedCategory;
    if (!matchesCat) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      entry.command.toLowerCase().includes(q) ||
      entry.description.toLowerCase().includes(q) ||
      entry.tags.some((t) => t.toLowerCase().includes(q))
    );
  });

  const handleCopy = (cmd: string) => {
    navigator.clipboard.writeText(cmd);
    setCopiedCmd(cmd);
    setTimeout(() => setCopiedCmd(null), 2000);
  };

  const handleExecute = async (cmd: string) => {
    const provider = getKubernetesProvider();
    await provider.executeCommand(cmd);
    handleCopy(cmd);
  };

  return (
    <div className="flex-1 flex flex-col h-[calc(100vh-3.5rem)] overflow-hidden bg-[#080c14] p-4 sm:p-6 font-sans">
      {/* Header Bar */}
      <div className="pb-4 border-b border-border-subtle mb-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <FileCode className="w-5 h-5 text-sky-400" />
              <h1 className="text-xl font-bold text-white">Kubectl Command Cheat Sheet</h1>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Instant reference for common Kubernetes operations. One-click copy or execute directly in the playground.
            </p>
          </div>

          <Link href="/playground">
            <Button variant="primary" size="sm" icon={<Terminal className="w-4 h-4" />}>
              Open Playground
            </Button>
          </Link>
        </div>

        {/* Search & Category Filter */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search commands, flags, descriptions (e.g. pods, scale, selector)..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-surface-100 border border-border-subtle rounded-xl pl-9 pr-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500 font-mono"
            />
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  selectedCategory === cat
                    ? "bg-blue-600/20 text-sky-300 border border-blue-500/40 font-semibold"
                    : "bg-surface-200/50 text-slate-400 hover:text-slate-200 border border-border-subtle"
                }`}
              >
                {cat === "all" ? "All Categories" : cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grid of Command Cards */}
      <div className="flex-1 overflow-y-auto pr-1">
        {filtered.length === 0 ? (
          <div className="py-16 text-center text-slate-500 text-xs font-mono">
            No kubectl commands match &quot;{query}&quot;
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filtered.map((item, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-surface-100 border border-border-subtle hover:border-slate-500/80 transition-all flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Badge variant="info" size="sm">
                      {item.category}
                    </Badge>
                  </div>

                  <div className="p-2.5 rounded-lg bg-surface-300 font-mono text-xs text-emerald-400 font-bold break-all select-all">
                    $ {item.command}
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">{item.description}</p>
                </div>

                <div className="pt-2 border-t border-border-subtle/50 flex items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1">
                    {item.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-surface-200 text-slate-400"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <Button
                      variant="secondary"
                      size="xs"
                      icon={copiedCmd === item.command ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      onClick={() => handleCopy(item.command)}
                    >
                      {copiedCmd === item.command ? "Copied" : "Copy"}
                    </Button>
                    <Button
                      variant="primary"
                      size="xs"
                      icon={<Terminal className="w-3 h-3" />}
                      onClick={() => handleExecute(item.command)}
                    >
                      Run
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
