"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Network,
  Play,
  Pause,
  Send,
  Activity,
  Server,
  Boxes,
  CheckCircle2,
  AlertTriangle,
  Zap,
  RotateCcw,
  Sliders,
  Radio,
  ArrowRight,
} from "lucide-react";
import { Button } from "../common/Button";
import { Badge } from "../common/Badge";
import { getKubernetesProvider } from "@/lib/kubernetes/simulated-provider";
import { ClusterState, K8sService, K8sPod } from "@/lib/kubernetes/types";
import { matchLabels } from "@/lib/kubernetes/reconciler";

interface Packet {
  id: string;
  source: { x: number; y: number };
  target: { x: number; y: number; podName: string; healthy: boolean };
  progress: number; // 0 to 1
  speed: number;
  status: "in-flight" | "success" | "dropped";
  color: string;
  serviceName: string;
}

interface LogEntry {
  id: string;
  timestamp: string;
  service: string;
  targetPod: string;
  podIp: string;
  status: number;
  latencyMs: number;
  message: string;
}

export function NetworkTrafficVisualizer() {
  const [clusterState, setClusterState] = useState<ClusterState | null>(null);
  const [selectedService, setSelectedService] = useState<string>("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [trafficRate, setTrafficRate] = useState(2); // packets per second
  const [algorithm, setAlgorithm] = useState<"round-robin" | "random">("round-robin");
  const [roundRobinIdx, setRoundRobinIdx] = useState(0);

  // Metrics
  const [stats, setStats] = useState({
    totalRequests: 0,
    successful: 0,
    dropped: 0,
    avgLatency: 14,
  });

  const [podStats, setPodStats] = useState<Record<string, number>>({});
  const [telemetryLogs, setTelemetryLogs] = useState<LogEntry[]>([]);

  // Active packets for animation
  const [packets, setPackets] = useState<Packet[]>([]);
  const requestRef = useRef<number | null>(null);
  const lastEmitTime = useRef<number>(Date.now());

  useEffect(() => {
    const provider = getKubernetesProvider();
    const unsubscribe = provider.subscribe((state) => {
      setClusterState(state);
      if (!selectedService && state.services.length > 0) {
        const defaultSvc = state.services.find((s) => s.metadata.name !== "kubernetes") || state.services[0];
        if (defaultSvc) setSelectedService(defaultSvc.metadata.name);
      }
    });
    return () => unsubscribe();
  }, [selectedService]);

  const activeNs = clusterState?.currentNamespace || "default";
  const services = clusterState?.services.filter((s) => (s.metadata.namespace || "default") === activeNs) || [];
  const currentSvc = services.find((s) => s.metadata.name === selectedService) || services[0];

  // Matching Pods for current service
  const targetPods = clusterState?.pods.filter(
    (p) =>
      (p.metadata.namespace || "default") === activeNs &&
      currentSvc?.spec.selector &&
      matchLabels(p.metadata.labels, currentSvc.spec.selector)
  ) || [];

  // Emit a new network packet
  const emitPacket = () => {
    if (!currentSvc) return;

    let targetPod: K8sPod | undefined;
    let isDropped = false;

    if (targetPods.length === 0) {
      isDropped = true;
    } else {
      if (algorithm === "round-robin") {
        const nextIdx = (roundRobinIdx + 1) % targetPods.length;
        setRoundRobinIdx(nextIdx);
        targetPod = targetPods[nextIdx];
      } else {
        targetPod = targetPods[Math.floor(Math.random() * targetPods.length)];
      }

      if (!targetPod || targetPod.status.phase !== "Running") {
        isDropped = true;
      }
    }

    const podName = targetPod ? targetPod.metadata.name : "none";
    const isHealthy = !isDropped && targetPod?.status.phase === "Running";

    const newPacket: Packet = {
      id: `pkt-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      source: { x: 50, y: 150 },
      target: {
        x: 550,
        y: targetPods.length > 0 ? 80 + (targetPods.indexOf(targetPod!) * 70) : 150,
        podName,
        healthy: isHealthy,
      },
      progress: 0,
      speed: 0.02 + Math.random() * 0.01,
      status: "in-flight",
      color: isHealthy ? "#00f0ff" : "#f43f5e",
      serviceName: currentSvc.metadata.name,
    };

    setPackets((prev) => [...prev.slice(-30), newPacket]);

    // Update stats
    setStats((prev) => ({
      ...prev,
      totalRequests: prev.totalRequests + 1,
      successful: isHealthy ? prev.successful + 1 : prev.successful,
      dropped: isHealthy ? prev.dropped : prev.dropped + 1,
    }));

    if (targetPod && isHealthy) {
      setPodStats((prev) => ({
        ...prev,
        [targetPod.metadata.name]: (prev[targetPod.metadata.name] || 0) + 1,
      }));
    }

    // Telemetry log
    const now = new Date().toLocaleTimeString();
    const log: LogEntry = {
      id: `log-${Date.now()}-${Math.random()}`,
      timestamp: now,
      service: currentSvc.metadata.name,
      targetPod: podName,
      podIp: targetPod?.status.podIP || "none",
      status: isHealthy ? 200 : targetPods.length === 0 ? 503 : 502,
      latencyMs: isHealthy ? Math.floor(8 + Math.random() * 18) : 0,
      message: isHealthy
        ? `Routed to Pod ${podName} (${targetPod?.status.podIP}:80) via iptables DNAT`
        : targetPods.length === 0
        ? `No endpoints found matching selector (Endpoints: <none>)`
        : `Target Pod ${podName} is unhealthy (${targetPod?.status.phase})`,
    };

    setTelemetryLogs((prev) => [log, ...prev].slice(0, 15));
  };

  // Animation Frame loop
  useEffect(() => {
    const updatePackets = () => {
      // Auto emit if streaming
      if (isStreaming) {
        const now = Date.now();
        const interval = 1000 / trafficRate;
        if (now - lastEmitTime.current >= interval) {
          emitPacket();
          lastEmitTime.current = now;
        }
      }

      setPackets((prev) =>
        prev
          .map((p) => ({
            ...p,
            progress: p.progress + p.speed,
            status: (p.progress >= 1 ? (p.target.healthy ? "success" : "dropped") : "in-flight") as Packet["status"],
          }))
          .filter((p) => p.progress < 1.1)
      );

      requestRef.current = requestAnimationFrame(updatePackets);
    };

    requestRef.current = requestAnimationFrame(updatePackets);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [isStreaming, trafficRate, currentSvc, targetPods, algorithm, roundRobinIdx]);

  const handleResetStats = () => {
    setStats({ totalRequests: 0, successful: 0, dropped: 0, avgLatency: 14 });
    setPodStats({});
    setTelemetryLogs([]);
    setPackets([]);
  };

  if (!clusterState) return null;

  return (
    <div className="flex flex-col h-full bg-[#080c14] border border-border-subtle rounded-xl overflow-hidden shadow-2xl font-sans">
      {/* Visualizer Header */}
      <div className="flex flex-wrap items-center justify-between p-4 border-b border-border-subtle bg-surface-200/90 gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-sky-500/10 border border-sky-500/30 text-sky-400">
            <Network className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              Kubernetes Network Traffic & Load Balancing Flow
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sky-500/10 text-sky-300 border border-sky-500/20">
                LIVE SIMULATOR
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Watch real-time request packets flow from Client $\rightarrow$ Service ClusterIP $\rightarrow$ kube-proxy load balancing $\rightarrow$ target Pods.
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            icon={<Send className="w-3.5 h-3.5 text-sky-400" />}
            onClick={emitPacket}
          >
            Send Single Ping
          </Button>

          <Button
            variant={isStreaming ? "danger" : "primary"}
            size="sm"
            icon={isStreaming ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            onClick={() => setIsStreaming(!isStreaming)}
          >
            {isStreaming ? "Stop Traffic Stream" : "Start Live Traffic Stream"}
          </Button>

          <Button variant="ghost" size="sm" icon={<RotateCcw className="w-3.5 h-3.5" />} onClick={handleResetStats}>
            Reset
          </Button>
        </div>
      </div>

      {/* Control Ribbon */}
      <div className="flex flex-wrap items-center justify-between px-4 py-2.5 bg-surface-300/60 border-b border-border-subtle text-xs gap-3 font-mono">
        <div className="flex flex-wrap items-center gap-4">
          {/* Target Service Selector */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">Target Service:</span>
            <select
              value={selectedService}
              onChange={(e) => {
                setSelectedService(e.target.value);
                setPodStats({});
              }}
              className="bg-surface-100 border border-border-subtle rounded-lg px-2 py-1 text-sky-400 font-bold focus:outline-none cursor-pointer"
            >
              {services.map((svc) => (
                <option key={svc.metadata.name} value={svc.metadata.name} className="bg-surface-100 text-slate-200">
                  {svc.metadata.name} ({svc.spec.type} - {svc.spec.clusterIP || "none"})
                </option>
              ))}
            </select>
          </div>

          {/* Balancing Algorithm */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">Algorithm:</span>
            <button
              onClick={() => setAlgorithm(algorithm === "round-robin" ? "random" : "round-robin")}
              className="px-2 py-1 rounded bg-surface-100 border border-border-subtle text-purple-300 hover:text-purple-200 uppercase font-semibold text-[11px]"
            >
              {algorithm}
            </button>
          </div>

          {/* Rate Slider */}
          <div className="flex items-center gap-2">
            <span className="text-slate-400">Rate:</span>
            <input
              type="range"
              min={1}
              max={10}
              value={trafficRate}
              onChange={(e) => setTrafficRate(parseInt(e.target.value, 10))}
              className="w-20 accent-sky-500 cursor-pointer"
            />
            <span className="text-sky-300 text-[11px]">{trafficRate} req/s</span>
          </div>
        </div>

        {/* Live Counters */}
        <div className="flex items-center gap-3 text-[11px]">
          <span className="text-slate-400">
            Total: <strong className="text-slate-100">{stats.totalRequests}</strong>
          </span>
          <span className="text-emerald-400">
            200 OK: <strong>{stats.successful}</strong>
          </span>
          <span className="text-rose-400">
            Dropped: <strong>{stats.dropped}</strong>
          </span>
        </div>
      </div>

      {/* Main Visual Animation Stage */}
      <div className="flex-1 relative bg-[#040711] overflow-hidden p-6 select-none flex flex-col justify-center">
        {/* Visual Canvas Diagram */}
        <div className="relative w-full max-w-4xl mx-auto h-[320px] rounded-2xl bg-gradient-to-r from-surface-300/40 via-surface-200/20 to-surface-300/40 border border-border-subtle/60 p-6 flex items-center justify-between shadow-inner">
          {/* Node 1: Client Request Generator */}
          <div className="flex flex-col items-center gap-2 z-10">
            <div className="w-16 h-16 rounded-2xl bg-blue-600/20 border-2 border-blue-500/50 flex flex-col items-center justify-center text-sky-400 shadow-lg shadow-blue-500/20 animate-pulse">
              <Radio className="w-6 h-6" />
              <span className="text-[10px] font-bold uppercase mt-0.5">Client</span>
            </div>
            <div className="text-center font-mono">
              <div className="text-xs font-semibold text-slate-200">HTTP Client</div>
              <div className="text-[10px] text-slate-500">198.51.100.24</div>
            </div>
          </div>

          {/* Node 2: Kubernetes Service / kube-proxy */}
          <div className="flex flex-col items-center gap-2 z-10">
            <div className="w-20 h-20 rounded-2xl bg-purple-600/20 border-2 border-purple-500/60 flex flex-col items-center justify-center text-purple-300 shadow-xl shadow-purple-500/20">
              <Boxes className="w-7 h-7 text-purple-400" />
              <span className="text-[10px] font-mono font-bold mt-1 uppercase truncate px-1">
                {currentSvc ? currentSvc.metadata.name : "Service"}
              </span>
            </div>
            <div className="text-center font-mono">
              <div className="text-xs font-semibold text-purple-300">
                {currentSvc?.spec.type || "ClusterIP"}
              </div>
              <div className="text-[10px] text-slate-400 font-bold">
                {currentSvc?.spec.clusterIP || "10.96.0.1"}:80
              </div>
              <div className="text-[9px] text-slate-500">kube-proxy iptables DNAT</div>
            </div>
          </div>

          {/* Node 3: Target Pods Cluster */}
          <div className="flex flex-col justify-center gap-2.5 z-10 min-w-[200px]">
            {targetPods.length === 0 ? (
              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-mono text-center space-y-1">
                <AlertTriangle className="w-5 h-5 text-rose-400 mx-auto" />
                <div className="font-bold">No Matching Endpoints!</div>
                <div className="text-[10px] opacity-80">
                  Service selector does not match any running Pod labels.
                </div>
              </div>
            ) : (
              targetPods.map((pod) => {
                const reqCount = podStats[pod.metadata.name] || 0;
                const totalSucc = stats.successful || 1;
                const percent = Math.round((reqCount / totalSucc) * 100) || 0;
                const isHealthy = pod.status.phase === "Running";

                return (
                  <div
                    key={pod.metadata.uid}
                    className={`p-2.5 rounded-xl border flex items-center justify-between gap-3 font-mono text-xs shadow-md transition-all ${
                      isHealthy
                        ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-300"
                        : "bg-rose-500/10 border-rose-500/40 text-rose-300 animate-pulse"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Server className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                      <div>
                        <div className="font-bold text-slate-100 text-[11px] truncate max-w-[110px]">
                          {pod.metadata.name}
                        </div>
                        <div className="text-[10px] text-slate-400">{pod.status.podIP || "Pending"}</div>
                      </div>
                    </div>

                    <div className="text-right flex flex-col items-end">
                      <span className="text-[11px] font-bold text-sky-400">{reqCount} reqs</span>
                      <div className="w-12 h-1.5 bg-surface-300 rounded-full overflow-hidden mt-0.5">
                        <div className="h-full bg-sky-400 rounded-full" style={{ width: `${percent}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* SVG Overlay for Connecting Lines and Animated Packets */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
            <defs>
              <filter id="glow-cyan" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="glow-rose" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Static Background Routing Lines */}
            {/* Line from Client to Service */}
            <line
              x1="10%"
              y1="50%"
              x2="50%"
              y2="50%"
              stroke="rgba(59, 130, 246, 0.3)"
              strokeWidth="2"
              strokeDasharray="4 4"
            />

            {/* Lines from Service to each Target Pod */}
            {targetPods.map((_, idx) => {
              const yPercent = 25 + (idx * (50 / Math.max(1, targetPods.length - 1 || 1)));
              return (
                <path
                  key={idx}
                  d={`M 50% 50% C 65% 50%, 65% ${yPercent}%, 78% ${yPercent}%`}
                  fill="none"
                  stroke="rgba(168, 85, 247, 0.3)"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                />
              );
            })}

            {/* Render In-Flight Animated Packets (Flowing Balls) */}
            {packets.map((pkt) => {
              // Calculate parametric position along the curve
              let curX = 0;
              let curY = 0;

              if (pkt.progress <= 0.5) {
                // Phase 1: Client -> Service (linear interpolation from 10% to 50%)
                const localProg = pkt.progress / 0.5;
                curX = 10 + localProg * 40;
                curY = 50;
              } else {
                // Phase 2: Service -> Pod (cubic bezier interpolation from 50% to 78%)
                const localProg = (pkt.progress - 0.5) / 0.5;
                const podIdx = targetPods.findIndex((p) => p.metadata.name === pkt.target.podName);
                const targetY = targetPods.length > 0 && podIdx !== -1
                  ? 25 + (podIdx * (50 / Math.max(1, targetPods.length - 1 || 1)))
                  : 50;

                // Bezier curve approximation
                const t = localProg;
                const p0 = { x: 50, y: 50 };
                const p1 = { x: 65, y: 50 };
                const p2 = { x: 65, y: targetY };
                const p3 = { x: 78, y: targetY };

                curX =
                  Math.pow(1 - t, 3) * p0.x +
                  3 * Math.pow(1 - t, 2) * t * p1.x +
                  3 * (1 - t) * Math.pow(t, 2) * p2.x +
                  Math.pow(t, 3) * p3.x;

                curY =
                  Math.pow(1 - t, 3) * p0.y +
                  3 * Math.pow(1 - t, 2) * t * p1.y +
                  3 * (1 - t) * Math.pow(t, 2) * p2.y +
                  Math.pow(t, 3) * p3.y;
              }

              return (
                <g key={pkt.id}>
                  {/* Outer Glow Halo */}
                  <circle
                    cx={`${curX}%`}
                    cy={`${curY}%`}
                    r="8"
                    fill={pkt.color}
                    opacity="0.3"
                    filter={pkt.target.healthy ? "url(#glow-cyan)" : "url(#glow-rose)"}
                  />
                  {/* Inner Core Ball */}
                  <circle
                    cx={`${curX}%`}
                    cy={`${curY}%`}
                    r="4.5"
                    fill={pkt.color}
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  />
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Real-time Network Telemetry Log Stream */}
      <div className="h-44 bg-surface-200/90 border-t border-border-subtle p-3 flex flex-col font-mono text-xs">
        <div className="flex items-center justify-between pb-1.5 border-b border-border-subtle/60 text-slate-400 text-[11px] mb-1">
          <div className="flex items-center gap-1.5 font-bold text-sky-400">
            <Activity className="w-3.5 h-3.5" />
            <span>REAL-TIME PACKET ROUTING TELEMETRY</span>
          </div>
          <span>Showing last {telemetryLogs.length} transmissions</span>
        </div>

        <div className="flex-1 overflow-y-auto space-y-1 pr-1">
          {telemetryLogs.length === 0 ? (
            <div className="py-6 text-center text-slate-500 text-xs">
              No traffic generated yet. Click &quot;Send Single Ping&quot; or &quot;Start Live Traffic Stream&quot; to see packets flow!
            </div>
          ) : (
            telemetryLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between p-1.5 rounded bg-surface-100/80 border border-border-subtle/50 text-[11px] hover:bg-surface-50 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <span className="text-slate-500">[{log.timestamp}]</span>
                  <Badge variant={log.status === 200 ? "success" : "danger"} size="sm">
                    HTTP {log.status}
                  </Badge>
                  <span className="text-slate-200">{log.message}</span>
                </div>
                {log.latencyMs > 0 && (
                  <span className="text-slate-400 text-[10px] font-mono">{log.latencyMs}ms</span>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
