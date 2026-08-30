"use client";

import React from "react";
import { WhyExplanation } from "@/lib/kubernetes/types";
import { Lightbulb, ArrowDown, CheckCircle2, Cpu, X, BookOpen } from "lucide-react";
import { Modal } from "../common/Modal";
import { Badge } from "../common/Badge";

export interface WhyExplainerModalProps {
  explanation: WhyExplanation | null;
  isOpen: boolean;
  onClose: () => void;
}

export function WhyExplainerModal({ explanation, isOpen, onClose }: WhyExplainerModalProps) {
  if (!explanation) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Why Did This Happen?"
      description={`Causality analysis for: "${explanation.command}"`}
      maxWidth="xl"
    >
      <div className="space-y-5">
        {/* Summary Card */}
        <div className="p-4 rounded-xl bg-gradient-to-r from-blue-600/10 to-sky-500/10 border border-blue-500/30">
          <div className="flex items-center gap-2 text-sky-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <Lightbulb className="w-4 h-4" />
            <span>Operation Summary</span>
          </div>
          <p className="text-sm text-slate-100 font-medium">{explanation.summary}</p>
        </div>

        {/* Step by Step Timeline */}
        <div className="space-y-3">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Control Plane Reconciliation Sequence
          </h4>

          <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-border-subtle">
            {explanation.steps.map((step, idx) => (
              <div key={idx} className="relative group">
                {/* Timeline Dot */}
                <div className="absolute -left-6 top-1 w-5 h-5 rounded-full bg-surface-200 border border-sky-500/40 flex items-center justify-center text-[10px] font-mono text-sky-300 shadow-sm">
                  {step.stepNumber}
                </div>

                <div className="p-3.5 rounded-xl bg-surface-200/80 border border-border-subtle group-hover:border-slate-500 transition-colors">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-xs font-semibold text-slate-100">{step.title}</span>
                    <Badge variant="info" size="sm">
                      {step.actor}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Core Educational Takeaway */}
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <CheckCircle2 className="w-4 h-4" />
            <span>Core Kubernetes Concept</span>
          </div>
          <p className="text-xs text-slate-200 leading-relaxed">{explanation.takeaway}</p>
        </div>
      </div>
    </Modal>
  );
}
