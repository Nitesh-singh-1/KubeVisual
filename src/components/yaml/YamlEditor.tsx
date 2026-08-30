"use client";

import React, { useState } from "react";
import {
  FileCode,
  Play,
  Copy,
  Check,
  RotateCcw,
  Sparkles,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { Button } from "../common/Button";
import { getKubernetesProvider } from "@/lib/kubernetes/simulated-provider";
import { YamlApplyResult } from "@/lib/kubernetes/types";

const YAML_TEMPLATES: Record<string, { title: string; yaml: string }> = {
  pod: {
    title: "Nginx Pod",
    yaml: `apiVersion: v1
kind: Pod
metadata:
  name: nginx-pod
  labels:
    app: web
spec:
  containers:
    - name: nginx
      image: nginx:1.25.0
      ports:
        - containerPort: 80`,
  },
  deployment: {
    title: "Web Deployment (3 Replicas)",
    yaml: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: web-deployment
  labels:
    app: web
spec:
  replicas: 3
  selector:
    matchLabels:
      app: web
  template:
    metadata:
      labels:
        app: web
    spec:
      containers:
        - name: nginx
          image: nginx:1.25.0
          ports:
            - containerPort: 80`,
  },
  service: {
    title: "ClusterIP Service",
    yaml: `apiVersion: v1
kind: Service
metadata:
  name: web-service
spec:
  type: ClusterIP
  selector:
    app: web
  ports:
    - port: 80
      targetPort: 80
      protocol: TCP`,
  },
  configmap: {
    title: "Application ConfigMap",
    yaml: `apiVersion: v1
kind: ConfigMap
metadata:
  name: app-settings
data:
  APP_ENV: "production"
  LOG_LEVEL: "info"
  MAX_CONNECTIONS: "100"`,
  },
  secret: {
    title: "Database Secret",
    yaml: `apiVersion: v1
kind: Secret
metadata:
  name: db-auth
type: Opaque
stringData:
  username: "db_admin"
  password: "super_secure_password"`,
  },
};

export function YamlEditor() {
  const [yamlCode, setYamlCode] = useState(YAML_TEMPLATES.deployment.yaml);
  const [result, setResult] = useState<YamlApplyResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleApply = async () => {
    setLoading(true);
    setResult(null);
    try {
      const provider = getKubernetesProvider();
      const res = await provider.applyYaml(yamlCode);
      setResult(res);
    } catch (err) {
      setResult({
        success: false,
        message: `Execution failed: ${(err as Error).message}`,
        createdOrUpdated: [],
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(yamlCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleLoadTemplate = (key: string) => {
    if (YAML_TEMPLATES[key]) {
      setYamlCode(YAML_TEMPLATES[key].yaml);
      setResult(null);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#080c14] border border-border-subtle rounded-xl overflow-hidden shadow-2xl">
      {/* Editor Header Bar */}
      <div className="flex flex-wrap items-center justify-between p-3 border-b border-border-subtle bg-surface-200/90 gap-2">
        <div className="flex items-center gap-2">
          <FileCode className="w-4 h-4 text-sky-400" />
          <span className="text-xs font-semibold text-slate-200 font-mono">manifest.yaml</span>
          <span className="text-[10px] text-slate-500 font-mono">
            (Equivalent to: kubectl apply -f manifest.yaml)
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Template presets */}
          <div className="flex items-center gap-1.5 bg-surface-100 border border-border-subtle rounded-lg px-2 py-1 text-xs">
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            <select
              onChange={(e) => handleLoadTemplate(e.target.value)}
              defaultValue="deployment"
              className="bg-transparent text-xs text-slate-300 focus:outline-none cursor-pointer"
            >
              <option value="deployment" className="bg-surface-100 text-slate-200">
                Deployment Template
              </option>
              <option value="pod" className="bg-surface-100 text-slate-200">
                Pod Template
              </option>
              <option value="service" className="bg-surface-100 text-slate-200">
                Service Template
              </option>
              <option value="configmap" className="bg-surface-100 text-slate-200">
                ConfigMap Template
              </option>
              <option value="secret" className="bg-surface-100 text-slate-200">
                Secret Template
              </option>
            </select>
          </div>

          <Button
            variant="secondary"
            size="xs"
            icon={copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            onClick={handleCopy}
          >
            {copied ? "Copied" : "Copy"}
          </Button>

          <Button
            variant="success"
            size="xs"
            icon={<Play className="w-3 h-3 fill-current" />}
            onClick={handleApply}
            loading={loading}
          >
            kubectl apply -f
          </Button>
        </div>
      </div>

      {/* Editor Body */}
      <div className="flex-1 flex flex-col min-h-0 relative">
        <textarea
          value={yamlCode}
          onChange={(e) => setYamlCode(e.target.value)}
          spellCheck={false}
          className="flex-1 w-full bg-[#05080e] text-sky-300 font-mono text-xs p-4 leading-relaxed resize-none focus:outline-none selection:bg-blue-600/40"
          placeholder="Paste or write Kubernetes YAML manifest here..."
        />
      </div>

      {/* Feedback & Results Banner */}
      {result && (
        <div
          className={`p-3.5 border-t text-xs font-mono flex items-start gap-2.5 animate-fade-in ${
            result.success
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
              : "bg-rose-500/10 border-rose-500/30 text-rose-300"
          }`}
        >
          {result.success ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
          )}
          <div className="flex-1">
            <div className="font-semibold">{result.success ? "Apply Successful" : "Apply Failed"}</div>
            <pre className="text-[11px] mt-1 whitespace-pre-wrap leading-relaxed opacity-90">
              {result.message}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
