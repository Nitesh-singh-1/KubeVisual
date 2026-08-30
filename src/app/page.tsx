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
} from "lucide-react";
import { Button } from "@/components/common/Button";
import { Badge } from "@/components/common/Badge";
import { MASTER_CURRICULUM } from "@/data/curriculum";
import { MISSIONS } from "@/data/missions";
import { SCENARIOS } from "@/lib/kubernetes/scenarios";
import { useProgressStore } from "@/lib/storage/progress-store";

export default function LandingPage() {
  const { totalCommandsExecuted, completedMissions, getOverallProgressPercentage } = useProgressStore();
  const overallPercent = getOverallProgressPercentage(MASTER_CURRICULUM.length, MISSIONS.length);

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
              100% In-Browser Simulation • No Cluster Needed
            </span>
          </div>

          {/* Main Title */}
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-tight">
            Learn Kubernetes by{" "}
            <span className="bg-gradient-to-r from-blue-400 via-sky-300 to-indigo-400 bg-clip-text text-transparent">
              actually using it.
            </span>
          </h1>

          {/* Subtitle */}
          <p className="max-w-2xl mx-auto text-base sm:text-lg text-slate-300 leading-relaxed">
            A browser-based Kubernetes learning playground where you can create resources, run real kubectl commands, break things, fix them, and learn without owning a cluster.
          </p>

          {/* Highlights Row */}
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-mono text-slate-400 pt-2">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> No cluster required
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Zero installation
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Interactive troubleshooting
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

            <Link href="/curriculum">
              <Button
                variant="secondary"
                size="lg"
                icon={<BookOpen className="w-4 h-4 text-sky-400" />}
                className="px-6"
              >
                Explore Curriculum (16 Chapters)
              </Button>
            </Link>

            <Link href="/missions">
              <Button
                variant="outline"
                size="lg"
                icon={<Target className="w-4 h-4 text-amber-400" />}
                className="px-6"
              >
                DevOps Missions
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Progress & Live Stats Banner (if user has used playground) */}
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
            <div className="text-2xl font-bold font-mono text-purple-400">100+</div>
            <div className="text-xs text-slate-400 mt-0.5">MCQ Assessment Questions</div>
          </div>
          <div className="p-3 rounded-xl bg-surface-100/60 border border-border-subtle/50">
            <div className="text-2xl font-bold font-mono text-emerald-400">
              {totalCommandsExecuted}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">Your Commands Executed</div>
          </div>
        </div>
      </section>

      {/* Core Learning Philosophy Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 border-b border-border-subtle max-w-6xl mx-auto space-y-12">
        <div className="text-center space-y-3">
          <Badge variant="purple" size="md">
            THE LEARNING WORKFLOW
          </Badge>
          <h2 className="text-2xl sm:text-3xl font-bold text-white">
            Learn → Execute → See What Happened → Understand
          </h2>
          <p className="text-sm text-slate-400 max-w-2xl mx-auto">
            Reading static documentation is boring and ineffective. KubeVisual combines interactive terminal execution, live topology visualizers, and causality analysis.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="p-6 rounded-2xl bg-surface-100 border border-border-subtle space-y-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-sky-400">
              <Terminal className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-100">Realistic kubectl CLI</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Run real kubectl commands with flag support, tab autocompletion, output formatters (`-o wide`, `-o yaml`), and Beginner Mode command token decomposition.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-surface-100 border border-border-subtle space-y-3">
            <div className="w-10 h-10 rounded-xl bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <Activity className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-100">Visual Topology Canvas</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Watch Pods dynamically spawn on Worker Nodes when you scale deployments, see Service endpoints bind to matching Pod IPs, and observe health status transitions.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-surface-100 border border-border-subtle space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Zap className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-100">Live Traffic &amp; Load Balancing</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Watch animated traffic packets flow from clients through Services and kube-proxy into balanced Pods, or bounce off broken selectors.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-surface-100 border border-border-subtle space-y-3">
            <div className="w-10 h-10 rounded-xl bg-amber-600/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-100">&quot;Why Did This Happen?&quot;</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Click &quot;Why?&quot; on any executed command to inspect the exact causality chain: Deployment Controller → ReplicaSet → Scheduler → Kubelet → Endpoints.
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
          <div>Built for learners, DevOps engineers, and students worldwide.</div>
        </div>
      </footer>
    </div>
  );
}
