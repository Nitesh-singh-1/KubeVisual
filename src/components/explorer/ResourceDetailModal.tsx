"use client";

import React, { useState } from "react";
import { Modal } from "../common/Modal";
import { Tabs } from "../common/Tabs";
import { Badge } from "../common/Badge";
import { Button } from "../common/Button";
import {
  FileCode,
  Activity,
  Terminal as TerminalIcon,
  AlignLeft,
  Copy,
  Check,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { exportResourceToYaml } from "@/lib/kubernetes/yaml-sync";
import { formatAge } from "@/lib/utils";
import { KubernetesEvent } from "@/lib/kubernetes/types";

export interface ResourceDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  resource: any;
  kind: string;
  events?: KubernetesEvent[];
}

export function ResourceDetailModal({
  isOpen,
  onClose,
  resource,
  kind,
  events = [],
}: ResourceDetailModalProps) {
  const [activeTab, setActiveTab] = useState("overview");
  const [copied, setCopied] = useState(false);

  if (!resource) return null;

  const yamlContent = exportResourceToYaml(resource);
  const metadata = resource.metadata || {};
  const status = resource.status || {};
  const spec = resource.spec || {};

  const handleCopyYaml = () => {
    navigator.clipboard.writeText(yamlContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const tabs = [
    { id: "overview", label: "Overview", icon: <Activity className="w-3.5 h-3.5" /> },
    { id: "yaml", label: "Live YAML", icon: <FileCode className="w-3.5 h-3.5" /> },
    { id: "events", label: "Events", icon: <AlignLeft className="w-3.5 h-3.5" /> },
  ];

  if (kind.toLowerCase() === "pods" || kind.toLowerCase() === "pod") {
    tabs.push({ id: "logs", label: "Logs", icon: <TerminalIcon className="w-3.5 h-3.5" /> });
  }

  const relatedEvents = events.filter(
    (e) => e.object.name === metadata.name && (!e.object.namespace || e.object.namespace === metadata.namespace)
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`${kind.slice(0, -1)}: ${metadata.name}`}
      description={`Namespace: ${metadata.namespace || "default"} • UID: ${metadata.uid}`}
      maxWidth="2xl"
    >
      <div className="space-y-4">
        {/* Navigation Tabs */}
        <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

        {/* Tab 1: Overview */}
        {activeTab === "overview" && (
          <div className="space-y-4 text-xs">
            {/* Summary Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-surface-200/80 border border-border-subtle">
              <div>
                <div className="text-[10px] text-slate-400 font-mono uppercase">Status</div>
                <div className="mt-1 font-semibold text-slate-200">
                  <Badge variant={status.phase === "Running" ? "success" : "warning"} size="sm">
                    {status.phase || "Active"}
                  </Badge>
                </div>
              </div>

              <div>
                <div className="text-[10px] text-slate-400 font-mono uppercase">Age</div>
                <div className="mt-1 font-semibold text-slate-200">
                  {formatAge(metadata.creationTimestamp)}
                </div>
              </div>

              {spec.nodeName && (
                <div>
                  <div className="text-[10px] text-slate-400 font-mono uppercase">Assigned Node</div>
                  <div className="mt-1 font-mono text-slate-200 font-semibold">{spec.nodeName}</div>
                </div>
              )}

              {status.podIP && (
                <div>
                  <div className="text-[10px] text-slate-400 font-mono uppercase">Pod IP</div>
                  <div className="mt-1 font-mono text-sky-400">{status.podIP}</div>
                </div>
              )}

              {spec.clusterIP && (
                <div>
                  <div className="text-[10px] text-slate-400 font-mono uppercase">Cluster IP</div>
                  <div className="mt-1 font-mono text-sky-400">{spec.clusterIP}</div>
                </div>
              )}

              {spec.replicas !== undefined && (
                <div>
                  <div className="text-[10px] text-slate-400 font-mono uppercase">Replicas</div>
                  <div className="mt-1 font-semibold text-slate-200">
                    {status.readyReplicas || 0} / {spec.replicas} ready
                  </div>
                </div>
              )}
            </div>

            {/* Labels */}
            {metadata.labels && Object.keys(metadata.labels).length > 0 && (
              <div>
                <h4 className="text-[11px] font-semibold uppercase text-slate-400 mb-2">Labels</h4>
                <div className="flex flex-wrap gap-1.5 font-mono">
                  {Object.entries(metadata.labels).map(([k, v]) => (
                    <span
                      key={k}
                      className="px-2 py-0.5 rounded bg-surface-200 border border-border-subtle text-slate-300 text-[11px]"
                    >
                      <span className="text-sky-400">{k}</span>=<span className="text-slate-200">{String(v)}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Containers for Pods */}
            {spec.containers && (
              <div>
                <h4 className="text-[11px] font-semibold uppercase text-slate-400 mb-2">Containers</h4>
                <div className="space-y-2">
                  {spec.containers.map((c: any, idx: number) => (
                    <div key={idx} className="p-3 rounded-lg bg-surface-200/50 border border-border-subtle font-mono text-xs">
                      <div className="flex items-center justify-between font-semibold text-slate-100 mb-1">
                        <span>{c.name}</span>
                        <span className="text-sky-400 font-normal">{c.image}</span>
                      </div>
                      {c.ports && (
                        <div className="text-[11px] text-slate-400">
                          Ports: {c.ports.map((p: any) => `${p.containerPort}/${p.protocol || "TCP"}`).join(", ")}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Live YAML */}
        {activeTab === "yaml" && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400 font-mono">live-resource.yaml</span>
              <Button
                variant="secondary"
                size="xs"
                icon={copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                onClick={handleCopyYaml}
              >
                {copied ? "Copied!" : "Copy YAML"}
              </Button>
            </div>
            <pre className="p-4 rounded-xl bg-surface-300/80 border border-border-subtle text-sky-300 font-mono text-xs overflow-x-auto max-h-[350px]">
              {yamlContent}
            </pre>
          </div>
        )}

        {/* Tab 3: Events */}
        {activeTab === "events" && (
          <div className="space-y-2 max-h-[350px] overflow-y-auto">
            {relatedEvents.length === 0 ? (
              <div className="py-8 text-center text-slate-500 text-xs font-mono">
                No recent events recorded for this resource.
              </div>
            ) : (
              relatedEvents.map((ev) => (
                <div key={ev.id} className="p-3 rounded-lg bg-surface-200 border border-border-subtle text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <Badge variant={ev.type === "Normal" ? "info" : "danger"} size="sm">
                      {ev.reason}
                    </Badge>
                    <span className="text-[10px] font-mono text-slate-400">{formatAge(ev.timestamp)} ago</span>
                  </div>
                  <p className="text-slate-300 text-xs">{ev.message}</p>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 4: Logs */}
        {activeTab === "logs" && (
          <div className="space-y-2">
            <pre className="p-4 rounded-xl bg-[#05080e] border border-border-subtle text-emerald-400 font-mono text-xs overflow-x-auto max-h-[350px] whitespace-pre-wrap">
              {resource.logs?.length
                ? resource.logs.join("\n")
                : `[${new Date().toISOString()}] Initializing container...\n[${new Date().toISOString()}] Application started and listening on 0.0.0.0:80\n[${new Date().toISOString()}] Health check endpoint /healthz returned 200 OK`}
            </pre>
          </div>
        )}
      </div>
    </Modal>
  );
}
