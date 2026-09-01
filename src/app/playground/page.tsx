"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  Activity,
  Layers,
  FileCode,
  Terminal as TerminalIcon,
  BookOpen,
  Target,
  Sparkles,
  RotateCcw,
  AlignLeft,
  ChevronDown,
  Network,
  Cpu,
  Stethoscope,
  HeartPulse,
} from "lucide-react";
import { VisualTopology } from "@/components/cluster/VisualTopology";
import { ResourceExplorer } from "@/components/explorer/ResourceExplorer";
import { YamlEditor } from "@/components/yaml/YamlEditor";
import { EventTimeline } from "@/components/timeline/EventTimeline";
import { Terminal } from "@/components/terminal/Terminal";
import { LessonViewer } from "@/components/curriculum/LessonViewer";
import { MissionRunner } from "@/components/missions/MissionRunner";
import { NetworkTrafficVisualizer } from "@/components/network/NetworkTrafficVisualizer";
import { ArchitectureVisualizer } from "@/components/internals/ArchitectureVisualizer";
import { KubeDoctor } from "@/components/diagnostics/KubeDoctor";
import { PodLifecycleVisualizer } from "@/components/lifecycle/PodLifecycleVisualizer";
import { MASTER_CURRICULUM, getChapterById } from "@/data/curriculum";
import { getKubernetesProvider } from "@/lib/kubernetes/simulated-provider";
import { useProgressStore } from "@/lib/storage/progress-store";
import { soundEffects } from "@/lib/audio/sound-effects";

function PlaygroundContent() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") || "traffic";
  const initialChapter = searchParams.get("chapter") || "chapter-00-basics";
  const initialMission = searchParams.get("mission") || undefined;
  const initialScenario = searchParams.get("scenario") || undefined;

  const [activeTab, setActiveTab] = useState<string>(initialTab);
  const [selectedChapterId, setSelectedChapterId] = useState<string>(initialChapter);
  const [isTerminalCollapsed, setIsTerminalCollapsed] = useState(false);

  const { setCurrentScenario } = useProgressStore();

  useEffect(() => {
    if (initialScenario) {
      const provider = getKubernetesProvider();
      provider.loadScenario(initialScenario);
      setCurrentScenario(initialScenario);
    }
  }, [initialScenario, setCurrentScenario]);

  const activeChapter = getChapterById(selectedChapterId) || MASTER_CURRICULUM[0];

  const mainTabs = [
    {
      id: "traffic",
      label: "Traffic & Ingress",
      icon: <Network className="w-3.5 h-3.5 text-sky-400 animate-pulse" />,
    },
    {
      id: "topology",
      label: "Topology",
      icon: <Activity className="w-3.5 h-3.5 text-emerald-400" />,
    },
    {
      id: "internals",
      label: "Under The Hood",
      icon: <Cpu className="w-3.5 h-3.5 text-indigo-400" />,
      badge: "NEW",
    },
    {
      id: "doctor",
      label: "KubeDoctor",
      icon: <Stethoscope className="w-3.5 h-3.5 text-emerald-400" />,
      badge: "HEAL",
    },
    {
      id: "lifecycle",
      label: "Pod Lifecycle & Probes",
      icon: <HeartPulse className="w-3.5 h-3.5 text-purple-400" />,
      badge: "NEW",
    },
    {
      id: "explorer",
      label: "Resources",
      icon: <Layers className="w-3.5 h-3.5 text-slate-400" />,
    },
    {
      id: "yaml",
      label: "YAML Editor",
      icon: <FileCode className="w-3.5 h-3.5 text-amber-400" />,
    },
    {
      id: "events",
      label: "Event Stream",
      icon: <AlignLeft className="w-3.5 h-3.5 text-slate-400" />,
    },
    {
      id: "curriculum",
      label: "Curriculum",
      icon: <BookOpen className="w-3.5 h-3.5 text-blue-400" />,
    },
    {
      id: "missions",
      label: "Missions",
      icon: <Target className="w-3.5 h-3.5 text-rose-400" />,
    },
  ];

  const handleTabClick = (tabId: string) => {
    soundEffects.playClick();
    setActiveTab(tabId);
  };

  return (
    <div className="flex-1 flex flex-col h-[calc(100vh-3.5rem)] overflow-hidden bg-[#080c14] font-sans">
      {/* Upper Navigation & Tabs Bar */}
      <div className="flex flex-wrap items-center justify-between px-3 py-1.5 border-b border-border-subtle bg-surface-200/60 gap-2 flex-shrink-0">
        {/* Main Tab Buttons */}
        <div className="flex items-center gap-1 overflow-x-auto">
          {mainTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => handleTabClick(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                  isActive
                    ? "bg-blue-600/20 text-sky-300 border border-blue-500/40 font-semibold shadow-sm"
                    : "text-slate-400 hover:text-slate-200 hover:bg-surface-50"
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`text-[9px] font-mono px-1 py-0.2 rounded font-bold ${
                      tab.badge === "HEAL"
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                        : "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Chapter Switcher (if curriculum tab is active) */}
        {activeTab === "curriculum" && (
          <div className="flex items-center gap-1.5 bg-surface-100 border border-border-subtle rounded-lg px-2.5 py-1 text-xs">
            <span className="text-slate-400 font-mono text-[11px]">Chapter:</span>
            <select
              value={selectedChapterId}
              onChange={(e) => {
                soundEffects.playClick();
                setSelectedChapterId(e.target.value);
              }}
              className="bg-transparent font-medium text-xs text-sky-400 focus:outline-none cursor-pointer"
            >
              {MASTER_CURRICULUM.map((ch) => (
                <option key={ch.id} value={ch.id} className="bg-surface-100 text-slate-200">
                  {ch.number}. {ch.title}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Main Workspace Split: Center Views & Bottom/Side Terminal */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden p-3 gap-3">
        {/* Center Panel (Visual Canvas / Explorer / YAML / Lesson / Missions) */}
        <div className="flex-1 flex flex-col min-h-0 overflow-y-auto rounded-xl">
          {activeTab === "traffic" && <NetworkTrafficVisualizer />}
          {activeTab === "topology" && <VisualTopology onSwitchToTraffic={() => setActiveTab("traffic")} />}
          {activeTab === "internals" && <ArchitectureVisualizer />}
          {activeTab === "doctor" && <KubeDoctor />}
          {activeTab === "lifecycle" && <PodLifecycleVisualizer />}
          {activeTab === "explorer" && <ResourceExplorer />}
          {activeTab === "yaml" && <YamlEditor />}
          {activeTab === "events" && <EventTimeline />}
          {activeTab === "curriculum" && <LessonViewer chapter={activeChapter} />}
          {activeTab === "missions" && <MissionRunner initialMissionId={initialMission} />}
        </div>

        {/* Interactive Terminal Pane (always available on right/bottom) */}
        <div
          className={`flex flex-col flex-shrink-0 transition-all ${
            isTerminalCollapsed
              ? "h-10 lg:h-full lg:w-12"
              : "h-80 lg:h-full lg:w-[440px] xl:w-[500px]"
          }`}
        >
          <Terminal className="h-full" />
        </div>
      </div>
    </div>
  );
}

export default function PlaygroundPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center text-xs text-slate-500 font-mono">
          Loading Kubernetes Playground...
        </div>
      }
    >
      <PlaygroundContent />
    </Suspense>
  );
}
