"use client";

import React from "react";
import {
  Trophy,
  Award,
  Sparkles,
  Zap,
  CheckCircle2,
  Lock,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Modal } from "../common/Modal";
import { Button } from "../common/Button";
import { Badge } from "../common/Badge";
import { ALL_BADGES, useProgressStore, LEVELS } from "@/lib/storage/progress-store";
import { MASTER_CURRICULUM } from "@/data/curriculum";
import { MISSIONS } from "@/data/missions";
import { soundEffects } from "@/lib/audio/sound-effects";

interface AchievementsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AchievementsModal({ isOpen, onClose }: AchievementsModalProps) {
  const {
    xp,
    unlockedBadgeIds,
    totalCommandsExecuted,
    completedMissions,
    chapters,
    getLevelInfo,
    soundEnabled,
    toggleSound,
    resetProgress,
  } = useProgressStore();

  const { currentLevel, nextLevel, progressPercent } = getLevelInfo();
  const completedChaptersCount = Object.values(chapters).filter((c) => c.completed).length;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Kubernetes Journey & Badges"
      description="Track your DevOps XP, rank advancement, and unlocked badges."
      maxWidth="lg"
    >
      <div className="space-y-5 select-none">
        {/* Level & XP Progression Card */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-900/30 via-surface-100 to-surface-200 border border-indigo-500/30 space-y-3 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-indigo-600/30 border border-indigo-400/40 flex items-center justify-center text-2xl shadow-inner">
                🏆
              </div>
              <div>
                <div className="text-xs font-mono text-indigo-300 font-semibold uppercase tracking-wider">
                  Level {currentLevel.level} Rank
                </div>
                <div className="text-base font-bold text-white">{currentLevel.title}</div>
              </div>
            </div>

            <div className="text-right font-mono">
              <div className="text-lg font-bold text-sky-400">{xp} XP</div>
              <div className="text-[10px] text-slate-400">
                {nextLevel ? `${nextLevel.minXp - xp} XP to Level ${nextLevel.level}` : "Max Rank Achieved!"}
              </div>
            </div>
          </div>

          {/* XP Progress Bar */}
          <div className="space-y-1">
            <div className="w-full h-2.5 rounded-full bg-surface-300 overflow-hidden border border-border-subtle">
              <div
                className="h-full bg-gradient-to-r from-blue-500 via-sky-400 to-emerald-400 transition-all duration-500 rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <div className="flex justify-between text-[10px] font-mono text-slate-500">
              <span>{currentLevel.minXp} XP</span>
              <span>{progressPercent}% Complete</span>
              <span>{currentLevel.maxXp} XP</span>
            </div>
          </div>
        </div>

        {/* Lifetime Activity Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="p-3 rounded-xl bg-surface-100 border border-border-subtle text-center">
            <div className="text-lg font-bold font-mono text-sky-400">{totalCommandsExecuted}</div>
            <div className="text-[10px] text-slate-400 mt-0.5">Commands Run</div>
          </div>

          <div className="p-3 rounded-xl bg-surface-100 border border-border-subtle text-center">
            <div className="text-lg font-bold font-mono text-emerald-400">
              {completedChaptersCount} / {MASTER_CURRICULUM.length}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">Chapters Finished</div>
          </div>

          <div className="p-3 rounded-xl bg-surface-100 border border-border-subtle text-center">
            <div className="text-lg font-bold font-mono text-amber-400">
              {completedMissions.length} / {MISSIONS.length}
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">Missions Solved</div>
          </div>
        </div>

        {/* Badges Showcase Grid */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-400" />
              Achievements ({unlockedBadgeIds.length} / {ALL_BADGES.length} Unlocked)
            </h4>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-60 overflow-y-auto pr-1">
            {ALL_BADGES.map((badge) => {
              const isUnlocked = unlockedBadgeIds.includes(badge.id);

              return (
                <div
                  key={badge.id}
                  className={`p-3 rounded-xl border flex items-start gap-3 transition-all ${
                    isUnlocked
                      ? "bg-surface-100 border-amber-500/30 shadow-md shadow-amber-500/5"
                      : "bg-surface-200/40 border-border-subtle/60 opacity-60"
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg flex-shrink-0 ${
                      isUnlocked
                        ? "bg-amber-500/20 border border-amber-500/40"
                        : "bg-surface-300 border border-border-subtle text-slate-600 grayscale"
                    }`}
                  >
                    {isUnlocked ? badge.icon : "🔒"}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className={`text-xs font-bold ${isUnlocked ? "text-white" : "text-slate-400"}`}>
                        {badge.name}
                      </span>
                      {isUnlocked && (
                        <span className="text-[10px] font-mono text-emerald-400 font-semibold flex items-center gap-0.5">
                          <CheckCircle2 className="w-3 h-3" /> Unlocked
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      {badge.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Modal Footer Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border-subtle">
          <button
            onClick={toggleSound}
            className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 px-2.5 py-1 rounded-lg bg-surface-100 border border-border-subtle"
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-sky-400" /> : <VolumeX className="w-3.5 h-3.5 text-slate-500" />}
            <span>Sound Effects: {soundEnabled ? "ON" : "OFF"}</span>
          </button>

          <Button variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
}
