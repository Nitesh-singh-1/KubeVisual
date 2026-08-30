"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Terminal as TerminalIcon,
  Trash2,
  Copy,
  Check,
  Sparkles,
  HelpCircle,
  CornerDownLeft,
  Lightbulb,
} from "lucide-react";
import { getKubernetesProvider } from "@/lib/kubernetes/simulated-provider";
import { CommandExecutionResult, WhyExplanation } from "@/lib/kubernetes/types";
import { useProgressStore } from "@/lib/storage/progress-store";
import { CommandBreakdown } from "./CommandBreakdown";
import { WhyExplainerModal } from "../timeline/WhyExplainer";
import { RESOURCE_ALIASES } from "@/lib/kubernetes/parser";

export interface TerminalEntry {
  id: string;
  command: string;
  result: CommandExecutionResult;
  timestamp: Date;
}

export function Terminal({ className }: { className?: string }) {
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<TerminalEntry[]>([
    {
      id: "init-1",
      command: "kubectl cluster-info",
      result: {
        output: `Kubernetes control plane is running at https://192.168.1.10:6443
CoreDNS is running at https://192.168.1.10:6443/api/v1/namespaces/kube-system/services/kube-dns:dns/proxy

Welcome to KubeVisual Terminal! Type kubectl commands below.
Try: 'kubectl get nodes' or 'kubectl run nginx --image=nginx'`,
        exitCode: 0,
      },
      timestamp: new Date(),
    },
  ]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [copied, setCopied] = useState(false);
  const [selectedWhy, setSelectedWhy] = useState<WhyExplanation | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const terminalEndRef = useRef<HTMLDivElement>(null);

  const {
    beginnerMode,
    commandHistory,
    incrementCommandsCount,
  } = useProgressStore();

  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [history]);

  const handleCommandSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = input.trim();
    if (!raw) return;

    if (raw === "clear") {
      setHistory([]);
      setInput("");
      setHistoryIndex(-1);
      return;
    }

    const provider = getKubernetesProvider();
    const result = await provider.executeCommand(raw);

    incrementCommandsCount(raw);

    setHistory((prev) => [
      ...prev,
      {
        id: `cmd-${Date.now()}`,
        command: raw,
        result,
        timestamp: new Date(),
      },
    ]);

    setInput("");
    setHistoryIndex(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (commandHistory.length === 0) return;
      const nextIdx = historyIndex + 1 < commandHistory.length ? historyIndex + 1 : historyIndex;
      setHistoryIndex(nextIdx);
      setInput(commandHistory[nextIdx] || "");
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyIndex > 0) {
        const nextIdx = historyIndex - 1;
        setHistoryIndex(nextIdx);
        setInput(commandHistory[nextIdx] || "");
      } else if (historyIndex === 0) {
        setHistoryIndex(-1);
        setInput("");
      }
    } else if (e.key === "Tab") {
      e.preventDefault();
      handleAutocomplete();
    }
  };

  const handleAutocomplete = () => {
    const trimmed = input.trimStart();
    if (!trimmed) {
      setInput("kubectl ");
      return;
    }
    const parts = trimmed.split(" ");
    if (parts.length === 1 && "kubectl".startsWith(parts[0])) {
      setInput("kubectl ");
      return;
    }
    if (parts[0] === "kubectl") {
      const verbs = ["get", "describe", "create", "run", "expose", "scale", "apply", "delete", "logs", "exec", "explain", "rollout", "cluster-info", "version"];
      if (parts.length === 2) {
        const match = verbs.find((v) => v.startsWith(parts[1]));
        if (match) setInput(`kubectl ${match} `);
      } else if (parts.length === 3 && (parts[1] === "get" || parts[1] === "describe" || parts[1] === "delete")) {
        const res = Object.keys(RESOURCE_ALIASES).find((r) => r.startsWith(parts[2]));
        if (res) setInput(`kubectl ${parts[1]} ${res} `);
      }
    }
  };

  const handleCopyAll = () => {
    const text = history.map((h) => `$ ${h.command}\n${h.result.output}`).join("\n\n");
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const quickSuggestions = [
    "kubectl get nodes",
    "kubectl get pods",
    "kubectl run nginx --image=nginx",
    "kubectl create deployment web --image=nginx",
    "kubectl get services",
    "kubectl get all",
  ];

  return (
    <div className={`flex flex-col h-full bg-[#070b12] border border-border-subtle rounded-xl overflow-hidden shadow-2xl font-mono ${className}`}>
      {/* Terminal Top Bar */}
      <div className="flex items-center justify-between px-3.5 py-2 bg-surface-200/90 border-b border-border-subtle select-none">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 mr-2">
            <div className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
            <div className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
          </div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
            <TerminalIcon className="w-3.5 h-3.5 text-sky-400" />
            <span>Interactive Terminal</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={handleCopyAll}
            title="Copy Output"
            className="p-1 rounded text-slate-400 hover:text-slate-200 hover:bg-surface-50 transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={() => setHistory([])}
            title="Clear Terminal"
            className="p-1 rounded text-slate-400 hover:text-rose-400 hover:bg-surface-50 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Terminal Output Area */}
      <div
        className="flex-1 p-4 overflow-y-auto space-y-4 text-xs leading-relaxed text-slate-200 select-text"
        onClick={() => inputRef.current?.focus()}
      >
        {history.map((entry) => (
          <div key={entry.id} className="space-y-1.5 animate-fade-in">
            {/* Command Header */}
            <div className="flex items-center justify-between gap-2 text-slate-400">
              <div className="flex items-center gap-2">
                <span className="text-emerald-400 font-bold">$</span>
                <span className="text-slate-100 font-semibold">{entry.command}</span>
              </div>
              {entry.result.whyExplanation && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedWhy(entry.result.whyExplanation || null);
                  }}
                  className="flex items-center gap-1 px-2 py-0.5 rounded bg-sky-500/10 border border-sky-500/20 text-[10px] text-sky-300 hover:bg-sky-500/20 hover:text-sky-200 transition-colors"
                >
                  <Lightbulb className="w-3 h-3 text-sky-400" />
                  <span>Why?</span>
                </button>
              )}
            </div>

            {/* Beginner Mode Token Ribbon */}
            {beginnerMode && entry.result.breakdown && (
              <CommandBreakdown breakdown={entry.result.breakdown} />
            )}

            {/* Command Output Text */}
            {entry.result.output && (
              <pre
                className={`p-2.5 rounded-lg bg-surface-300/60 border border-border-subtle/50 font-mono text-[11px] whitespace-pre-wrap ${
                  entry.result.exitCode !== 0 ? "text-rose-300 border-rose-500/20" : "text-slate-300"
                }`}
              >
                {entry.result.output}
              </pre>
            )}
          </div>
        ))}
        <div ref={terminalEndRef} />
      </div>

      {/* Suggested Quick Commands Ribbon */}
      <div className="px-3 py-1.5 bg-surface-300/40 border-t border-border-subtle/40 flex items-center gap-1.5 overflow-x-auto text-[10px]">
        <span className="text-slate-500 whitespace-nowrap">Suggested:</span>
        {quickSuggestions.map((cmd) => (
          <button
            key={cmd}
            onClick={() => setInput(cmd)}
            className="px-2 py-0.5 rounded bg-surface-200 hover:bg-surface-50 border border-border-subtle/60 text-slate-400 hover:text-slate-200 whitespace-nowrap transition-colors"
          >
            {cmd}
          </button>
        ))}
      </div>

      {/* Input Prompt Form */}
      <form
        onSubmit={handleCommandSubmit}
        className="flex items-center gap-2 px-4 py-2.5 bg-surface-200/90 border-t border-border-subtle"
      >
        <span className="text-emerald-400 font-bold select-none text-sm">$</span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="kubectl get pods | run nginx --image=nginx | create deployment... (Tab to autocomplete)"
          className="flex-1 bg-transparent text-xs text-slate-100 placeholder-slate-500 focus:outline-none font-mono"
          autoFocus
        />
        <button
          type="submit"
          disabled={!input.trim()}
          className="p-1 rounded bg-blue-600/20 text-sky-400 hover:bg-blue-600/40 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <CornerDownLeft className="w-3.5 h-3.5" />
        </button>
      </form>

      {/* Causality Modal */}
      <WhyExplainerModal
        explanation={selectedWhy}
        isOpen={selectedWhy !== null}
        onClose={() => setSelectedWhy(null)}
      />
    </div>
  );
}
