"use client";

import React, { useState } from "react";
import {
  Zap,
  Boxes,
  Server,
  Play,
  RotateCcw,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Terminal,
  Activity,
  Layers,
  Bug,
  HelpCircle,
  Copy,
} from "lucide-react";
import { soundEffects } from "@/lib/audio/sound-effects";

interface QuickAction {
  id: string;
  label: string;
  command: string;
  icon: string;
  category: "deploy" | "scale" | "network" | "chaos" | "inspect";
  description: string;
}

const QUICK_ACTIONS: QuickAction[] = [
  // Deploy
  {
    id: "run-nginx",
    label: "Deploy Nginx Pod",
    command: "kubectl run nginx --image=nginx:1.25.0",
    icon: "🚀",
    category: "deploy",
    description: "Launches a standalone Nginx webserver container in the default namespace.",
  },
  {
    id: "deploy-redis",
    label: "Deploy Redis Cache",
    command: "kubectl create deployment redis --image=redis:alpine --replicas=2",
    icon: "⚡",
    category: "deploy",
    description: "Creates a 2-replica Redis cache deployment.",
  },
  {
    id: "deploy-fullstack",
    label: "Deploy Microservices",
    command: "kubectl create deployment frontend --image=nginx --replicas=3",
    icon: "📦",
    category: "deploy",
    description: "Deploys a 3-tier microservice architecture.",
  },

  // Scale & Ops
  {
    id: "scale-up",
    label: "Scale Replicas to 5",
    command: "kubectl scale deployment web-app --replicas=5",
    icon: "📈",
    category: "scale",
    description: "Scales up the web-app deployment to 5 replicas.",
  },
  {
    id: "rollout-restart",
    label: "Rolling Restart",
    command: "kubectl rollout restart deployment web-app",
    icon: "🔄",
    category: "scale",
    description: "Triggers a zero-downtime rolling restart of all pods.",
  },
  {
    id: "rollout-undo",
    label: "Rollback to Previous",
    command: "kubectl rollout undo deployment web-app",
    icon: "⏪",
    category: "scale",
    description: "Rolls back to the previous deployment revision.",
  },

  // Network
  {
    id: "expose-svc",
    label: "Expose Service (Port 80)",
    command: "kubectl expose deployment web-app --port=80 --target-port=80",
    icon: "🌐",
    category: "network",
    description: "Creates a ClusterIP service load balancer for web-app.",
  },
  {
    id: "get-endpoints",
    label: "Get Endpoints",
    command: "kubectl get endpoints",
    icon: "🎯",
    category: "network",
    description: "Lists active Pod backend IP targets mapped to services.",
  },

  // Chaos Lab
  {
    id: "kill-pod",
    label: "Delete/Crash a Pod",
    command: "kubectl delete pod nginx",
    icon: "💥",
    category: "chaos",
    description: "Simulates sudden container death and tests self-healing.",
  },
  {
    id: "bad-image",
    label: "Trigger ImagePullBackOff",
    command: "kubectl set image deployment web-app nginx=nginx:broken-nonexistent-tag",
    icon: "⚠️",
    category: "chaos",
    description: "Updates deployment to an invalid image tag to trigger ImagePullBackOff.",
  },

  // Inspect
  {
    id: "get-pods-wide",
    label: "List Pods (Wide)",
    command: "kubectl get pods -o wide",
    icon: "🔍",
    category: "inspect",
    description: "Displays Pod status, IPs, and assigned worker nodes.",
  },
  {
    id: "cluster-info",
    label: "Cluster Overview",
    command: "kubectl cluster-info",
    icon: "ℹ️",
    category: "inspect",
    description: "Displays Control Plane and CoreDNS endpoint information.",
  },
];

interface QuickActionDockProps {
  onRunCommand: (command: string) => void;
}

export function QuickActionDock({ onRunCommand }: QuickActionDockProps) {
  const [activeCategory, setActiveCategory] = useState<"all" | "deploy" | "scale" | "network" | "chaos" | "inspect">("all");
  const [isCollapsed, setIsCollapsed] = useState(false);

  const categories = [
    { id: "all", label: "All Actions" },
    { id: "deploy", label: "🚀 Deploy" },
    { id: "scale", label: "⚙️ Scale & Ops" },
    { id: "network", label: "🌐 Network" },
    { id: "chaos", label: "💥 Chaos Lab" },
    { id: "inspect", label: "🔍 Inspect" },
  ];

  const filtered = activeCategory === "all" ? QUICK_ACTIONS : QUICK_ACTIONS.filter((a) => a.category === activeCategory);

  const handleActionClick = (action: QuickAction) => {
    soundEffects.playClick();
    onRunCommand(action.command);
  };

  return (
    <div className="border-t border-border-subtle bg-surface-200/90 select-none">
      {/* Dock Bar Header */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-border-subtle/60 text-xs">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <Zap className="w-3 h-3 text-amber-400" /> Quick Actions:
          </span>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                soundEffects.playClick();
                setActiveCategory(c.id as any);
              }}
              className={`px-2 py-0.5 rounded text-[11px] font-medium transition-all ${
                activeCategory === c.id
                  ? "bg-blue-600/30 text-sky-300 border border-blue-500/30 font-semibold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="text-slate-400 hover:text-white p-1"
          title={isCollapsed ? "Expand Quick Actions" : "Collapse Quick Actions"}
        >
          {isCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Dock Action Pills Grid */}
      {!isCollapsed && (
        <div className="p-2.5 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5 max-h-36 overflow-y-auto">
          {filtered.map((action) => (
            <button
              key={action.id}
              onClick={() => handleActionClick(action)}
              title={`${action.command}\n\n${action.description}`}
              className="p-2 rounded-lg bg-surface-100 hover:bg-surface-50 border border-border-subtle hover:border-slate-500 text-left transition-all group flex items-start gap-1.5"
            >
              <span className="text-xs group-hover:scale-110 transition-transform">{action.icon}</span>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-medium text-slate-200 group-hover:text-sky-300 truncate">
                  {action.label}
                </div>
                <div className="text-[9px] font-mono text-slate-500 truncate mt-0.5">
                  {action.command}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
