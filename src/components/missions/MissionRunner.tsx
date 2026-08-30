"use client";

import React, { useState } from "react";
import confetti from "canvas-confetti";
import { Mission, MISSIONS } from "@/data/missions";
import { Button } from "../common/Button";
import { Badge } from "../common/Badge";
import { Card } from "../common/Card";
import {
  Target,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Sparkles,
  RotateCcw,
  Play,
  Award,
  ChevronRight,
  ShieldAlert,
} from "lucide-react";
import { getKubernetesProvider } from "@/lib/kubernetes/simulated-provider";
import { useProgressStore } from "@/lib/storage/progress-store";

export function MissionRunner({ initialMissionId }: { initialMissionId?: string }) {
  const [selectedMissionId, setSelectedMissionId] = useState<string>(initialMissionId || MISSIONS[0].id);
  const [revealedHints, setRevealedHints] = useState<number>(0);
  const [result, setResult] = useState<{ tested: boolean; passed: boolean; message: string } | null>(null);

  const { completedMissions, markMissionCompleted, setCurrentScenario } = useProgressStore();

  const currentMission = MISSIONS.find((m) => m.id === selectedMissionId) || MISSIONS[0];
  const isCompleted = completedMissions.includes(currentMission.id);

  const handleSelectMission = (id: string) => {
    setSelectedMissionId(id);
    setRevealedHints(0);
    setResult(null);
  };

  const handleLoadScenario = async () => {
    const provider = getKubernetesProvider();
    await provider.loadScenario(currentMission.scenarioId);
    setCurrentScenario(currentMission.scenarioId);
    setResult(null);
  };

  const handleVerify = () => {
    const provider = getKubernetesProvider();
    const state = provider.getState();
    const res = currentMission.validate(state);

    if (res.passed) {
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 },
      });
      markMissionCompleted(currentMission.id);
      setResult({ tested: true, passed: true, message: res.message });
    } else {
      setResult({ tested: true, passed: false, message: res.message });
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full max-w-7xl mx-auto font-sans">
      {/* Left: Mission Selector Sidebar */}
      <div className="lg:col-span-4 space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-border-subtle">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            DevOps Missions ({completedMissions.length}/{MISSIONS.length})
          </div>
        </div>

        <div className="space-y-2 overflow-y-auto max-h-[70vh] pr-1">
          {MISSIONS.map((m) => {
            const isSelected = m.id === selectedMissionId;
            const isDone = completedMissions.includes(m.id);

            return (
              <button
                key={m.id}
                onClick={() => handleSelectMission(m.id)}
                className={`w-full flex items-center justify-between p-3.5 rounded-xl border text-left transition-all ${
                  isSelected
                    ? "bg-blue-600/20 border-blue-500/50 shadow-md text-white"
                    : "bg-surface-100/90 border-border-subtle hover:border-slate-600 text-slate-300"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center font-mono text-xs font-bold flex-shrink-0 ${
                      isDone
                        ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                        : "bg-surface-200 text-slate-400 border border-border-subtle"
                    }`}
                  >
                    {isDone ? "✓" : m.number}
                  </div>
                  <div className="truncate">
                    <div className="text-xs font-semibold truncate">{m.title}</div>
                    <div className="text-[11px] text-slate-400 truncate">{m.tagline}</div>
                  </div>
                </div>

                <Badge
                  variant={
                    m.difficulty === "Beginner"
                      ? "success"
                      : m.difficulty === "Intermediate"
                      ? "warning"
                      : "danger"
                  }
                  size="sm"
                >
                  {m.difficulty}
                </Badge>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Active Mission Briefing & Verification */}
      <div className="lg:col-span-8 space-y-4">
        <div className="p-6 rounded-2xl bg-surface-100 border border-border-subtle shadow-xl space-y-5">
          {/* Mission Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-border-subtle">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/30 font-bold uppercase">
                  Mission #{currentMission.number}
                </span>
                <Badge variant="purple" size="sm">
                  +{currentMission.rewardXp} XP
                </Badge>
                {isCompleted && (
                  <Badge variant="success" size="sm" dot>
                    Passed ✓
                  </Badge>
                )}
              </div>
              <h2 className="text-xl font-bold text-slate-100">{currentMission.title}</h2>
            </div>

            <Button
              variant="outline"
              size="sm"
              icon={<RotateCcw className="w-3.5 h-3.5 text-purple-400" />}
              onClick={handleLoadScenario}
            >
              Load Scenario State
            </Button>
          </div>

          {/* Situation Briefing */}
          <div className="p-4 rounded-xl bg-surface-200/80 border border-border-subtle text-xs text-slate-300 leading-relaxed space-y-1">
            <span className="text-sky-400 font-semibold uppercase tracking-wider text-[10px] block">
              Situation Briefing
            </span>
            <p>{currentMission.story}</p>
          </div>

          {/* Goal Objective */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-blue-900/20 to-sky-900/20 border border-blue-500/30 text-xs font-mono leading-relaxed space-y-1">
            <span className="text-amber-400 font-bold block">MISSION OBJECTIVE:</span>
            <p className="text-slate-100 font-medium">{currentMission.objective}</p>
          </div>

          {/* Hints Section */}
          <div className="space-y-2">
            {currentMission.hints.slice(0, revealedHints).map((h, idx) => (
              <div
                key={idx}
                className="p-3 rounded-lg bg-surface-300 border border-sky-500/20 text-xs text-sky-200 flex items-start gap-2 animate-fade-in"
              >
                <HelpCircle className="w-4 h-4 text-sky-400 flex-shrink-0 mt-0.5" />
                <span>
                  <strong>Hint {idx + 1}:</strong> {h}
                </span>
              </div>
            ))}

            {revealedHints < currentMission.hints.length && (
              <Button
                variant="ghost"
                size="xs"
                icon={<HelpCircle className="w-3.5 h-3.5 text-sky-400" />}
                onClick={() => setRevealedHints((prev) => prev + 1)}
              >
                Need Help? Reveal Hint ({revealedHints}/{currentMission.hints.length})
              </Button>
            )}
          </div>

          {/* Verification Banner */}
          {result && (
            <div
              className={`p-4 rounded-xl border text-xs font-medium flex items-start gap-2.5 animate-fade-in ${
                result.passed
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                  : "bg-rose-500/10 border-rose-500/30 text-rose-300"
              }`}
            >
              {result.passed ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
              )}
              <div>
                <div className="font-bold text-sm">
                  {result.passed ? "Mission Completed! 🎉" : "Mission Objective Incomplete"}
                </div>
                <p className="mt-1 opacity-90 leading-relaxed">{result.message}</p>
              </div>
            </div>
          )}

          {/* Action Footer */}
          <div className="flex items-center justify-between pt-3 border-t border-border-subtle">
            <span className="text-[11px] text-slate-400">
              Run kubectl commands in the terminal to solve the mission.
            </span>
            <Button
              variant="primary"
              size="md"
              icon={<CheckCircle2 className="w-4 h-4" />}
              onClick={handleVerify}
            >
              Verify Mission Status
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
