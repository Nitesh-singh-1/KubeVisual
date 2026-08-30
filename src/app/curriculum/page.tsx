"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  BookOpen,
  CheckCircle2,
  Award,
  Terminal,
  ArrowRight,
  Sparkles,
  ChevronRight,
} from "lucide-react";
import { MASTER_CURRICULUM, getChapterById } from "@/data/curriculum";
import { LessonViewer } from "@/components/curriculum/LessonViewer";
import { useProgressStore } from "@/lib/storage/progress-store";
import { Button } from "@/components/common/Button";
import { Badge } from "@/components/common/Badge";
import { ProgressBar } from "@/components/common/ProgressBar";

function CurriculumContent() {
  const searchParams = useSearchParams();
  const initialChapter = searchParams.get("chapter") || MASTER_CURRICULUM[0].id;
  const [selectedChapterId, setSelectedChapterId] = useState<string>(initialChapter);

  const { chapters } = useProgressStore();
  const currentChapter = getChapterById(selectedChapterId) || MASTER_CURRICULUM[0];

  const completedChaptersCount = Object.values(chapters).filter((c) => c.completed).length;
  const progressPercent = Math.round((completedChaptersCount / MASTER_CURRICULUM.length) * 100);

  return (
    <div className="flex-1 flex flex-col h-[calc(100vh-3.5rem)] overflow-hidden bg-[#080c14] font-sans">
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Left Sidebar: Chapter List */}
        <div className="w-full md:w-80 border-b md:border-b-0 md:border-r border-border-subtle bg-surface-200/40 p-4 flex flex-col flex-shrink-0">
          {/* Header Progress */}
          <div className="pb-3 border-b border-border-subtle space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-100 uppercase tracking-wider">
                Curriculum Journey
              </span>
              <span className="text-xs font-mono text-sky-400 font-bold">
                {completedChaptersCount} / {MASTER_CURRICULUM.length}
              </span>
            </div>
            <ProgressBar value={progressPercent} showPercent size="sm" color="blue" />
          </div>

          {/* Chapter Navigation Items */}
          <div className="flex-1 overflow-y-auto space-y-1.5 pt-3 pr-1">
            {MASTER_CURRICULUM.map((ch) => {
              const isSelected = ch.id === selectedChapterId;
              const chProgress = chapters[ch.id];
              const isDone = chProgress?.completed;

              return (
                <button
                  key={ch.id}
                  onClick={() => setSelectedChapterId(ch.id)}
                  className={`w-full flex items-center justify-between p-3 rounded-xl border text-left transition-all ${
                    isSelected
                      ? "bg-blue-600/20 border-blue-500/50 shadow-md text-white"
                      : "bg-surface-100/60 border-border-subtle hover:bg-surface-50 text-slate-300"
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
                      {isDone ? "✓" : ch.number}
                    </div>
                    <div className="truncate">
                      <div className="text-xs font-semibold truncate">{ch.title}</div>
                      <div className="text-[10px] text-slate-400 truncate">{ch.badge}</div>
                    </div>
                  </div>

                  {chProgress?.quizScore !== undefined && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-surface-200 text-purple-300 flex-shrink-0 ml-1">
                      {chProgress.quizScore}/{chProgress.quizTotal}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Direct Playground Link */}
          <div className="pt-3 border-t border-border-subtle">
            <Link href={`/playground?chapter=${selectedChapterId}&tab=curriculum`}>
              <Button
                variant="outline"
                size="sm"
                icon={<Terminal className="w-4 h-4 text-emerald-400" />}
                className="w-full"
              >
                Open with Interactive Terminal
              </Button>
            </Link>
          </div>
        </div>

        {/* Right Main Panel: Chapter Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8">
          <LessonViewer chapter={currentChapter} />
        </div>
      </div>
    </div>
  );
}

export default function CurriculumPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center text-xs text-slate-500 font-mono">
          Loading Curriculum...
        </div>
      }
    >
      <CurriculumContent />
    </Suspense>
  );
}
