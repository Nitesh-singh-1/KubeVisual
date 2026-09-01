"use client";

import React, { useState, useEffect } from "react";
import {
  Boxes,
  Cpu,
  Server,
  Activity,
  Play,
  Pause,
  RotateCcw,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Info,
  Database,
  Shuffle,
  ShieldCheck,
  Radio,
  Sliders,
  Terminal,
  Zap,
} from "lucide-react";
import { Button } from "../common/Button";
import { Badge } from "../common/Badge";
import { useProgressStore } from "@/lib/storage/progress-store";
import { soundEffects } from "@/lib/audio/sound-effects";

interface FlowStep {
  step: number;
  source: string;
  target: string;
  action: string;
  actor: string;
  description: string;
  packetLabel: string;
  details: string[];
}

interface ScenarioFlow {
  id: string;
  title: string;
  subtitle: string;
  commandExample: string;
  steps: FlowStep[];
}

const FLOWS: ScenarioFlow[] = [
  {
    id: "pod-creation",
    title: "1. Pod Creation Flow",
    subtitle: "What happens from typing 'kubectl run' until the container starts running.",
    commandExample: "kubectl run nginx --image=nginx:latest",
    steps: [
      {
        step: 1,
        source: "client",
        target: "apiserver",
        action: "HTTP POST /api/v1/namespaces/default/pods",
        actor: "Client (kubectl)",
        packetLabel: "JSON Pod Spec",
        description: "kubectl parses the CLI flags, generates a Pod manifest JSON, and sends an authenticated REST POST request to the API Server.",
        details: [
          "Authentication: Verifies client TLS certificates or bearer tokens.",
          "Authorization: RBAC check verifies user has permission to 'create pods'.",
          "Admission Control: Validates schema, injects defaults (e.g. restartPolicy: Always).",
        ],
      },
      {
        step: 2,
        source: "apiserver",
        target: "etcd",
        action: "etcdctl put /registry/pods/default/nginx",
        actor: "kube-apiserver",
        packetLabel: "Store Desired State",
        description: "kube-apiserver is the ONLY component allowed to write to etcd. It persists the newly validated Pod spec in etcd.",
        details: [
          "Pod status is initially written as 'Pending'.",
          "The 'spec.nodeName' field is empty because no node has been assigned yet.",
          "etcd returns a raft consensus write confirmation.",
        ],
      },
      {
        step: 3,
        source: "etcd",
        target: "scheduler",
        action: "Watch Notification: Unscheduled Pod Detected",
        actor: "kube-scheduler",
        packetLabel: "Unassigned Pod Event",
        description: "kube-scheduler is watching kube-apiserver for Pods with 'nodeName: empty'. It detects the new Pod and begins the scheduling pipeline.",
        details: [
          "Filtering (Predicates): Filters out nodes with insufficient CPU/RAM or unsatisfied taints/tolerations.",
          "Scoring (Priorities): Scores remaining candidate nodes to find the best fit (e.g. LeastRequestedPriority).",
          "Outcome: Selects 'node-worker-1'.",
        ],
      },
      {
        step: 4,
        source: "scheduler",
        target: "apiserver",
        action: "Binding Request: Bind Pod to 'node-worker-1'",
        actor: "kube-scheduler",
        packetLabel: "Node Binding",
        description: "The scheduler informs the API Server of its placement decision by creating a Binding object.",
        details: [
          "API Server updates the Pod's 'spec.nodeName' = 'node-worker-1' in etcd.",
          "Pod state remains 'Pending' while scheduling completes.",
        ],
      },
      {
        step: 5,
        source: "apiserver",
        target: "kubelet-1",
        action: "Kubelet Watch Stream: Pod Assigned to Me",
        actor: "kubelet (node-worker-1)",
        packetLabel: "Pod Workload Assignment",
        description: "The Kubelet agent running on node-worker-1 watches the API server. It sees a Pod assigned to its node name and takes ownership.",
        details: [
          "Kubelet calls Container Runtime Interface (CRI / containerd) to pull the image.",
          "Kubelet calls Container Network Interface (CNI / Calico) to allocate an IP address (10.244.1.42).",
          "Kubelet mounts ConfigMaps, Secrets, and Volumes.",
        ],
      },
      {
        step: 6,
        source: "kubelet-1",
        target: "apiserver",
        action: "Status Update: Pod Phase = 'Running'",
        actor: "kubelet (node-worker-1)",
        packetLabel: "Status: Running",
        description: "Once the container is healthy and passing readiness probes, Kubelet reports the updated status back to the API Server.",
        details: [
          "API Server updates etcd with 'status.phase: Running'.",
          "kube-proxy notices the new Pod IP and updates iptables / IPVS rules.",
          "The Pod is now ready to receive cluster traffic!",
        ],
      },
    ],
  },
  {
    id: "deployment-rollout",
    title: "2. Deployment Rolling Update Flow",
    subtitle: "How Kubernetes performs zero-downtime updates with ReplicaSets.",
    commandExample: "kubectl set image deployment/web-app nginx=nginx:1.25",
    steps: [
      {
        step: 1,
        source: "client",
        target: "apiserver",
        action: "PATCH /apis/apps/v1/namespaces/default/deployments/web-app",
        actor: "Client (kubectl)",
        packetLabel: "Patch Manifest",
        description: "kubectl sends a patch request updating the Pod template image tag.",
        details: [
          "API Server updates the Deployment spec in etcd.",
          "Deployment generation increments to generation 2.",
        ],
      },
      {
        step: 2,
        source: "apiserver",
        target: "controller-manager",
        action: "Deployment Controller Watch Event",
        actor: "kube-controller-manager",
        packetLabel: "Reconcile Deployment",
        description: "The Deployment Controller notices the template pod spec hash changed. It generates a NEW ReplicaSet (v2).",
        details: [
          "Creates ReplicaSet 'web-app-v2' with replicas: 0.",
          "Existing ReplicaSet 'web-app-v1' has 3 replicas active.",
        ],
      },
      {
        step: 3,
        source: "controller-manager",
        target: "apiserver",
        action: "Scale Up v2 (1 replica) & Scale Down v1 (to 2 replicas)",
        actor: "Deployment Controller",
        packetLabel: "Rolling Step",
        description: "The controller calculates maxSurge and maxUnavailable rules. It scales the new ReplicaSet up by 1 and old ReplicaSet down by 1.",
        details: [
          "New v2 Pod starts up on worker node.",
          "Readiness probe runs for 10 seconds to ensure v2 is serving traffic.",
        ],
      },
      {
        step: 4,
        source: "controller-manager",
        target: "apiserver",
        action: "Repeat until v2 = 3 replicas, v1 = 0 replicas",
        actor: "Deployment Controller",
        packetLabel: "Complete Cutover",
        description: "Once v2 Pods are verified healthy, old v1 Pods receive SIGTERM (30s grace period) and shut down cleanly.",
        details: [
          "Zero dropped requests throughout the rollout.",
          "Old ReplicaSet is retained with 0 replicas for instant 'kubectl rollout undo'.",
        ],
      },
    ],
  },
  {
    id: "service-routing",
    title: "3. Service & kube-proxy Packet Routing",
    subtitle: "How cluster DNS and iptables map a virtual ClusterIP to actual Pods.",
    commandExample: "curl http://web-service.default.svc.cluster.local:80",
    steps: [
      {
        step: 1,
        source: "client",
        target: "apiserver",
        action: "CoreDNS Resolution",
        actor: "Client Pod",
        packetLabel: "DNS Query",
        description: "The client queries CoreDNS to resolve 'web-service.default.svc.cluster.local' to the virtual ClusterIP 10.96.45.110.",
        details: [
          "ClusterIP is a purely virtual IP address — no network interface has this IP!",
        ],
      },
      {
        step: 2,
        source: "apiserver",
        target: "kube-proxy-1",
        action: "EndpointSlice Watch Stream",
        actor: "kube-proxy",
        packetLabel: "Endpoints Update",
        description: "kube-proxy watches Endpoints/EndpointSlices for the Service. It programs Linux kernel iptables/IPVS NAT rules on every worker node.",
        details: [
          "DNAT rule: If destination is 10.96.45.110:80, randomize destination across matching Pod IPs [10.244.1.12, 10.244.2.15].",
        ],
      },
      {
        step: 3,
        source: "kube-proxy-1",
        target: "kubelet-1",
        action: "Kernel Packet Rewrite (DNAT)",
        actor: "Linux Kernel (iptables/IPVS)",
        packetLabel: "Routed TCP Packet",
        description: "When the client emits a TCP packet, the node kernel intercepts it via iptables and rewrites the destination directly to a healthy target Pod IP.",
        details: [
          "Load balancing happens directly in the Linux kernel at near-zero latency overhead.",
        ],
      },
    ],
  },
];

interface ComponentDetail {
  name: string;
  role: string;
  type: "control-plane" | "worker" | "client";
  icon: string;
  summary: string;
  responsibilities: string[];
  keyFlags: string[];
  interviewTip: string;
}

const COMPONENT_DETAILS: Record<string, ComponentDetail> = {
  apiserver: {
    name: "kube-apiserver",
    role: "The Cluster's Front Door & REST Gateway",
    type: "control-plane",
    icon: "⚡",
    summary: "The central hub of Kubernetes. All internal and external communications must go through the API Server.",
    responsibilities: [
      "Authenticates users, tokens, and service accounts",
      "Authorizes requests using RBAC (Roles & RoleBindings)",
      "Validates and mutates resources via Admission Controllers",
      "Only component that directly communicates with etcd",
    ],
    keyFlags: ["--etcd-servers", "--authorization-mode=RBAC,Node", "--enable-admission-plugins"],
    interviewTip: "Remember: kube-apiserver is stateless and scales horizontally behind a load balancer. It does not execute containers or schedule pods directly.",
  },
  etcd: {
    name: "etcd",
    role: "Distributed Consistent Key-Value Store",
    type: "control-plane",
    icon: "🗄️",
    summary: "The single source of truth for the entire Kubernetes cluster. Stores all declarative state, specs, and status.",
    responsibilities: [
      "Maintains strongly consistent cluster state using Raft consensus",
      "Stores specs for Pods, Deployments, Secrets, ConfigMaps, and Nodes",
      "Provides watch API streams for reactive controllers",
    ],
    keyFlags: ["--data-dir", "--listen-client-urls", "--initial-cluster"],
    interviewTip: "Always back up etcd before cluster upgrades! If etcd is lost and you have no backup, the entire cluster configuration is permanently gone.",
  },
  scheduler: {
    name: "kube-scheduler",
    role: "Intelligent Pod Placement Engine",
    type: "control-plane",
    icon: "🎯",
    summary: "Watches for unscheduled Pods and selects the optimal worker node based on resource constraints, affinity, and taints.",
    responsibilities: [
      "Filters out nodes that don't meet CPU/Memory requirements (Predicates)",
      "Scores surviving candidate nodes to optimize spread and balance (Priorities)",
      "Issues a Binding request back to kube-apiserver",
    ],
    keyFlags: ["--config", "--leader-elect=true"],
    interviewTip: "The scheduler does NOT start containers! It only decides WHICH node should run the Pod and writes 'spec.nodeName'.",
  },
  "controller-manager": {
    name: "kube-controller-manager",
    role: "Automated Reconciliation & Self-Healing",
    type: "control-plane",
    icon: "🔄",
    summary: "Runs continuous control loops (reconcilers) that compare current cluster state against desired state and make adjustments.",
    responsibilities: [
      "Node Controller: Detects node failures and evicts Pods after timeout (5m default)",
      "Deployment Controller: Manages ReplicaSets and rolling updates",
      "EndpointSlice Controller: Maps Services to active Pod IPs",
      "Job Controller: Runs batch jobs to completion",
    ],
    keyFlags: ["--cluster-cidr", "--node-monitor-grace-period", "--controllers=*"],
    interviewTip: "The 'reconciliation loop' (Desired State vs Current State) is the fundamental design pattern of Kubernetes.",
  },
  "kubelet-1": {
    name: "kubelet",
    role: "Worker Node Captain & Pod Supervisor",
    type: "worker",
    icon: "📦",
    summary: "The primary agent running on each worker node. Ensures that containers described in PodSpecs are running and healthy.",
    responsibilities: [
      "Communicates with Container Runtime (containerd) via CRI",
      "Executes container Liveness, Readiness, and Startup probes",
      "Reports node and pod status metrics back to kube-apiserver",
      "Mounts secret and configmap volumes into containers",
    ],
    keyFlags: ["--container-runtime-endpoint", "--cgroup-driver=systemd", "--max-pods=110"],
    interviewTip: "Kubelet runs directly as a systemd daemon on the Linux host OS, not inside a container or Pod.",
  },
  "kube-proxy-1": {
    name: "kube-proxy",
    role: "In-Kernel Network Load Balancer",
    type: "worker",
    icon: "🌐",
    summary: "Maintains network rules on nodes. Handles TCP/UDP stream forwarding and round-robin load balancing for Services.",
    responsibilities: [
      "Programs iptables or IPVS kernel tables",
      "Translates virtual ClusterIP traffic to actual Pod IPs",
      "Handles NodePort and LoadBalancer ingress traffic mapping",
    ],
    keyFlags: ["--proxy-mode=iptables|ipvs", "--cluster-cidr"],
    interviewTip: "In modern high-performance clusters, kube-proxy in IPVS mode or eBPF (Cilium) replaces thousands of linear iptables rules with O(1) hash tables.",
  },
};

export function ArchitectureVisualizer() {
  const [selectedFlowId, setSelectedFlowId] = useState<string>("pod-creation");
  const [currentStepIdx, setCurrentStepIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(3000); // 3 seconds per step
  const [selectedComponent, setSelectedComponent] = useState<ComponentDetail | null>(null);

  const { unlockBadge, addXp } = useProgressStore();

  const currentFlow = FLOWS.find((f) => f.id === selectedFlowId) || FLOWS[0];
  const currentStep = currentFlow.steps[currentStepIdx] || currentFlow.steps[0];

  // Auto-play timer
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isPlaying) {
      timer = setTimeout(() => {
        if (currentStepIdx < currentFlow.steps.length - 1) {
          setCurrentStepIdx((prev) => prev + 1);
          soundEffects.playClick();
        } else {
          setIsPlaying(false);
          soundEffects.playSuccess();
          unlockBadge("internals_explorer");
          addXp(50);
        }
      }, playbackSpeed);
    }
    return () => clearTimeout(timer);
  }, [isPlaying, currentStepIdx, currentFlow, playbackSpeed, unlockBadge, addXp]);

  const handleSelectFlow = (flowId: string) => {
    soundEffects.playClick();
    setSelectedFlowId(flowId);
    setCurrentStepIdx(0);
    setIsPlaying(false);
  };

  const handleNextStep = () => {
    if (currentStepIdx < currentFlow.steps.length - 1) {
      soundEffects.playClick();
      setCurrentStepIdx((prev) => prev + 1);
    } else {
      unlockBadge("internals_explorer");
    }
  };

  const handlePrevStep = () => {
    if (currentStepIdx > 0) {
      soundEffects.playClick();
      setCurrentStepIdx((prev) => prev - 1);
    }
  };

  const handleReset = () => {
    soundEffects.playClick();
    setCurrentStepIdx(0);
    setIsPlaying(false);
  };

  const isComponentActive = (id: string) => {
    return currentStep.source === id || currentStep.target === id;
  };

  return (
    <div className="flex flex-col h-full bg-[#080c14] border border-border-subtle rounded-xl overflow-hidden font-sans select-none">
      {/* Top Banner */}
      <div className="p-4 border-b border-border-subtle bg-surface-200/50 flex flex-wrap items-center justify-between gap-3 flex-shrink-0">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-indigo-600/20 border border-indigo-500/30 text-indigo-400">
              <Boxes className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              Kubernetes Architecture & Request Flow
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                Under The Hood
              </span>
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Step-by-step visual animation of Control Plane, etcd, Scheduler, Kubelet, and Kernel packet routing.
          </p>
        </div>

        {/* Flow Switcher Tabs */}
        <div className="flex items-center gap-1.5 bg-surface-100 p-1 rounded-xl border border-border-subtle">
          {FLOWS.map((f) => (
            <button
              key={f.id}
              onClick={() => handleSelectFlow(f.id)}
              className={`px-3 py-1 text-xs font-medium rounded-lg transition-all ${
                selectedFlowId === f.id
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/20"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {f.title}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split: Interactive Canvas & Step Details */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0">
        {/* Left / Center: Interactive Diagram Canvas */}
        <div className="flex-1 flex flex-col p-4 overflow-y-auto space-y-4">
          {/* CLI Example Bar */}
          <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-surface-100 border border-border-subtle">
            <div className="flex items-center gap-2 font-mono text-xs text-slate-300">
              <Terminal className="w-3.5 h-3.5 text-sky-400" />
              <span className="text-slate-500">$</span>
              <span className="text-sky-300 font-semibold">{currentFlow.commandExample}</span>
            </div>
            <div className="text-[11px] font-mono text-slate-400">
              Step {currentStep.step} of {currentFlow.steps.length}
            </div>
          </div>

          {/* Interactive Topology Blueprint */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 flex-1 min-h-[360px]">
            {/* Client (kubectl) */}
            <div className="md:col-span-3 flex flex-col gap-3">
              <div
                onClick={() =>
                  setSelectedComponent({
                    name: "kubectl / Client",
                    role: "Command-Line Interface & REST Client",
                    type: "client",
                    icon: "💻",
                    summary: "The CLI tool used by DevOps engineers and CI/CD pipelines to manage Kubernetes objects.",
                    responsibilities: [
                      "Transforms commands into HTTP REST payloads",
                      "Locates kubeconfig context (~/.kube/config)",
                      "Formats terminal tables and JSON/YAML outputs",
                    ],
                    keyFlags: ["--kubeconfig", "--namespace", "-o yaml"],
                    interviewTip: "kubectl has no local cluster state. Everything you see is fetched in real-time from the API Server.",
                  })
                }
                className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                  isComponentActive("client")
                    ? "bg-blue-600/20 border-blue-400 shadow-lg shadow-blue-500/20 ring-2 ring-blue-500/40"
                    : "bg-surface-200/80 border-border-subtle hover:border-slate-600"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                    💻 Developer / Client
                  </span>
                  <Badge variant={isComponentActive("client") ? "primary" : "neutral"} size="sm">
                    {isComponentActive("client") ? "Active Actor" : "Idle"}
                  </Badge>
                </div>
                <p className="text-[11px] text-slate-400">
                  kubectl CLI / CI/CD pipeline making REST calls to the cluster.
                </p>
              </div>

              {/* Live Token Packet In-Flight Card */}
              <div className="flex-1 p-3.5 rounded-xl bg-surface-200/50 border border-dashed border-indigo-500/30 flex flex-col justify-center items-center text-center space-y-2">
                <div className="w-8 h-8 rounded-full bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center animate-pulse">
                  <Zap className="w-4 h-4 text-indigo-400" />
                </div>
                <div className="text-[11px] font-mono text-indigo-300 font-medium">
                  {currentStep.packetLabel}
                </div>
                <div className="text-[10px] text-slate-500">
                  {currentStep.source} ➔ {currentStep.target}
                </div>
              </div>
            </div>

            {/* Control Plane (Master Node) */}
            <div className="md:col-span-5 p-3.5 rounded-xl bg-surface-300/80 border border-border-subtle flex flex-col gap-2.5">
              <div className="flex items-center justify-between pb-2 border-b border-border-subtle">
                <span className="text-xs font-bold text-sky-400 flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5" />
                  CONTROL PLANE (Master)
                </span>
                <span className="text-[10px] font-mono text-slate-400">node-control-plane</span>
              </div>

              {/* Control Plane Inner Components */}
              <div className="grid grid-cols-2 gap-2 flex-1">
                {/* kube-apiserver */}
                <div
                  onClick={() => setSelectedComponent(COMPONENT_DETAILS.apiserver)}
                  className={`p-2.5 rounded-lg border cursor-pointer transition-all ${
                    isComponentActive("apiserver")
                      ? "bg-blue-600/30 border-blue-400 shadow-md ring-2 ring-blue-400/50"
                      : "bg-surface-200 border-border-subtle hover:border-slate-600"
                  }`}
                >
                  <div className="text-xs font-semibold text-white flex items-center gap-1">
                    ⚡ kube-apiserver
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">REST API Gateway & Auth</div>
                </div>

                {/* etcd */}
                <div
                  onClick={() => setSelectedComponent(COMPONENT_DETAILS.etcd)}
                  className={`p-2.5 rounded-lg border cursor-pointer transition-all ${
                    isComponentActive("etcd")
                      ? "bg-purple-600/30 border-purple-400 shadow-md ring-2 ring-purple-400/50"
                      : "bg-surface-200 border-border-subtle hover:border-slate-600"
                  }`}
                >
                  <div className="text-xs font-semibold text-purple-300 flex items-center gap-1">
                    🗄️ etcd
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">Consistent State Store</div>
                </div>

                {/* kube-scheduler */}
                <div
                  onClick={() => setSelectedComponent(COMPONENT_DETAILS.scheduler)}
                  className={`p-2.5 rounded-lg border cursor-pointer transition-all ${
                    isComponentActive("scheduler")
                      ? "bg-amber-600/30 border-amber-400 shadow-md ring-2 ring-amber-400/50"
                      : "bg-surface-200 border-border-subtle hover:border-slate-600"
                  }`}
                >
                  <div className="text-xs font-semibold text-amber-300 flex items-center gap-1">
                    🎯 kube-scheduler
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">Filter & Score Nodes</div>
                </div>

                {/* controller-manager */}
                <div
                  onClick={() => setSelectedComponent(COMPONENT_DETAILS["controller-manager"])}
                  className={`p-2.5 rounded-lg border cursor-pointer transition-all ${
                    isComponentActive("controller-manager")
                      ? "bg-emerald-600/30 border-emerald-400 shadow-md ring-2 ring-emerald-400/50"
                      : "bg-surface-200 border-border-subtle hover:border-slate-600"
                  }`}
                >
                  <div className="text-xs font-semibold text-emerald-300 flex items-center gap-1">
                    🔄 controller-mgr
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">Self-Healing Loops</div>
                </div>
              </div>
            </div>

            {/* Worker Nodes */}
            <div className="md:col-span-4 flex flex-col gap-2.5">
              {/* Worker Node 1 */}
              <div className="p-3 rounded-xl bg-surface-300/80 border border-border-subtle flex flex-col gap-2">
                <div className="flex items-center justify-between pb-1.5 border-b border-border-subtle">
                  <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                    <Server className="w-3.5 h-3.5" />
                    WORKER NODE 1
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">192.168.1.11</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div
                    onClick={() => setSelectedComponent(COMPONENT_DETAILS["kubelet-1"])}
                    className={`p-2 rounded-lg border cursor-pointer transition-all ${
                      isComponentActive("kubelet-1")
                        ? "bg-emerald-600/30 border-emerald-400 shadow-md ring-2 ring-emerald-400/50"
                        : "bg-surface-200 border-border-subtle hover:border-slate-600"
                    }`}
                  >
                    <div className="text-[11px] font-semibold text-slate-100">📦 kubelet</div>
                    <div className="text-[9px] text-slate-400">CRI Supervisor</div>
                  </div>

                  <div
                    onClick={() => setSelectedComponent(COMPONENT_DETAILS["kube-proxy-1"])}
                    className={`p-2 rounded-lg border cursor-pointer transition-all ${
                      isComponentActive("kube-proxy-1")
                        ? "bg-sky-600/30 border-sky-400 shadow-md ring-2 ring-sky-400/50"
                        : "bg-surface-200 border-border-subtle hover:border-slate-600"
                    }`}
                  >
                    <div className="text-[11px] font-semibold text-slate-100">🌐 kube-proxy</div>
                    <div className="text-[9px] text-slate-400">iptables NAT</div>
                  </div>
                </div>

                {/* Pod container box inside node */}
                <div className="p-2 rounded-lg bg-surface-200 border border-border-subtle flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-[11px] font-mono text-slate-300">Pod: nginx-pod-7f9</span>
                  </div>
                  <span className="text-[10px] font-mono text-sky-400">IP: 10.244.1.42</span>
                </div>
              </div>
            </div>
          </div>

          {/* Playback Controls Footer */}
          <div className="flex flex-wrap items-center justify-between p-3 rounded-xl bg-surface-100 border border-border-subtle gap-3">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                icon={<ChevronLeft className="w-3.5 h-3.5" />}
                onClick={handlePrevStep}
                disabled={currentStepIdx === 0}
              >
                Previous Step
              </Button>

              <Button
                variant={isPlaying ? "secondary" : "primary"}
                size="sm"
                icon={isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                onClick={() => {
                  soundEffects.playClick();
                  setIsPlaying(!isPlaying);
                }}
              >
                {isPlaying ? "Pause Flow" : "Play Animation"}
              </Button>

              <Button
                variant="outline"
                size="sm"
                icon={<ChevronRight className="w-3.5 h-3.5" />}
                onClick={handleNextStep}
                disabled={currentStepIdx === currentFlow.steps.length - 1}
              >
                Next Step
              </Button>

              <Button
                variant="ghost"
                size="sm"
                icon={<RotateCcw className="w-3.5 h-3.5 text-slate-400" />}
                onClick={handleReset}
                title="Reset Flow"
              />
            </div>

            {/* Speed Control */}
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>Speed:</span>
              <button
                onClick={() => setPlaybackSpeed(4000)}
                className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                  playbackSpeed === 4000 ? "bg-blue-600 text-white" : "bg-surface-200 text-slate-400"
                }`}
              >
                0.5x
              </button>
              <button
                onClick={() => setPlaybackSpeed(2500)}
                className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                  playbackSpeed === 2500 ? "bg-blue-600 text-white" : "bg-surface-200 text-slate-400"
                }`}
              >
                1x
              </button>
              <button
                onClick={() => setPlaybackSpeed(1200)}
                className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                  playbackSpeed === 1200 ? "bg-blue-600 text-white" : "bg-surface-200 text-slate-400"
                }`}
              >
                2x
              </button>
            </div>
          </div>
        </div>

        {/* Right Pane: Active Step Deep Dive & Component Inspector */}
        <div className="w-full lg:w-96 border-t lg:border-t-0 lg:border-l border-border-subtle bg-surface-200/40 p-4 flex flex-col gap-4 overflow-y-auto">
          {/* Active Step Card */}
          <div className="p-4 rounded-xl bg-surface-100 border border-indigo-500/30 space-y-3 shadow-md">
            <div className="flex items-center justify-between">
              <Badge variant="purple" size="sm">
                STEP {currentStep.step} OF {currentFlow.steps.length}
              </Badge>
              <span className="text-[11px] font-mono text-indigo-300 font-semibold">{currentStep.actor}</span>
            </div>

            <h4 className="text-sm font-semibold text-white leading-snug">{currentStep.action}</h4>

            <p className="text-xs text-slate-300 leading-relaxed">{currentStep.description}</p>

            <div className="pt-2 border-t border-border-subtle space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Under the hood:
              </div>
              <ul className="space-y-1 text-xs text-slate-300">
                {currentStep.details.map((d, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-sky-400 mt-0.5">•</span>
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Component Deep Dive Card (When clicked) */}
          {selectedComponent ? (
            <div className="p-4 rounded-xl bg-surface-100 border border-sky-500/30 space-y-3 animate-fade-in">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-sm font-bold text-white">
                  <span>{selectedComponent.icon}</span>
                  <span>{selectedComponent.name}</span>
                </div>
                <button
                  onClick={() => setSelectedComponent(null)}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  ✕
                </button>
              </div>

              <p className="text-xs text-sky-300 font-medium">{selectedComponent.role}</p>
              <p className="text-xs text-slate-300 leading-relaxed">{selectedComponent.summary}</p>

              <div className="space-y-1 pt-2 border-t border-border-subtle">
                <span className="text-[10px] font-mono text-slate-400 uppercase">Core Responsibilities:</span>
                <ul className="text-xs text-slate-300 space-y-1">
                  {selectedComponent.responsibilities.map((r, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="text-emerald-400">✓</span>
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-200 text-xs">
                💡 <strong>Interview Tip:</strong> {selectedComponent.interviewTip}
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-surface-100/50 border border-dashed border-border-subtle text-center text-xs text-slate-400 space-y-1">
              <Info className="w-4 h-4 mx-auto text-slate-500 mb-1" />
              <div>Click any component (API Server, etcd, Kubelet) to inspect its internal mechanics & interview tips.</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
