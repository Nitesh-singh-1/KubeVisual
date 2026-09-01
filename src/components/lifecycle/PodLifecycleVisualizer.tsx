"use client";

import React, { useState } from "react";
import {
  RotateCcw,
  Activity,
  HeartPulse,
  Flame,
  Zap,
  CheckCircle2,
  AlertTriangle,
  Play,
  Pause,
  Info,
  Clock,
  Layers,
  ShieldCheck,
  Power,
  RefreshCw,
} from "lucide-react";
import { Button } from "../common/Button";
import { Badge } from "../common/Badge";
import { useProgressStore } from "@/lib/storage/progress-store";
import { soundEffects } from "@/lib/audio/sound-effects";

type PodPhase = "Pending" | "InitContainers" | "ContainerCreating" | "Running" | "CrashLoopBackOff" | "Terminating" | "Succeeded";

export function PodLifecycleVisualizer() {
  const [currentPhase, setCurrentPhase] = useState<PodPhase>("Running");
  const [readinessHealthy, setReadinessHealthy] = useState<boolean>(true);
  const [livenessHealthy, setLivenessHealthy] = useState<boolean>(true);
  const [startupHealthy, setStartupHealthy] = useState<boolean>(true);
  const [restartCount, setRestartCount] = useState<number>(0);
  const [serviceTrafficActive, setServiceTrafficActive] = useState<boolean>(true);
  const [backoffDelay, setBackoffDelay] = useState<number>(10);
  const [gracePeriodRemaining, setGracePeriodRemaining] = useState<number | null>(null);

  const { unlockBadge, addXp } = useProgressStore();

  const handleToggleReadiness = () => {
    const next = !readinessHealthy;
    setReadinessHealthy(next);
    setServiceTrafficActive(next && currentPhase === "Running");
    soundEffects.playClick();
    unlockBadge("probe_expert");
    addXp(25);
  };

  const handleToggleLiveness = () => {
    const next = !livenessHealthy;
    setLivenessHealthy(next);
    soundEffects.playClick();
    if (!next && currentPhase === "Running") {
      // Trigger restart
      soundEffects.playError();
      setTimeout(() => {
        setRestartCount((prev) => prev + 1);
        setCurrentPhase("ContainerCreating");
        setTimeout(() => {
          setCurrentPhase("Running");
          setLivenessHealthy(true);
          soundEffects.playSuccess();
        }, 1500);
      }, 1000);
    }
  };

  const handleTriggerCrash = () => {
    soundEffects.playError();
    setCurrentPhase("CrashLoopBackOff");
    setServiceTrafficActive(false);
    setBackoffDelay((prev) => Math.min(300, prev * 2));
    setRestartCount((prev) => prev + 1);
    unlockBadge("probe_expert");
    addXp(30);
  };

  const handleRecoverPod = () => {
    soundEffects.playHeal();
    setCurrentPhase("Running");
    setReadinessHealthy(true);
    setLivenessHealthy(true);
    setServiceTrafficActive(true);
    setBackoffDelay(10);
  };

  const handleTriggerTermination = () => {
    soundEffects.playClick();
    setCurrentPhase("Terminating");
    setServiceTrafficActive(false);
    setGracePeriodRemaining(30);

    let count = 30;
    const interval = setInterval(() => {
      count -= 5;
      if (count <= 0) {
        clearInterval(interval);
        setGracePeriodRemaining(null);
        setCurrentPhase("Succeeded");
        soundEffects.playSuccess();
      } else {
        setGracePeriodRemaining(count);
      }
    }, 400);
  };

  const phasesList: { id: PodPhase; label: string; desc: string }[] = [
    { id: "Pending", label: "1. Pending", desc: "Pod accepted by API server, waiting for scheduling & image download." },
    { id: "InitContainers", label: "2. Init Containers", desc: "Sequential setup tasks (database migration, config prep)." },
    { id: "ContainerCreating", label: "3. Creating", desc: "Kubelet invoking CRI (containerd) & CNI to assign Pod IP." },
    { id: "Running", label: "4. Running", desc: "At least one container is executing. Probes determining health." },
    { id: "Terminating", label: "5. Terminating", desc: "PreStop hook ➔ SIGTERM ➔ 30s grace period ➔ SIGKILL." },
  ];

  return (
    <div className="flex flex-col h-full bg-[#080c14] border border-border-subtle rounded-xl overflow-hidden font-sans select-none">
      {/* Top Banner */}
      <div className="p-4 border-b border-border-subtle bg-surface-200/60 flex flex-wrap items-center justify-between gap-3 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-purple-500/20 border border-purple-500/30 text-purple-400">
            <HeartPulse className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              Pod Lifecycle & Container Probe State Machine
              <Badge
                variant={
                  currentPhase === "Running"
                    ? "success"
                    : currentPhase === "CrashLoopBackOff"
                    ? "danger"
                    : "warning"
                }
                size="sm"
              >
                Phase: {currentPhase}
              </Badge>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Interactive sandbox demonstrating Pod transitions, Liveness/Readiness probes, and self-healing.
            </p>
          </div>
        </div>

        {/* Phase Reset / Action Buttons */}
        <div className="flex items-center gap-2">
          {currentPhase !== "Running" ? (
            <Button
              variant="primary"
              size="sm"
              icon={<RotateCcw className="w-3.5 h-3.5" />}
              onClick={handleRecoverPod}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs"
            >
              Recover / Restart Pod
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              icon={<Power className="w-3.5 h-3.5 text-rose-400" />}
              onClick={handleTriggerTermination}
              className="text-xs"
            >
              Simulate SIGTERM (Shutdown)
            </Button>
          )}
        </div>
      </div>

      {/* Main Split */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0">
        {/* Left: Interactive State Transition Diagram */}
        <div className="flex-1 p-4 overflow-y-auto space-y-4">
          {/* Visual State Pipeline */}
          <div className="p-4 rounded-xl bg-surface-100 border border-border-subtle space-y-3">
            <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
              Pod Phase Progression
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {phasesList.map((p) => {
                const isActive = currentPhase === p.id;
                return (
                  <div
                    key={p.id}
                    onClick={() => {
                      soundEffects.playClick();
                      setCurrentPhase(p.id);
                    }}
                    className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                      isActive
                        ? "bg-purple-600/20 border-purple-400 shadow-md ring-2 ring-purple-400/40"
                        : "bg-surface-200/70 border-border-subtle hover:border-slate-600"
                    }`}
                  >
                    <div className={`text-xs font-bold ${isActive ? "text-purple-300" : "text-slate-300"}`}>
                      {p.label}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1 line-clamp-2 leading-tight">
                      {p.desc}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Active Live Simulation Node Box */}
          <div className="p-5 rounded-2xl bg-surface-200/90 border border-border-subtle space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border-subtle">
              <div className="flex items-center gap-2">
                <span
                  className={`w-3 h-3 rounded-full ${
                    currentPhase === "Running"
                      ? "bg-emerald-400 animate-pulse"
                      : currentPhase === "CrashLoopBackOff"
                      ? "bg-rose-500 animate-ping"
                      : "bg-amber-400"
                  }`}
                />
                <span className="text-sm font-bold text-white font-mono">pod/payment-worker-8d7b</span>
              </div>

              <div className="flex items-center gap-2 font-mono text-xs text-slate-400">
                <span>Restarts: <strong className="text-amber-400">{restartCount}</strong></span>
                <span>•</span>
                <span>Node: <strong>node-worker-1</strong></span>
              </div>
            </div>

            {/* Live Container Inside Pod */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Readiness Probe Card */}
              <div className="p-3.5 rounded-xl bg-surface-100 border border-border-subtle space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-sky-400" />
                    Readiness Probe
                  </span>
                  <Badge variant={readinessHealthy ? "success" : "danger"} size="sm">
                    {readinessHealthy ? "Passing (200 OK)" : "Failing (503)"}
                  </Badge>
                </div>
                <p className="text-[11px] text-slate-400">
                  Controls whether this Pod receives Service load-balancer traffic.
                </p>
                <button
                  onClick={handleToggleReadiness}
                  className={`w-full py-1.5 px-3 rounded-lg text-xs font-semibold border transition-all ${
                    readinessHealthy
                      ? "bg-rose-500/10 border-rose-500/30 text-rose-300 hover:bg-rose-500/20"
                      : "bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20"
                  }`}
                >
                  {readinessHealthy ? "Simulate Readiness Failure" : "Restore Readiness Probe"}
                </button>
              </div>

              {/* Liveness Probe Card */}
              <div className="p-3.5 rounded-xl bg-surface-100 border border-border-subtle space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                    <HeartPulse className="w-3.5 h-3.5 text-emerald-400" />
                    Liveness Probe
                  </span>
                  <Badge variant={livenessHealthy ? "success" : "danger"} size="sm">
                    {livenessHealthy ? "Alive" : "Deadlocked (Timeout)"}
                  </Badge>
                </div>
                <p className="text-[11px] text-slate-400">
                  If this probe fails, Kubelet restarts the container immediately.
                </p>
                <button
                  onClick={handleToggleLiveness}
                  className={`w-full py-1.5 px-3 rounded-lg text-xs font-semibold border transition-all ${
                    livenessHealthy
                      ? "bg-rose-500/10 border-rose-500/30 text-rose-300 hover:bg-rose-500/20"
                      : "bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20"
                  }`}
                >
                  {livenessHealthy ? "Simulate Deadlock / Kill" : "Restore Liveness Probe"}
                </button>
              </div>

              {/* Traffic & Service Routing Indicator */}
              <div className="p-3.5 rounded-xl bg-surface-100 border border-border-subtle space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                    Service Endpoints
                  </span>
                  <Badge variant={serviceTrafficActive ? "success" : "neutral"} size="sm">
                    {serviceTrafficActive ? "Serving Traffic" : "Disconnected"}
                  </Badge>
                </div>
                <p className="text-[11px] text-slate-400">
                  {serviceTrafficActive
                    ? "Pod IP (10.244.1.42) is registered in EndpointSlice."
                    : "Traffic safely diverted to other healthy Pods."}
                </p>
                <button
                  onClick={handleTriggerCrash}
                  disabled={currentPhase === "CrashLoopBackOff"}
                  className="w-full py-1.5 px-3 rounded-lg text-xs font-semibold border border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                >
                  Simulate OOM / Exit Code 137
                </button>
              </div>
            </div>

            {/* CrashLoopBackOff Banner (If in CrashLoop) */}
            {currentPhase === "CrashLoopBackOff" && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs space-y-1.5 animate-fade-in">
                <div className="font-bold flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-rose-400 animate-bounce" />
                  CrashLoopBackOff: Exponential Backoff ({backoffDelay}s delay)
                </div>
                <p className="text-slate-300">
                  Kubernetes detected repeated crashes. To prevent CPU starvation on the host node, Kubelet waits {backoffDelay}s before trying to restart the container again (10s ➔ 20s ➔ 40s ➔ 80s ➔ max 300s).
                </p>
              </div>
            )}

            {/* Termination Banner */}
            {gracePeriodRemaining !== null && (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs space-y-1.5 animate-fade-in">
                <div className="font-bold flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-amber-400" />
                  SIGTERM Grace Period: {gracePeriodRemaining}s remaining
                </div>
                <p className="text-slate-300">
                  Container received SIGTERM. Finishing in-flight HTTP requests and closing database connections before SIGKILL is dispatched.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right: Plain-English Explanations & Interview Secrets */}
        <div className="w-full lg:w-96 border-t lg:border-t-0 lg:border-l border-border-subtle bg-surface-200/50 p-4 flex flex-col gap-4 overflow-y-auto">
          <div className="p-4 rounded-xl bg-surface-100 border border-border-subtle space-y-3">
            <h3 className="text-xs font-bold text-sky-400 uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              Liveness vs. Readiness Cheat Sheet
            </h3>

            <div className="space-y-3 text-xs">
              <div className="p-2.5 rounded-lg bg-surface-200 border border-border-subtle space-y-1">
                <div className="font-semibold text-emerald-300">🩺 Liveness Probe (&quot;Is it alive?&quot;)</div>
                <p className="text-slate-300 text-[11px] leading-relaxed">
                  Used to catch deadlocks or hung processes. When it fails, Kubernetes <strong>kills and restarts</strong> the container.
                </p>
              </div>

              <div className="p-2.5 rounded-lg bg-surface-200 border border-border-subtle space-y-1">
                <div className="font-semibold text-sky-300">🚦 Readiness Probe (&quot;Is it ready for traffic?&quot;)</div>
                <p className="text-slate-300 text-[11px] leading-relaxed">
                  Used when the app is warming up or temporarily overloaded. When it fails, Kubernetes <strong>does NOT kill it</strong> — it just removes it from Service Endpoints so users don&apos;t get errors.
                </p>
              </div>

              <div className="p-2.5 rounded-lg bg-surface-200 border border-border-subtle space-y-1">
                <div className="font-semibold text-purple-300">🚀 Startup Probe (&quot;Has it finished booting?&quot;)</div>
                <p className="text-slate-300 text-[11px] leading-relaxed">
                  Disables Liveness and Readiness checks until the container has finished its slow initialization (e.g. legacy Java/Spring apps).
                </p>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200 space-y-1.5">
            <div className="font-bold flex items-center gap-1.5">
              <Info className="w-4 h-4" /> Top Interview Question:
            </div>
            <p className="text-slate-300 text-[11px] leading-relaxed">
              <strong>Q:</strong> What is the difference between CrashLoopBackOff and ImagePullBackOff?
              <br />
              <strong>A:</strong> ImagePullBackOff means the container was never able to download. CrashLoopBackOff means the container downloaded and started, but immediately crashed with an exit code.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
