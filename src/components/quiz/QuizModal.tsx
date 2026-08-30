"use client";

import React, { useState } from "react";
import confetti from "canvas-confetti";
import { QuizQuestion } from "@/data/curriculum/types";
import { Modal } from "../common/Modal";
import { Button } from "../common/Button";
import { Badge } from "../common/Badge";
import { ProgressBar } from "../common/ProgressBar";
import {
  CheckCircle2,
  XCircle,
  Award,
  RotateCcw,
  ArrowRight,
  HelpCircle,
  ChevronRight,
} from "lucide-react";
import { useProgressStore } from "@/lib/storage/progress-store";

export interface QuizModalProps {
  isOpen: boolean;
  onClose: () => void;
  chapterId: string;
  chapterTitle: string;
  questions: QuizQuestion[];
  onFinish?: () => void;
}

export function QuizModal({
  isOpen,
  onClose,
  chapterId,
  chapterTitle,
  questions,
  onFinish,
}: QuizModalProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [showExplanation, setShowExplanation] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);

  const { recordQuizResult } = useProgressStore();

  if (!questions || questions.length === 0) return null;

  const currentQ = questions[currentIndex];
  const selectedOption = selectedAnswers[currentIndex];
  const isAnswered = selectedOption !== undefined;

  const handleSelectOption = (idx: number) => {
    if (showExplanation) return;
    setSelectedAnswers((prev) => ({ ...prev, [currentIndex]: idx }));
    setShowExplanation(true);
  };

  const handleNext = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      setShowExplanation(selectedAnswers[currentIndex + 1] !== undefined);
    } else {
      // Calculate final score
      let correctCount = 0;
      questions.forEach((q, i) => {
        if (selectedAnswers[i] === q.correctIndex) correctCount++;
      });

      const percentage = (correctCount / questions.length) * 100;
      if (percentage >= 80) {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
        });
      }

      recordQuizResult(chapterId, correctCount, questions.length);
      setIsCompleted(true);
      if (onFinish) onFinish();
    }
  };

  const handleRestart = () => {
    setSelectedAnswers({});
    setCurrentIndex(0);
    setShowExplanation(false);
    setIsCompleted(false);
  };

  // Compute results
  let correctCount = 0;
  const weakAreas: string[] = [];
  questions.forEach((q, i) => {
    if (selectedAnswers[i] === q.correctIndex) {
      correctCount++;
    } else if (selectedAnswers[i] !== undefined) {
      if (!weakAreas.includes(q.conceptTag)) weakAreas.push(q.conceptTag);
    }
  });

  const percentage = Math.round((correctCount / questions.length) * 100);
  const passed = percentage >= 80;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Quiz: ${chapterTitle}`}
      description={isCompleted ? "Quiz Assessment Results" : `Question ${currentIndex + 1} of ${questions.length}`}
      maxWidth="xl"
    >
      {!isCompleted ? (
        <div className="space-y-5">
          {/* Progress bar */}
          <ProgressBar
            value={((currentIndex + 1) / questions.length) * 100}
            showPercent={false}
            size="sm"
            color="purple"
          />

          {/* Question Card */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Badge variant="purple" size="sm">
                {currentQ.conceptTag}
              </Badge>
              <Badge
                variant={
                  currentQ.difficulty === "easy"
                    ? "success"
                    : currentQ.difficulty === "medium"
                    ? "warning"
                    : "danger"
                }
                size="sm"
              >
                {currentQ.difficulty}
              </Badge>
            </div>

            <h3 className="text-sm font-semibold text-slate-100 leading-snug">{currentQ.question}</h3>

            {/* Options */}
            <div className="space-y-2 pt-1">
              {currentQ.options.map((opt, idx) => {
                const isSelected = selectedOption === idx;
                const isCorrect = idx === currentQ.correctIndex;

                let btnStyles = "bg-surface-200/80 border-border-subtle text-slate-200 hover:bg-surface-50";
                if (showExplanation) {
                  if (isCorrect) {
                    btnStyles = "bg-emerald-500/20 border-emerald-500/50 text-emerald-200 font-semibold";
                  } else if (isSelected && !isCorrect) {
                    btnStyles = "bg-rose-500/20 border-rose-500/50 text-rose-200 line-through opacity-80";
                  }
                } else if (isSelected) {
                  btnStyles = "bg-blue-600/20 border-blue-500 text-sky-200";
                }

                return (
                  <button
                    key={idx}
                    disabled={showExplanation}
                    onClick={() => handleSelectOption(idx)}
                    className={`w-full flex items-center justify-between p-3.5 rounded-xl border text-xs text-left transition-all ${btnStyles}`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-5 h-5 rounded-full bg-surface-300 border border-border-subtle flex items-center justify-center font-mono text-[11px] text-slate-400">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span>{opt}</span>
                    </div>

                    {showExplanation && (
                      <div>
                        {isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                        {isSelected && !isCorrect && <XCircle className="w-4 h-4 text-rose-400" />}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Instant Answer Explanation */}
            {showExplanation && (
              <div
                className={`p-4 rounded-xl border text-xs leading-relaxed animate-fade-in ${
                  selectedOption === currentQ.correctIndex
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                    : "bg-amber-500/10 border-amber-500/30 text-amber-200"
                }`}
              >
                <div className="font-bold flex items-center gap-1.5 mb-1">
                  {selectedOption === currentQ.correctIndex ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span>Correct! ✓</span>
                    </>
                  ) : (
                    <>
                      <HelpCircle className="w-4 h-4 text-amber-400" />
                      <span>Explanation:</span>
                    </>
                  )}
                </div>
                <p className="opacity-90">{currentQ.explanation}</p>
              </div>
            )}
          </div>

          {/* Footer Next Button */}
          <div className="flex justify-end pt-3 border-t border-border-subtle">
            <Button
              variant="primary"
              size="sm"
              disabled={!isAnswered}
              icon={<ArrowRight className="w-3.5 h-3.5" />}
              iconPosition="right"
              onClick={handleNext}
            >
              {currentIndex + 1 === questions.length ? "Finish Quiz" : "Next Question"}
            </Button>
          </div>
        </div>
      ) : (
        /* Scorecard */
        <div className="space-y-6 text-center py-2 animate-scale-in">
          <div className="flex flex-col items-center">
            <div
              className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-3 shadow-xl ${
                passed ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" : "bg-rose-500/20 text-rose-400 border border-rose-500/30"
              }`}
            >
              <Award className="w-8 h-8" />
            </div>

            <h3 className="text-xl font-bold text-slate-100">
              {passed ? "Chapter Assessment Passed! 🎉" : "Assessment Not Passed"}
            </h3>
            <p className="text-xs text-slate-400 mt-1">Passing threshold is 80% or higher.</p>
          </div>

          {/* Score details */}
          <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-surface-200/90 border border-border-subtle max-w-sm mx-auto">
            <div>
              <div className="text-[10px] uppercase font-mono text-slate-400">Score</div>
              <div className="text-xl font-bold text-slate-100 font-mono mt-0.5">
                {correctCount} / {questions.length}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase font-mono text-slate-400">Percentage</div>
              <div
                className={`text-xl font-bold font-mono mt-0.5 ${
                  passed ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                {percentage}%
              </div>
            </div>
          </div>

          {/* Weak areas */}
          {weakAreas.length > 0 && (
            <div className="text-left p-3.5 rounded-xl bg-surface-300/80 border border-border-subtle text-xs space-y-1.5 max-w-md mx-auto">
              <div className="text-amber-400 font-semibold text-[11px] uppercase tracking-wider">
                Topics to Review:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {weakAreas.map((area) => (
                  <span
                    key={area}
                    className="px-2 py-0.5 rounded bg-surface-100 border border-border-subtle text-slate-300 text-[11px]"
                  >
                    • {area}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-center gap-3 pt-2">
            <Button
              variant="outline"
              size="sm"
              icon={<RotateCcw className="w-3.5 h-3.5" />}
              onClick={handleRestart}
            >
              Retry Test
            </Button>
            <Button variant="primary" size="sm" onClick={onClose}>
              Continue Learning
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
