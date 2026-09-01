"use client";

import React, { useState, useEffect } from "react";
import {
  Stethoscope,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  Zap,
  RotateCcw,
  Copy,
  Check,
  Flame,
  ShieldCheck,
  Terminal,
  ArrowRight,
  Info,
  Bug,
  Activity,
} from "lucide-react";
import { Button } from "../common/Button";
import { Badge } from "../common/Badge";
import { getKubernetesProvider } from "@/lib/kubernetes/simulated-provider";
import { ClusterState } from "@/lib/kubernetes/types";
import { analyzeClusterState, DiagnosticIssue, DiagnosticReport } from "@/lib/diagnostics/analyzer";
import { useProgressStore } from "@/lib/storage/progress-store";
import { soundEffects } from "@/lib/audio/sound-effects";

export function KubeDoctor() {
  const [clusterState, setClusterState] = useState<ClusterState | null>(null);
  const [report, setReport] = useState<DiagnosticReport | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedIssue, setSelectedIssue] = useState<DiagnosticIssue | null>(null);

  const { unlockBadge, addXp } = useProgressStore();

  useEffect(() => {
    const provider = getKubernetesProvider();
    const unsubscribe = provider.subscribe((state) => {
      setClusterState(state);
      setReport(analyzeClusterState(state));
    });
    return () => unsubscribe();
  }, []);

  const handleScan = () => {
    setIsScanning(true);
    soundEffects.playClick();
    setTimeout(() => {
      if (clusterState) {
        setReport(analyzeClusterState(clusterState));
      }
      setIsScanning(false);
      soundEffects.playSuccess();
    }, 600);
  };

  const handleAutoFix = (issue: DiagnosticIssue) => {
    if (!clusterState) return;
    soundEffects.playHeal();
    issue.autoFix(clusterState);
    unlockBadge("kube_doctor");
    addXp(75);
    const updated = analyzeClusterState(clusterState);
    setReport(updated);
    if (selectedIssue?.id === issue.id) {
      setSelectedIssue(null);
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    soundEffects.playClick();
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleInjectBug = (type: "image" | "selector" | "crash") => {
    const provider = getKubernetesProvider();
    soundEffects.playError();
    if (type === "image") {
      provider.loadScenario("broken-image");
    } else if (type === "selector") {
      provider.loadScenario("broken-selector");
    } else if (type === "crash") {
      const state = provider.getState();
      state.pods.push({
        apiVersion: "v1",
        kind: "Pod",
        metadata: {
          name: `crashed-worker-${Math.floor(Math.random() * 1000)}`,
          namespace: state.currentNamespace,
          uid: `pod-crash-${Date.now()}`,
          creationTimestamp: new Date().toISOString(),
          labels: { app: "worker-job" },
        },
        spec: {
          containers: [{ name: "worker", image: "alpine:latest", command: ["exit", "1"] }],
          restartPolicy: "Always",
        },
        status: {
          phase: "CrashLoopBackOff",
          conditions: [{ type: "Ready", status: "False", lastTransitionTime: new Date().toISOString() }],
          restartCount: 5,
          containerStatuses: [
            {
              name: "worker",
              ready: false,
              restartCount: 5,
              image: "alpine:latest",
              state: {
                terminated: { exitCode: 1, reason: "Error", finishedAt: new Date().toISOString() },
              },
            },
          ],
        },
      });
    }
  };

  if (!report) return null;

  const getHealthBadge = (score: number) => {
    if (score >= 90) return { text: "Optimal Health", variant: "success" as const, color: "text-emerald-400" };
    if (score >= 60) return { text: "Degraded Health", variant: "warning" as const, color: "text-amber-400" };
    return { text: "Critical Issues Detected", variant: "danger" as const, color: "text-rose-400" };
  };

  const healthBadge = getHealthBadge(report.healthScore);

  return (
    <div className="flex flex-col h-full bg-[#080c14] border border-border-subtle rounded-xl overflow-hidden font-sans select-none">
      {/* Header Banner */}
      <div className="p-4 border-b border-border-subtle bg-surface-200/60 flex flex-wrap items-center justify-between gap-3 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-400">
            <Stethoscope className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              KubeDoctor — Diagnostic & Healing Studio
              <Badge variant={healthBadge.variant} size="sm">
                Score: {report.healthScore}%
              </Badge>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Automated cluster telemetry auditing, root cause analysis, and one-click self-healing.
            </p>
          </div>
        </div>

        {/* Scan & Chaos Injectors */}
        <div className="flex items-center gap-2">
          {/* Quick Bug Injectors */}
          <div className="hidden sm:flex items-center gap-1 bg-surface-100 p-1 rounded-xl border border-border-subtle text-xs">
            <span className="text-[10px] font-mono text-slate-400 px-1.5 flex items-center gap-1">
              <Bug className="w-3 h-3 text-rose-400" /> Test Doctor:
            </span>
            <button
              onClick={() => handleInjectBug("image")}
              className="px-2 py-0.5 rounded bg-surface-200 hover:bg-surface-50 text-slate-300 text-[11px]"
              title="Inject ImagePullBackOff scenario"
            >
              Broken Image
            </button>
            <button
              onClick={() => handleInjectBug("selector")}
              className="px-2 py-0.5 rounded bg-surface-200 hover:bg-surface-50 text-slate-300 text-[11px]"
              title="Inject Broken Selector scenario"
            >
              Broken Selector
            </button>
            <button
              onClick={() => handleInjectBug("crash")}
              className="px-2 py-0.5 rounded bg-surface-200 hover:bg-surface-50 text-slate-300 text-[11px]"
              title="Inject CrashLoopBackOff Pod"
            >
              CrashLoop
            </button>
          </div>

          <Button
            variant="primary"
            size="sm"
            icon={<RotateCcw className={`w-3.5 h-3.5 ${isScanning ? "animate-spin" : ""}`} />}
            onClick={handleScan}
          >
            {isScanning ? "Auditing Cluster..." : "Scan Cluster"}
          </Button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0">
        {/* Left Side: Audit Issue List */}
        <div className="flex-1 p-4 overflow-y-auto space-y-3">
          {/* Score & Category Stats Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-surface-100 border border-border-subtle text-center">
              <div className={`text-xl font-bold font-mono ${healthBadge.color}`}>
                {report.healthScore}%
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">Cluster Health</div>
            </div>

            <div className="p-3 rounded-xl bg-surface-100 border border-border-subtle text-center">
              <div className="text-xl font-bold font-mono text-rose-400">{report.criticalCount}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Critical Outages</div>
            </div>

            <div className="p-3 rounded-xl bg-surface-100 border border-border-subtle text-center">
              <div className="text-xl font-bold font-mono text-amber-400">{report.warningCount}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Warnings</div>
            </div>

            <div className="p-3 rounded-xl bg-surface-100 border border-border-subtle text-center">
              <div className="text-xl font-bold font-mono text-sky-400">{report.infoCount}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Best Practices</div>
            </div>
          </div>

          {/* Issue Cards */}
          {report.issues.length === 0 ? (
            <div className="p-8 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-3 animate-fade-in my-6">
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mx-auto text-emerald-400">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white">Cluster is 100% Healthy & Clean!</h3>
              <p className="text-xs text-slate-300 max-w-md mx-auto leading-relaxed">
                No CrashLoops, missing selectors, or unassigned pods detected. You can use the &quot;Test Doctor&quot; buttons above to intentionally inject bugs and practice debugging!
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {report.issues.map((issue) => {
                const isSelected = selectedIssue?.id === issue.id;
                const isCritical = issue.severity === "critical";

                return (
                  <div
                    key={issue.id}
                    onClick={() => {
                      soundEffects.playClick();
                      setSelectedIssue(issue);
                    }}
                    className={`p-4 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? "bg-surface-100 border-sky-400 shadow-lg ring-1 ring-sky-400/40"
                        : isCritical
                        ? "bg-surface-200/80 border-rose-500/40 hover:border-rose-500/70"
                        : "bg-surface-200/80 border-border-subtle hover:border-slate-600"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <Badge
                          variant={
                            issue.severity === "critical"
                              ? "danger"
                              : issue.severity === "warning"
                              ? "warning"
                              : "neutral"
                          }
                          size="sm"
                        >
                          {issue.severity.toUpperCase()}
                        </Badge>
                        <span className="text-xs font-bold text-white">{issue.title}</span>
                      </div>

                      <div className="flex items-center gap-1.5 font-mono text-[10px] text-slate-400">
                        <span>ns: {issue.namespace}</span>
                        <span>•</span>
                        <span>{issue.resourceKind}</span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed mb-3">{issue.symptom}</p>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border-subtle/60">
                      <div className="text-[11px] font-mono text-sky-400 flex items-center gap-1">
                        <Terminal className="w-3 h-3 text-slate-500" />
                        <span>{issue.kubectlDiagnosticCmd}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          variant="primary"
                          size="sm"
                          icon={<Zap className="w-3 h-3 text-emerald-300" />}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAutoFix(issue);
                          }}
                          className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs py-1"
                        >
                          Auto-Fix Issue
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Side: Deep Cause Inspector & Guided Resolution */}
        <div className="w-full lg:w-[420px] border-t lg:border-t-0 lg:border-l border-border-subtle bg-surface-200/50 p-4 flex flex-col gap-4 overflow-y-auto">
          {selectedIssue ? (
            <div className="space-y-4 animate-fade-in">
              <div className="p-4 rounded-xl bg-surface-100 border border-sky-500/30 space-y-3">
                <div className="flex items-center justify-between">
                  <Badge variant="primary" size="sm">
                    {selectedIssue.category.toUpperCase()}
                  </Badge>
                  <span className="text-[11px] font-mono text-slate-400">
                    {selectedIssue.resourceKind}: {selectedIssue.resourceName}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-white">{selectedIssue.title}</h3>

                <div className="space-y-1.5 pt-2 border-t border-border-subtle">
                  <div className="text-[11px] font-bold text-amber-300 flex items-center gap-1">
                    <Info className="w-3.5 h-3.5" />
                    <span>Root Cause Analysis (Why does this happen?)</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{selectedIssue.rootCause}</p>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-border-subtle">
                  <div className="text-[11px] font-bold text-emerald-300 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Recommended Remediation</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {selectedIssue.fixDescription}
                  </p>
                </div>

                {/* Fix Command Box */}
                <div className="p-3 rounded-lg bg-surface-300 border border-border-subtle space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-slate-400">CLI Fix Command:</span>
                    <button
                      onClick={() => handleCopy(selectedIssue.fixCommand, selectedIssue.id)}
                      className="text-xs text-sky-400 hover:text-sky-300 flex items-center gap-1"
                    >
                      {copiedId === selectedIssue.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" /> Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" /> Copy
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="text-xs font-mono text-emerald-300 overflow-x-auto whitespace-pre-wrap break-all">
                    {selectedIssue.fixCommand}
                  </pre>
                </div>

                <Button
                  variant="primary"
                  size="md"
                  icon={<Zap className="w-4 h-4" />}
                  onClick={() => handleAutoFix(selectedIssue)}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 shadow-md shadow-emerald-500/20 font-semibold"
                >
                  Apply Instant Self-Healing (+75 XP)
                </Button>
              </div>
            </div>
          ) : (
            <div className="p-6 rounded-xl bg-surface-100/50 border border-dashed border-border-subtle text-center text-xs text-slate-400 space-y-2">
              <Stethoscope className="w-6 h-6 mx-auto text-slate-500 mb-1" />
              <div className="font-semibold text-slate-300">Select any diagnostic issue on the left</div>
              <p className="leading-relaxed">
                Click an issue to read its plain-English explanation, view real kubectl fix commands, or heal the cluster instantly with one click.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
