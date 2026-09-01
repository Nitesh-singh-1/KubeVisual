"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Boxes,
  Terminal,
  BookOpen,
  Target,
  FileCode,
  RotateCcw,
  Sparkles,
  Command,
  HelpCircle,
  CheckCircle2,
  ChevronDown,
  Layers,
  Volume2,
  VolumeX,
  Trophy,
  Stethoscope,
} from "lucide-react";
import { Button } from "../common/Button";
import { Badge } from "../common/Badge";
import { Modal } from "../common/Modal";
import { CommandPalette } from "../common/CommandPalette";
import { AchievementsModal } from "../gamification/AchievementsModal";
import { getKubernetesProvider } from "@/lib/kubernetes/simulated-provider";
import { SCENARIOS } from "@/lib/kubernetes/scenarios";
import { useProgressStore } from "@/lib/storage/progress-store";
import { MASTER_CURRICULUM } from "@/data/curriculum";
import { MISSIONS } from "@/data/missions";
import { analyzeClusterState } from "@/lib/diagnostics/analyzer";
import { soundEffects } from "@/lib/audio/sound-effects";

export function Header() {
  const pathname = usePathname();
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [isCmdPaletteOpen, setIsCmdPaletteOpen] = useState(false);
  const [isAchievementsOpen, setIsAchievementsOpen] = useState(false);
  const [currentNs, setCurrentNs] = useState("default");
  const [namespaces, setNamespaces] = useState<string[]>(["default", "kube-system"]);
  const [criticalIssuesCount, setCriticalIssuesCount] = useState(0);

  const {
    beginnerMode,
    toggleBeginnerMode,
    currentScenario,
    setCurrentScenario,
    xp,
    getLevelInfo,
    soundEnabled,
    toggleSound,
    getOverallProgressPercentage,
  } = useProgressStore();

  const progressPercent = getOverallProgressPercentage(MASTER_CURRICULUM.length, MISSIONS.length);
  const { currentLevel } = getLevelInfo();

  useEffect(() => {
    const provider = getKubernetesProvider();
    const unsubscribe = provider.subscribe((state) => {
      setCurrentNs(state.currentNamespace);
      setNamespaces(state.namespaces.map((n) => n.metadata.name));
      const report = analyzeClusterState(state);
      setCriticalIssuesCount(report.criticalCount);
    });
    return () => unsubscribe();
  }, []);

  const handleNamespaceChange = (ns: string) => {
    soundEffects.playClick();
    const provider = getKubernetesProvider();
    provider.setCurrentNamespace(ns);
  };

  const handleScenarioChange = (scenId: string) => {
    soundEffects.playClick();
    const provider = getKubernetesProvider();
    provider.loadScenario(scenId);
    setCurrentScenario(scenId);
  };

  const handleReset = (scope: "all" | "namespace") => {
    soundEffects.playHeal();
    const provider = getKubernetesProvider();
    provider.resetCluster(scope, currentNs);
    setIsResetModalOpen(false);
  };

  const navLinks = [
    { href: "/playground", label: "Playground", icon: <Terminal className="w-4 h-4" /> },
    { href: "/curriculum", label: "Curriculum", icon: <BookOpen className="w-4 h-4" /> },
    { href: "/missions", label: "Missions", icon: <Target className="w-4 h-4" /> },
    { href: "/cheat-sheet", label: "Cheat Sheet", icon: <FileCode className="w-4 h-4" /> },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-border-subtle bg-surface-300/80 backdrop-blur-md">
        <div className="flex h-14 items-center justify-between px-3 sm:px-6">
          {/* Left: Brand & Cluster Badge */}
          <div className="flex items-center gap-3 sm:gap-4">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-sky-500 flex items-center justify-center shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform">
                <Boxes className="w-5 h-5 text-white" />
              </div>
              <div className="flex flex-col">
                <span className="font-bold text-sm tracking-tight text-white flex items-center gap-1.5">
                  KubeVisual
                  <span className="text-[10px] uppercase font-mono px-1.5 py-0.2 rounded bg-sky-500/10 text-sky-400 border border-sky-500/20">
                    Playground
                  </span>
                </span>
              </div>
            </Link>

            <div className="hidden lg:flex items-center gap-2 border-l border-border-subtle pl-4">
              <Badge variant="success" size="sm" dot pulse>
                SIMULATED CLUSTER
              </Badge>
              <span className="text-[11px] font-mono text-slate-400">v1.30.2</span>
            </div>
          </div>

          {/* Center: Nav links */}
          <nav className="hidden md:flex items-center gap-1 bg-surface-200/50 p-1 rounded-xl border border-border-subtle/50">
            {navLinks.map((link) => {
              const isActive = pathname === link.href || (link.href !== "/" && pathname.startsWith(link.href));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                    isActive
                      ? "bg-blue-600/20 text-sky-300 border border-blue-500/30 font-semibold"
                      : "text-slate-400 hover:text-slate-200 hover:bg-surface-50"
                  }`}
                >
                  {link.icon}
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Controls, Doctor Pill, XP Modal, Sound, Reset */}
          <div className="flex items-center gap-2">
            {/* Namespace Selector */}
            <div className="hidden sm:flex items-center gap-1.5 bg-surface-200 border border-border-subtle rounded-lg px-2.5 py-1 text-xs text-slate-300">
              <span className="text-slate-400 text-[11px]">ns:</span>
              <select
                value={currentNs}
                onChange={(e) => handleNamespaceChange(e.target.value)}
                className="bg-transparent font-mono text-xs text-sky-400 focus:outline-none cursor-pointer"
              >
                {namespaces.map((ns) => (
                  <option key={ns} value={ns} className="bg-surface-100 text-slate-200">
                    {ns}
                  </option>
                ))}
              </select>
            </div>

            {/* Scenario Selector */}
            <div className="hidden xl:flex items-center gap-1.5 bg-surface-200 border border-border-subtle rounded-lg px-2.5 py-1 text-xs text-slate-300">
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              <select
                value={currentScenario}
                onChange={(e) => handleScenarioChange(e.target.value)}
                className="bg-transparent text-xs text-purple-300 focus:outline-none cursor-pointer"
              >
                {SCENARIOS.map((sc) => (
                  <option key={sc.id} value={sc.id} className="bg-surface-100 text-slate-200">
                    {sc.title}
                  </option>
                ))}
              </select>
            </div>

            {/* KubeDoctor Health Pill (in Playground) */}
            <Link
              href="/playground?tab=doctor"
              className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-medium border transition-colors ${
                criticalIssuesCount > 0
                  ? "bg-rose-500/10 text-rose-300 border-rose-500/30 animate-pulse"
                  : "bg-surface-200 text-slate-400 border-border-subtle hover:text-emerald-300"
              }`}
              title="KubeDoctor Cluster Health Audit"
            >
              <Stethoscope className="w-3.5 h-3.5 text-emerald-400" />
              <span>Doctor {criticalIssuesCount > 0 ? `(${criticalIssuesCount} 🔴)` : "✓"}</span>
            </Link>

            {/* XP & Achievements Pill */}
            <button
              onClick={() => {
                soundEffects.playClick();
                setIsAchievementsOpen(true);
              }}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-200 border border-border-subtle hover:border-amber-500/50 hover:bg-surface-100 transition-all group"
              title="View XP & Badges"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-400 group-hover:scale-110 transition-transform" />
              <span className="text-xs font-mono font-bold text-amber-300">{xp} XP</span>
            </button>

            {/* Sound Toggle */}
            <button
              onClick={toggleSound}
              title={soundEnabled ? "Mute Sound Effects" : "Enable Sound Effects"}
              className="p-1.5 rounded-lg bg-surface-200 border border-border-subtle hover:text-white text-slate-400 transition-colors"
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-sky-400" /> : <VolumeX className="w-3.5 h-3.5 text-slate-500" />}
            </button>

            {/* Reset Cluster Button */}
            <Button
              variant="outline"
              size="sm"
              icon={<RotateCcw className="w-3.5 h-3.5 text-rose-400" />}
              onClick={() => setIsResetModalOpen(true)}
              title="Reset Cluster"
            >
              <span className="hidden sm:inline">Reset</span>
            </Button>

            {/* Command Palette Trigger */}
            <Button
              variant="secondary"
              size="sm"
              icon={<Command className="w-3.5 h-3.5 text-slate-400" />}
              onClick={() => setIsCmdPaletteOpen(true)}
              className="gap-1.5 font-mono text-xs hidden sm:flex"
            >
              <kbd className="text-[10px] px-1 py-0.5 rounded bg-surface-50 border border-border-subtle text-slate-400">
                ⌘K
              </kbd>
            </Button>
          </div>
        </div>
      </header>

      {/* Global Command Palette */}
      <CommandPalette isOpen={isCmdPaletteOpen} onClose={() => setIsCmdPaletteOpen(false)} />

      {/* Achievements & XP Modal */}
      <AchievementsModal isOpen={isAchievementsOpen} onClose={() => setIsAchievementsOpen(false)} />

      {/* Reset Confirmation Modal */}
      <Modal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        title="Reset Kubernetes Environment"
        description="Choose the scope of resources you wish to clear."
        maxWidth="md"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs leading-relaxed">
            ⚠️ <strong>Warning:</strong> Resetting will permanently purge active Pods, Deployments, and Services in the selected scope and return the cluster to a clean state.
          </div>

          <div className="grid grid-cols-1 gap-3">
            <button
              onClick={() => handleReset("namespace")}
              className="p-3.5 rounded-xl bg-surface-200 border border-border-subtle hover:border-slate-500 hover:bg-surface-50 text-left transition-all"
            >
              <div className="text-sm font-semibold text-slate-100">Reset Namespace &quot;{currentNs}&quot; Only</div>
              <div className="text-xs text-slate-400 mt-1">
                Deletes all user workloads in &apos;{currentNs}&apos; while keeping other namespaces and nodes intact.
              </div>
            </button>

            <button
              onClick={() => handleReset("all")}
              className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 hover:bg-rose-500/20 text-left transition-all"
            >
              <div className="text-sm font-semibold text-rose-200">Reset Entire Cluster</div>
              <div className="text-xs text-rose-300/80 mt-1">
                Restores the pristine cluster: 1 Control Plane, 2 Worker nodes, and core kube-system components.
              </div>
            </button>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-border-subtle">
            <Button variant="ghost" size="sm" onClick={() => setIsResetModalOpen(false)}>
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
