"use client";

import React, { useState, useEffect } from "react";
import {
  Boxes,
  Layers,
  Network,
  Lock,
  HardDrive,
  Server,
  Search,
  Trash2,
  Eye,
  FileCode,
  Plus,
} from "lucide-react";
import { getKubernetesProvider } from "@/lib/kubernetes/simulated-provider";
import { ClusterState } from "@/lib/kubernetes/types";
import { Badge } from "../common/Badge";
import { Button } from "../common/Button";
import { formatAge } from "@/lib/utils";
import { ResourceDetailModal } from "./ResourceDetailModal";

export function ResourceExplorer() {
  const [clusterState, setClusterState] = useState<ClusterState | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>("pods");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedResource, setSelectedResource] = useState<any>(null);

  useEffect(() => {
    const provider = getKubernetesProvider();
    const unsubscribe = provider.subscribe((state) => {
      setClusterState(state);
    });
    return () => unsubscribe();
  }, []);

  if (!clusterState) return null;

  const activeNs = clusterState.currentNamespace;

  const categories = [
    {
      group: "Workloads",
      items: [
        { id: "pods", label: "Pods", count: clusterState.pods.filter((p) => (p.metadata.namespace || "default") === activeNs).length },
        { id: "deployments", label: "Deployments", count: clusterState.deployments.filter((d) => (d.metadata.namespace || "default") === activeNs).length },
        { id: "replicasets", label: "ReplicaSets", count: clusterState.replicasets.filter((r) => (r.metadata.namespace || "default") === activeNs).length },
        { id: "jobs", label: "Jobs", count: clusterState.jobs.filter((j) => (j.metadata.namespace || "default") === activeNs).length },
      ],
    },
    {
      group: "Networking",
      items: [
        { id: "services", label: "Services", count: clusterState.services.filter((s) => (s.metadata.namespace || "default") === activeNs).length },
        { id: "ingress", label: "Ingress", count: clusterState.ingress.filter((i) => (i.metadata.namespace || "default") === activeNs).length },
      ],
    },
    {
      group: "Configuration & Storage",
      items: [
        { id: "configmaps", label: "ConfigMaps", count: clusterState.configMaps.filter((c) => (c.metadata.namespace || "default") === activeNs).length },
        { id: "secrets", label: "Secrets", count: clusterState.secrets.filter((s) => (s.metadata.namespace || "default") === activeNs).length },
      ],
    },
    {
      group: "Cluster",
      items: [
        { id: "nodes", label: "Nodes", count: clusterState.nodes.length },
        { id: "namespaces", label: "Namespaces", count: clusterState.namespaces.length },
      ],
    },
  ];

  const getActiveList = () => {
    let list: any[] = [];
    if (activeCategory === "pods") list = clusterState.pods.filter((p) => (p.metadata.namespace || "default") === activeNs);
    else if (activeCategory === "deployments") list = clusterState.deployments.filter((d) => (d.metadata.namespace || "default") === activeNs);
    else if (activeCategory === "replicasets") list = clusterState.replicasets.filter((r) => (r.metadata.namespace || "default") === activeNs);
    else if (activeCategory === "services") list = clusterState.services.filter((s) => (s.metadata.namespace || "default") === activeNs);
    else if (activeCategory === "configmaps") list = clusterState.configMaps.filter((c) => (c.metadata.namespace || "default") === activeNs);
    else if (activeCategory === "secrets") list = clusterState.secrets.filter((s) => (s.metadata.namespace || "default") === activeNs);
    else if (activeCategory === "nodes") list = clusterState.nodes;
    else if (activeCategory === "namespaces") list = clusterState.namespaces;
    else if (activeCategory === "jobs") list = clusterState.jobs.filter((j) => (j.metadata.namespace || "default") === activeNs);
    else if (activeCategory === "ingress") list = clusterState.ingress.filter((i) => (i.metadata.namespace || "default") === activeNs);

    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase();
    return list.filter((item) => item.metadata?.name?.toLowerCase().includes(q));
  };

  const handleDelete = async (e: React.MouseEvent, item: any) => {
    e.stopPropagation();
    const provider = getKubernetesProvider();
    await provider.executeCommand(`kubectl delete ${activeCategory} ${item.metadata.name}`);
  };

  const list = getActiveList();

  return (
    <div className="flex flex-col md:flex-row h-full bg-[#080c14] border border-border-subtle rounded-xl overflow-hidden shadow-2xl">
      {/* Left Sidebar Category Tree */}
      <div className="w-full md:w-56 border-b md:border-b-0 md:border-r border-border-subtle bg-surface-200/50 p-3 space-y-4 flex-shrink-0">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-2">
          Resource Explorer
        </div>

        <div className="space-y-3">
          {categories.map((cat) => (
            <div key={cat.group} className="space-y-1">
              <div className="text-[10px] font-mono text-slate-500 uppercase px-2">{cat.group}</div>
              <div className="space-y-0.5">
                {cat.items.map((item) => {
                  const isActive = activeCategory === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setActiveCategory(item.id)}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                        isActive
                          ? "bg-blue-600/20 text-sky-300 border border-blue-500/30 font-semibold"
                          : "text-slate-400 hover:text-slate-200 hover:bg-surface-50"
                      }`}
                    >
                      <span>{item.label}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-surface-300 text-slate-400">
                        {item.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Table Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-surface-300/30">
        {/* Table Toolbar */}
        <div className="flex items-center justify-between p-3 border-b border-border-subtle bg-surface-200/30 gap-3">
          <div className="flex items-center gap-2 flex-1 max-w-sm">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder={`Filter ${activeCategory}...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-surface-100 border border-border-subtle rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500 font-mono"
              />
            </div>
          </div>
          <div className="text-xs text-slate-400 font-mono">
            Namespace: <span className="text-sky-400 font-semibold">{activeNs}</span>
          </div>
        </div>

        {/* Resource Table */}
        <div className="flex-1 overflow-y-auto">
          {list.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-slate-500 text-xs space-y-2">
              <Boxes className="w-8 h-8 stroke-1 text-slate-600" />
              <span>No {activeCategory} found in &apos;{activeNs}&apos; namespace.</span>
              <span className="text-[11px] text-slate-600">Create one via Terminal or YAML editor!</span>
            </div>
          ) : (
            <table className="w-full text-left text-xs border-collapse font-mono">
              <thead>
                <tr className="border-b border-border-subtle bg-surface-200/50 text-slate-400 text-[11px] select-none">
                  <th className="py-2.5 px-4 font-semibold">Name</th>
                  <th className="py-2.5 px-4 font-semibold">Status</th>
                  <th className="py-2.5 px-4 font-semibold">Age</th>
                  <th className="py-2.5 px-4 font-semibold">Details</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle/40">
                {list.map((item) => {
                  const meta = item.metadata || {};
                  const status = item.status || {};
                  const spec = item.spec || {};

                  return (
                    <tr
                      key={meta.uid || meta.name}
                      onClick={() => setSelectedResource(item)}
                      className="hover:bg-surface-100/80 cursor-pointer transition-colors group"
                    >
                      <td className="py-3 px-4 text-slate-100 font-semibold flex items-center gap-2">
                        <span>{meta.name}</span>
                      </td>

                      <td className="py-3 px-4">
                        <Badge
                          variant={
                            status.phase === "Running" || status.role === "control-plane"
                              ? "success"
                              : status.phase === "Pending"
                              ? "warning"
                              : "default"
                          }
                          size="sm"
                        >
                          {status.phase || (item.kind === "Node" ? "Ready" : "Active")}
                        </Badge>
                      </td>

                      <td className="py-3 px-4 text-slate-400">{formatAge(meta.creationTimestamp)}</td>

                      <td className="py-3 px-4 text-slate-300 text-[11px]">
                        {status.podIP && `IP: ${status.podIP}`}
                        {spec.replicas !== undefined && `${status.readyReplicas || 0}/${spec.replicas} ready`}
                        {spec.clusterIP && `IP: ${spec.clusterIP}`}
                        {status.role && `Role: ${status.role}`}
                        {item.data && `${Object.keys(item.data).length} keys`}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedResource(item);
                            }}
                            title="Inspect YAML"
                            className="p-1 rounded text-slate-400 hover:text-sky-400 hover:bg-surface-50 transition-colors"
                          >
                            <FileCode className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={(e) => handleDelete(e, item)}
                            title="Delete Resource"
                            className="p-1 rounded text-slate-400 hover:text-rose-400 hover:bg-surface-50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Resource Detail Inspector Modal */}
      <ResourceDetailModal
        isOpen={selectedResource !== null}
        onClose={() => setSelectedResource(null)}
        resource={selectedResource}
        kind={activeCategory}
        events={clusterState.events}
      />
    </div>
  );
}
