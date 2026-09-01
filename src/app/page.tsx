"use client";

import React from "react";
import Link from "next/link";
import {
  Boxes,
  Terminal,
  Activity,
  FileCode,
  Target,
  Sparkles,
  BookOpen,
  ArrowRight,
  ShieldCheck,
  Zap,
  CheckCircle2,
  HelpCircle,
  Layers,
  Cpu,
  RefreshCw,
  Stethoscope,
  HeartPulse,
  Award,
} from "lucide-react";
import { Button } from "@/components/common/Button";
import { Badge } from "@/components/common/Badge";
import { MASTER_CURRICULUM } from "@/data/curriculum";
import { MISSIONS } from "@/data/missions";
import { SCENARIOS } from "@/lib/kubernetes/scenarios";
import { useProgressStore } from "@/lib/storage/progress-store";

export default function LandingPage() {
  const { totalCommandsExecuted, xp, getLevelInfo, getOverallProgressPercentage } = useProgressStore();
  const overallPercent = getOverallProgressPercentage(MASTER_CURRICULUM.length, MISSIONS.length);
  const { currentLevel } = getLevelInfo();

  return (
    <div className="flex-1 flex flex-col bg-[#080c14] text-slate-100 overflow-x-hidden">
      {/* Hero Section */}
      <section className="relative pt-16 pb-20 px-4 sm:px-6 lg:px-8 border-b border-border-subtle/80 overflow-hidden">
        {/* Glow background effects */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-blue-600/15 blur-[120px] rounded-full pointer-events-none" />
        <div className="absolute top-1/3 left-1/3 w-[300px] h-[300px] bg-purple-600/10 blur-[100px] rounded-full pointer-events-none" />

        <div className="relative max-w-5xl mx-auto text-center space-y-6">
          {/* Top Pill */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-100 border border-blue-500/30 shadow-lg animate-fade-in">
            <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-mono text-sky-300 font-medium">
              100% In-Browser Kubernetes Simulation • No Live Cluster Needed
            </span>
          </div>

          {/* Main Title */}
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-tight">
            Learn Kubernetes by{" "}
            <span className="bg-gradient-to-r from-blue-400 via-sky-300 to-indigo-400 bg-clip-text text-transparent">
              actually seeing it in action.
            </span>
          </h1>

          {/* Subtitle */}
          <p className="max-w-2xl mx-auto text-base sm:text-lg text-slate-300 leading-relaxed">
            An ultra-visual, interactive playground inspired by DockerPlay. Explore control plane internals, run real kubectl commands, debug outages with KubeDoctor, and test container probe state machines without installing anything.
          </p>

          {/* Highlights Row */}
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-mono text-slate-400 pt-2">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Zero installation
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Under The Hood Flow Tracing
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> KubeDoctor Self-Healing
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Web Audio feedback
            </span>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3.5 pt-4">
            <Link href="/playground">
              <Button
                variant="primary"
                size="lg"
                icon={<Terminal className="w-4 h-4" />}
                className="shadow-lg shadow-blue-500/25 px-6 font-semibold"
              >
                Launch Playground
              </Button>
            </Link>

            <Link href="/playground?tab=internals">
              <Button
                variant="secondary"
                size="lg"
                icon={<Cpu className="w-4 h-4 text-indigo-400" />}
                className="px-6"
              >
                Under The Hood Flow
              </Button>
            </Link>

            <Link href="/playground?tab=doctor">
              <Button
                variant="outline"
                size="lg"
                icon={<Stethoscope className="w-4 h-4 text-emerald-400" />}
                className="px-6"
              >
                KubeDoctor Studio
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Progress & Live Stats Banner */}
      <section className="py-6 bg-surface-200/40 border-b border-border-subtle">
        <div className="max-w-6xl mx-auto px-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
          <div className="p-3 rounded-xl bg-surface-100/60 border border-border-subtle/50">
            <div className="text-2xl font-bold font-mono text-sky-400">16</div>
            <div className="text-xs text-slate-400 mt-0.5">Curriculum Chapters</div>
          </div>
          <div className="p-3 rounded-xl bg-surface-100/60 border border-border-subtle/50">
            <div className="text-2xl font-bold font-mono text-amber-400">10</div>
            <div className="text-xs text-slate-400 mt-0.5">DevOps Missions</div>
          </div>
          <div className="p-3 rounded-xl bg-surface-100/60 border border-border-subtle/50">
            <div className="text-2xl font-bold font-mono text-purple-400">{xp} XP</div>
            <div className="text-xs text-slate-400 mt-0.5">Rank: {currentLevel.title}</div>
          </div>
          <div className="p-3 rounded-xl bg-surface-100/60 border border-border-subtle/50">
            <div className="text-2xl font-bold font-mono text-emerald-400">
              {totalCommandsExecuted}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">Commands Executed</div>
          </div>
        </div>
      </section>

      {/* Flagship Interactive Feature Modules */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 border-b border-border-subtle max-w-6xl mx-auto space-y-12">
        <div className="text-center space-y-3">
          <Badge variant="purple" size="md">
            INTERACTIVE LEARNING FEATURES
          </Badge>
          <h2 className="text-2xl sm:text-3xl font-bold text-white">
            Six Visual Superpowers To Master Kubernetes
          </h2>
          <p className="text-sm text-slate-400 max-w-2xl mx-auto">
            Traditional tutorials only teach command syntax. KubeVisual shows you what happens behind the scenes with interactive diagrams, real-time packet animations, and automated diagnostics.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Feature 1: Architecture & Internals */}
          <Link
            href="/playground?tab=internals"
            className="p-6 rounded-2xl bg-surface-100 border border-border-subtle hover:border-indigo-500/50 hover:bg-surface-50/50 transition-all space-y-3 group"
          >
            <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 group-hover:scale-110 transition-transform">
              <Cpu className="w-5 h-5" />
            </div>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-100 group-hover:text-indigo-300 transition-colors">
                Under The Hood: Architecture Flow
              </h3>
              <Badge variant="purple" size="sm">NEW</Badge>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Step-by-step token animation from client ➔ kube-apiserver ➔ etcd ➔ scheduler ➔ kubelet ➔ containerd ➔ kube-proxy. Click any component for interview secrets.
            </p>
          </Link>

          {/* Feature 2: KubeDoctor */}
          <Link
            href="/playground?tab=doctor"
            className="p-6 rounded-2xl bg-surface-100 border border-border-subtle hover:border-emerald-500/50 hover:bg-surface-50/50 transition-all space-y-3 group"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 group-hover:scale-110 transition-transform">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-100 group-hover:text-emerald-300 transition-colors">
                KubeDoctor: Diagnostic Studio
              </h3>
              <Badge variant="success" size="sm">HEAL</Badge>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Real-time cluster audit scanner. Detects CrashLoopBackOff, ImagePullBackOff, and mismatched Service selectors with one-click auto-healing.
            </p>
          </Link>

          {/* Feature 3: Pod Lifecycle & Probes */}
          <Link
            href="/playground?tab=lifecycle"
            className="p-6 rounded-2xl bg-surface-100 border border-border-subtle hover:border-purple-500/50 hover:bg-surface-50/50 transition-all space-y-3 group"
          >
            <div className="w-10 h-10 rounded-xl bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-400 group-hover:scale-110 transition-transform">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-100 group-hover:text-purple-300 transition-colors">
                Pod Lifecycle & Probes Lab
              </h3>
              <Badge variant="purple" size="sm">NEW</Badge>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Interactive probe sandbox. Toggle Liveness vs Readiness probe failures and observe container restarts vs Service traffic isolation.
            </p>
          </Link>

          {/* Feature 4: Live Traffic Flow */}
          <Link
            href="/playground?tab=traffic"
            className="p-6 rounded-2xl bg-surface-100 border border-border-subtle hover:border-sky-500/50 hover:bg-surface-50/50 transition-all space-y-3 group"
          >
            <div className="w-10 h-10 rounded-xl bg-sky-600/20 border border-sky-500/30 flex items-center justify-center text-sky-400 group-hover:scale-110 transition-transform">
              <Zap className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-100 group-hover:text-sky-300 transition-colors">
              Live Traffic & Load Balancing
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Watch animated traffic packets stream through ClusterIP Services, test Round-Robin algorithms, and inspect simulated latency telemetry.
            </p>
          </Link>

          {/* Feature 5: Terminal & Quick Actions */}
          <Link
            href="/playground"
            className="p-6 rounded-2xl bg-surface-100 border border-border-subtle hover:border-blue-500/50 hover:bg-surface-50/50 transition-all space-y-3 group"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 group-hover:scale-110 transition-transform">
              <Terminal className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-100 group-hover:text-blue-300 transition-colors">
              Realistic kubectl + Quick Actions
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Full CLI simulation with auto-complete, token explanations, and a floating Quick-Action dock for 1-click deployments and chaos drills.
            </p>
          </Link>

          {/* Feature 6: XP & Gamification */}
          <div className="p-6 rounded-2xl bg-surface-100 border border-border-subtle space-y-3">
            <div className="w-10 h-10 rounded-xl bg-amber-600/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Award className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-100">
              DevOps XP, Ranks & Badges
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Earn XP for executing commands, healing clusters in KubeDoctor, and passing quizzes. Unlock 10 collectible DevOps achievement badges.
            </p>
          </div>
        </div>
      </section>

      {/* Prebuilt Scenarios Teaser */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 border-b border-border-subtle max-w-6xl mx-auto space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge variant="info" size="md">
              ONE-CLICK LABS
            </Badge>
            <h2 className="text-2xl font-bold text-white mt-1">Prebuilt Cluster Scenarios</h2>
            <p className="text-xs text-slate-400 mt-1">
              Load ready-made realistic architectures or intentionally broken environments in 1 click.
            </p>
          </div>

          <Link href="/playground">
            <Button variant="outline" size="sm" icon={<ArrowRight className="w-4 h-4" />} iconPosition="right">
              View in Playground
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {SCENARIOS.map((sc) => (
            <div
              key={sc.id}
              className="p-5 rounded-xl bg-surface-100 border border-border-subtle hover:border-slate-500 transition-all flex flex-col justify-between space-y-3"
            >
              <div className="space-y-2">
                <Badge variant={sc.category === "troubleshooting" ? "danger" : "purple"} size="sm">
                  {sc.badge}
                </Badge>
                <h3 className="text-sm font-semibold text-slate-100">{sc.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{sc.description}</p>
              </div>

              <Link href={`/playground?scenario=${sc.id}`}>
                <Button variant="secondary" size="xs" className="w-full">
                  Load Scenario
                </Button>
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Curriculum Roadmap Overview */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto space-y-8">
        <div className="text-center space-y-2">
          <Badge variant="purple" size="md">
            FULL CURRICULUM ROADMAP
          </Badge>
          <h2 className="text-2xl sm:text-3xl font-bold text-white">
            From Zero to Kubernetes DevOps Pro
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {MASTER_CURRICULUM.map((ch) => (
            <Link
              key={ch.id}
              href={`/curriculum?chapter=${ch.id}`}
              className="p-4 rounded-xl bg-surface-100 border border-border-subtle hover:border-sky-500/50 hover:bg-surface-50/50 transition-all flex items-center justify-between group"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-surface-200 border border-border-subtle flex items-center justify-center font-mono text-xs font-bold text-sky-400 flex-shrink-0 group-hover:scale-105 transition-transform">
                  {ch.number}
                </div>
                <div className="truncate">
                  <div className="text-xs font-semibold text-slate-100 group-hover:text-sky-300 transition-colors truncate">
                    {ch.title}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">{ch.shortDescription}</div>
                </div>
              </div>

              <Badge variant="neutral" size="sm" className="flex-shrink-0 ml-2">
                {ch.badge}
              </Badge>
            </Link>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto py-8 border-t border-border-subtle bg-surface-300/60 text-center text-xs text-slate-500 font-mono">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Boxes className="w-4 h-4 text-sky-400" />
            <span className="text-slate-300 font-semibold">KubeVisual</span> — Kubernetes Interactive Education Platform
          </div>
          <div>Inspired by DockerPlay. Built for learners and DevOps engineers worldwide.</div>
        </div>
      </footer>
    </div>
  );
}
