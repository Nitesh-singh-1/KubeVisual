"use client";

import React, { useState } from "react";
import confetti from "canvas-confetti";
import {
  CheckCircle2,
  HelpCircle,
  Eye,
  Play,
  RotateCcw,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { GuidedExercise as GuidedExerciseType } from "@/data/curriculum/types";
import { getKubernetesProvider } from "@/lib/kubernetes/simulated-provider";
import { useProgressStore } from "@/lib/storage/progress-store";
import { Button } from "../common/Button";
import { Badge } from "../common/Badge";

export interface GuidedExerciseProps {
  exercise: GuidedExerciseType;
  chapterId: string;
}

export function GuidedExerciseCard({ exercise, chapterId }: GuidedExerciseProps) {
  const [revealedHints, setRevealedHints] = useState<number>(0);
  const [solutionRevealed, setSolutionRevealed] = useState(false);
  const [verificationResult, setVerificationResult] = useState<{
    tested: boolean;
    passed: boolean;
    message: string;
  } | null>(null);

  const { chapters, markExerciseCompleted } = useProgressStore();
  const isAlreadyCompleted = chapters[chapterId]?.exerciseCompleted;

  const handleVerify = () => {
    const provider = getKubernetesProvider();
    const state = provider.getState();
    const passed = exercise.validate(state);

    if (passed) {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 },
      });
      markExerciseCompleted(chapterId);
      setVerificationResult({
        tested: true,
        passed: true,
        message: exercise.successMessage,
      });
    } else {
      setVerificationResult({
        tested: true,
        passed: false,
        message: "Goal conditions not yet satisfied. Check the task instructions and your cluster state.",
      });
    }
  };

  const handleShowHint = () => {
    if (revealedHints < exercise.hints.length) {
      setRevealedHints((prev) => prev + 1);
    }
  };

  return (
    <div className="p-5 rounded-2xl bg-surface-200/90 border border-border-subtle shadow-xl space-y-4 font-sans">
      {/* Title */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-100">{exercise.title}</h3>
            <p className="text-xs text-slate-400">{exercise.description}</p>
          </div>
        </div>

        {isAlreadyCompleted && (
          <Badge variant="success" size="sm" dot>
            Completed ✓
          </Badge>
        )}
      </div>

      {/* Task Description Box */}
      <div className="p-4 rounded-xl bg-surface-100 border border-border-subtle text-xs text-slate-200 leading-relaxed font-mono">
        <span className="text-amber-400 font-bold">TASK: </span>
        {exercise.task}
      </div>

      {/* Hints Accordion */}
      {exercise.hints.length > 0 && (
        <div className="space-y-2">
          {exercise.hints.slice(0, revealedHints).map((hint, idx) => (
            <div
              key={idx}
              className="p-3 rounded-lg bg-surface-300/80 border border-sky-500/20 text-xs text-sky-200 flex items-start gap-2 animate-fade-in"
            >
              <HelpCircle className="w-4 h-4 text-sky-400 flex-shrink-0 mt-0.5" />
              <span>
                <strong>Hint {idx + 1}:</strong> {hint.hint}
              </span>
            </div>
          ))}

          {revealedHints < exercise.hints.length && (
            <Button
              variant="outline"
              size="xs"
              icon={<HelpCircle className="w-3.5 h-3.5 text-sky-400" />}
              onClick={handleShowHint}
            >
              Show Hint ({revealedHints}/{exercise.hints.length})
            </Button>
          )}
        </div>
      )}

      {/* Solution Reveal */}
      {solutionRevealed ? (
        <div className="p-3.5 rounded-xl bg-surface-300 border border-emerald-500/30 text-xs font-mono text-emerald-300 space-y-1.5 animate-fade-in">
          <div className="font-bold flex items-center gap-1.5 text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Solution Command:</span>
          </div>
          <div className="p-2 rounded bg-surface-100 text-slate-100 select-all">{exercise.solutionCommand}</div>
          <div className="text-[11px] text-slate-400">{exercise.solutionExplanation}</div>
        </div>
      ) : (
        <button
          onClick={() => setSolutionRevealed(true)}
          className="text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1 transition-colors"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Reveal Solution</span>
        </button>
      )}

      {/* Verification Feedback Banner */}
      {verificationResult && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium flex items-start gap-2.5 animate-fade-in ${
            verificationResult.passed
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
              : "bg-rose-500/10 border-rose-500/30 text-rose-300"
          }`}
        >
          {verificationResult.passed ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
          ) : (
            <HelpCircle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
          )}
          <div>
            <div className="font-bold">
              {verificationResult.passed ? "Exercise Passed! 🎉" : "Not quite finished yet"}
            </div>
            <p className="mt-0.5 opacity-90 text-[11px]">{verificationResult.message}</p>
          </div>
        </div>
      )}

      {/* Action Footer */}
      <div className="flex items-center justify-between pt-2 border-t border-border-subtle">
        <span className="text-[11px] text-slate-500">
          Execute required commands in the terminal or apply YAML, then click verify.
        </span>
        <Button
          variant="primary"
          size="sm"
          icon={<CheckCircle2 className="w-3.5 h-3.5" />}
          onClick={handleVerify}
        >
          Verify Exercise
        </Button>
      </div>
    </div>
  );
}
