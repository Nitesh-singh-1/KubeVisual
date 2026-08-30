"use client";

import React, { useState, useEffect } from "react";
import {
  Boxes,
  Cpu,
  Server,
  Activity,
  AlertTriangle,
  Layers,
  Network,
  ShieldAlert,
  Info,
} from "lucide-react";
import { getKubernetesProvider } from "@/lib/kubernetes/simulated-provider";
import { ClusterState, K8sPod, K8sNode, K8sService } from "@/lib/kubernetes/types";
import { Badge } from "../common/Badge";
import { formatAge } from "@/lib/utils";

export interface VisualTopologyProps {
  onSelectResource?: (kind: string, name: string) => void;
  onSwitchToTraffic?: () => void;
}

export function VisualTopology({ onSelectResource, onSwitchToTraffic }: VisualTopologyProps) {
  const [clusterState, setClusterState] = useState<ClusterState | null>(null);
  const [selectedItem, setSelectedItem] = useState<{ type: "node" | "pod" | "service"; name: string } | null>(null);

  useEffect(() => {
    const provider = getKubernetesProvider();
    const unsubscribe = provider.subscribe((state) => {
      setClusterState(state);
    });
    return () => unsubscribe();
  }, []);

  if (!clusterState) return null;

  const controlPlaneNode = clusterState.nodes.find((n) => n.status.role === "control-plane");
  const workerNodes = clusterState.nodes.filter((n) => n.status.role === "worker");
  const activeNs = clusterState.currentNamespace;

  const getStatusColor = (phase: string) => {
    switch (phase) {
      case "Running":
        return "border-emerald-500/40 bg-emerald-500/10 text-emerald-300";
      case "Pending":
      case "ContainerCreating":
        return "border-amber-500/40 bg-amber-500/10 text-amber-300 animate-pulse";
      case "CrashLoopBackOff":
      case "ImagePullBackOff":
      case "Failed":
        return "border-rose-500/50 bg-rose-500/15 text-rose-300 animate-pulse";
      default:
        return "border-slate-700 bg-slate-800 text-slate-400";
    }
  };

  const getStatusDot = (phase: string) => {
    switch (phase) {
      case "Running":
        return "bg-emerald-400";
      case "Pending":
      case "ContainerCreating":
        return "bg-amber-400";
      case "CrashLoopBackOff":
      case "ImagePullBackOff":
      case "Failed":
        return "bg-rose-400";
      default:
        return "bg-slate-400";
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#080c14] border border-border-subtle rounded-xl overflow-hidden p-4 space-y-4 select-none">
      {/* Topology Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border-subtle/70">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-blue-600/20 border border-blue-500/30 text-sky-400">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-semibold text-slate-100 flex items-center gap-2">
              Visual Cluster Topology
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-surface-200 text-slate-400">
                ns: {activeNs}
              </span>
            </h3>
            <p className="text-[11px] text-slate-400">
              Live physical nodes, scheduled Pods, and active Services mapping.
            </p>
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-3 text-[10px] font-mono text-slate-400">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400" /> Running
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" /> Pending
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-rose-400 animate-pulse" /> Error / BackOff
          </span>
        </div>
      </div>

      {/* Control Plane Section */}
      {controlPlaneNode && (
        <div className="p-3.5 rounded-xl bg-gradient-to-r from-surface-200/90 to-surface-100/90 border border-blue-500/20 shadow-md">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Server className="w-4 h-4 text-sky-400" />
              <span className="text-xs font-semibold text-slate-100">{controlPlaneNode.metadata.name}</span>
              <Badge variant="info" size="sm">
                Control Plane
              </Badge>
            </div>
            <span className="text-[11px] font-mono text-slate-400">{controlPlaneNode.status.internalIP}</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
            {["kube-apiserver", "etcd-store", "kube-scheduler", "kube-controller-mgr"].map((comp) => (
              <div
                key={comp}
                className="flex items-center gap-1.5 p-2 rounded-lg bg-surface-300/80 border border-border-subtle/50 text-[11px] text-slate-300 font-mono"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span className="truncate">{comp}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Services Bar */}
      {clusterState.services.filter((s) => (s.metadata.namespace || "default") === activeNs).length > 0 && (
        <div className="p-3 rounded-xl bg-surface-200/50 border border-border-subtle space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-purple-300">
              <Network className="w-3.5 h-3.5 text-purple-400" />
              <span>Active Services &amp; Load Balancing Targets ({activeNs})</span>
            </div>
            {onSwitchToTraffic && (
              <button
                onClick={onSwitchToTraffic}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-500/10 border border-sky-500/30 text-sky-300 text-xs font-mono hover:bg-sky-500/20 transition-all"
              >
                <span>⚡ Simulate Traffic Flow</span>
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {clusterState.services
              .filter((s) => (s.metadata.namespace || "default") === activeNs)
              .map((svc) => {
                const ep = clusterState.endpoints.find(
                  (e) => e.metadata.name === svc.metadata.name && (e.metadata.namespace || "default") === activeNs
                );
                const epCount = ep?.subsets?.[0]?.addresses?.length || 0;
                return (
                  <button
                    key={svc.metadata.name}
                    onClick={() => onSelectResource?.("services", svc.metadata.name)}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-purple-500/10 border border-purple-500/30 hover:border-purple-400 text-xs font-mono text-purple-200 transition-all hover:scale-[1.02]"
                  >
                    <span className="font-bold">{svc.metadata.name}</span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300">
                      {svc.spec.type}
                    </span>
                    <span className="text-[10px] text-slate-400">({epCount} endpoints)</span>
                  </button>
                );
              })}
          </div>
        </div>
      )}

      {/* Worker Nodes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
        {workerNodes.map((node) => {
          const nodePods = clusterState.pods.filter(
            (p) => p.spec.nodeName === node.metadata.name && ((p.metadata.namespace || "default") === activeNs || activeNs === "all")
          );

          return (
            <div
              key={node.metadata.name}
              className="flex flex-col p-4 rounded-xl bg-surface-200/70 border border-border-subtle hover:border-slate-500/80 transition-colors shadow-sm"
            >
              {/* Node Header */}
              <div className="flex items-center justify-between pb-2.5 border-b border-border-subtle/50 mb-3">
                <div className="flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-semibold text-slate-100">{node.metadata.name}</span>
                  <Badge variant="neutral" size="sm">
                    Worker
                  </Badge>
                </div>
                <div className="text-[11px] font-mono text-slate-400 flex items-center gap-2">
                  <span>{node.status.internalIP}</span>
                  <span className="px-1.5 py-0.2 rounded bg-surface-300 border border-border-subtle text-[10px]">
                    {nodePods.length} Pods
                  </span>
                </div>
              </div>

              {/* Node Pods Container */}
              <div className="flex-1 space-y-2 overflow-y-auto min-h-[140px]">
                {nodePods.length === 0 ? (
                  <div className="h-full flex items-center justify-center border border-dashed border-border-subtle/50 rounded-lg p-6 text-slate-500 text-xs text-center">
                    No scheduled Pods on this node for namespace &apos;{activeNs}&apos;
                  </div>
                ) : (
                  nodePods.map((pod) => (
                    <button
                      key={pod.metadata.uid}
                      onClick={() => onSelectResource?.("pods", pod.metadata.name)}
                      className={`w-full flex items-center justify-between p-2.5 rounded-lg border text-left transition-all hover:scale-[1.01] ${getStatusColor(
                        pod.status.phase
                      )}`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${getStatusDot(pod.status.phase)}`} />
                        <div className="truncate">
                          <div className="text-xs font-semibold text-slate-100 truncate">{pod.metadata.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono truncate">
                            {pod.spec.containers[0]?.image || "image"} • IP: {pod.status.podIP || "Pending"}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0 text-[10px] font-mono">
                        <span className="font-medium">{pod.status.phase}</span>
                        {pod.status.restartCount > 0 && (
                          <span className="px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-300">
                            ↺{pod.status.restartCount}
                          </span>
                        )}
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
