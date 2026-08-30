"use client";

import React, { useState } from "react";
import { Chapter } from "@/data/curriculum/types";
import { GuidedExerciseCard } from "./GuidedExercise";
import { QuizModal } from "../quiz/QuizModal";
import { Button } from "../common/Button";
import { Badge } from "../common/Badge";
import {
  BookOpen,
  Award,
  CheckCircle2,
  Terminal,
  Copy,
  Check,
  Sparkles,
  ArrowRight,
  Info,
} from "lucide-react";
import { getKubernetesProvider } from "@/lib/kubernetes/simulated-provider";
import { useProgressStore } from "@/lib/storage/progress-store";

export interface LessonViewerProps {
  chapter: Chapter;
}

export function LessonViewer({ chapter }: LessonViewerProps) {
  const [isQuizOpen, setIsQuizOpen] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const { chapters } = useProgressStore();
  const progress = chapters[chapter.id];

  const handleRunCommand = async (cmd: string) => {
    const provider = getKubernetesProvider();
    await provider.executeCommand(cmd);
    setCopiedCmd(cmd);
    setTimeout(() => setCopiedCmd(null), 2000);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12 font-sans">
      {/* Chapter Header Card */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-surface-200 to-surface-100 border border-border-subtle shadow-xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-blue-600/20 text-sky-300 border border-blue-500/30 font-bold uppercase">
              Chapter {chapter.number}
            </span>
            <Badge variant="purple" size="sm">
              {chapter.badge}
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            {progress?.completed && (
              <Badge variant="success" size="sm" dot>
                Passed
              </Badge>
            )}
            <span className="text-xs text-slate-400 font-mono">~{chapter.estimatedMinutes} mins</span>
          </div>
        </div>

        <h1 className="text-xl sm:text-2xl font-bold text-slate-100">{chapter.title}</h1>
        <p className="text-sm text-slate-300 leading-relaxed">{chapter.shortDescription}</p>

        {/* Objectives Box */}
        <div className="pt-2 border-t border-border-subtle/60">
          <div className="text-xs font-semibold uppercase text-slate-400 mb-2">Learning Objectives</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {chapter.objectives.map((obj, i) => (
              <div key={i} className="flex items-start gap-2 text-xs text-slate-300">
                <CheckCircle2 className="w-3.5 h-3.5 text-sky-400 flex-shrink-0 mt-0.5" />
                <span>{obj}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Theory Sections */}
      <div className="space-y-5">
        {chapter.sections.map((section, idx) => (
          <div key={idx} className="p-6 rounded-2xl bg-surface-100 border border-border-subtle shadow-md space-y-3">
            <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-surface-200 border border-border-subtle flex items-center justify-center text-xs font-mono text-sky-400">
                {idx + 1}
              </span>
              {section.title}
            </h2>

            <div className="text-xs sm:text-sm text-slate-300 leading-relaxed whitespace-pre-line">
              {section.content}
            </div>

            {section.diagram && (
              <pre className="p-4 rounded-xl bg-surface-300/80 border border-border-subtle text-sky-300 font-mono text-xs overflow-x-auto leading-tight">
                {section.diagram}
              </pre>
            )}

            {section.realK8sComparison && (
              <div className="p-3.5 rounded-xl bg-sky-500/10 border border-sky-500/20 text-xs text-sky-200 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-sky-400 flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="text-sky-300 uppercase tracking-wider text-[10px] block mb-0.5">
                    Real Kubernetes vs Simulation
                  </strong>
                  <span>{section.realK8sComparison}</span>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Hands-On Commands Ribbon */}
      {chapter.commands.length > 0 && (
        <div className="p-6 rounded-2xl bg-surface-100 border border-border-subtle shadow-md space-y-4">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-sky-400" />
            <h3 className="text-sm font-semibold text-slate-100">Key Commands in this Chapter</h3>
          </div>

          <div className="space-y-2.5">
            {chapter.commands.map((c, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl bg-surface-200 border border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono text-xs"
              >
                <div className="space-y-1 min-w-0">
                  <div className="text-emerald-400 font-bold truncate">$ {c.command}</div>
                  <div className="text-[11px] text-slate-400 font-sans">{c.description}</div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <Button
                    variant="secondary"
                    size="xs"
                    icon={copiedCmd === c.command ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    onClick={() => {
                      navigator.clipboard.writeText(c.command);
                      setCopiedCmd(c.command);
                      setTimeout(() => setCopiedCmd(null), 2000);
                    }}
                  >
                    {copiedCmd === c.command ? "Copied" : "Copy"}
                  </Button>
                  <Button
                    variant="primary"
                    size="xs"
                    icon={<Terminal className="w-3 h-3" />}
                    onClick={() => handleRunCommand(c.command)}
                  >
                    Execute
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Guided Exercise Card */}
      <GuidedExerciseCard exercise={chapter.exercise} chapterId={chapter.id} />

      {/* Assessment Action Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-purple-900/30 to-blue-900/30 border border-purple-500/30 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-purple-500/20 border border-purple-500/40 text-purple-300">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-100">Test Your Knowledge</h3>
            <p className="text-xs text-slate-300">
              Complete the {chapter.quiz.length}-question MCQ test to validate your understanding.
            </p>
          </div>
        </div>

        <Button
          variant="primary"
          size="md"
          icon={<ArrowRight className="w-4 h-4" />}
          iconPosition="right"
          onClick={() => setIsQuizOpen(true)}
          className="bg-purple-600 hover:bg-purple-500 border-purple-500/40 w-full sm:w-auto"
        >
          {progress?.quizScore !== undefined ? "Retake Chapter Quiz" : "Start Chapter Quiz"}
        </Button>
      </div>

      {/* Quiz Modal */}
      <QuizModal
        isOpen={isQuizOpen}
        onClose={() => setIsQuizOpen(false)}
        chapterId={chapter.id}
        chapterTitle={chapter.title}
        questions={chapter.quiz}
      />
    </div>
  );
}
