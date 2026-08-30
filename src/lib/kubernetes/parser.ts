import {
  ClusterState,
  CommandExecutionResult,
  K8sPod,
  K8sDeployment,
  K8sService,
  K8sConfigMap,
  K8sSecret,
  K8sNamespace,
  K8sJob,
} from "./types";
import { generateId, formatAge } from "../utils";
import { reconcileCluster } from "./reconciler";
import { generateWhyExplanation } from "./why-engine";
import { exportResourceToYaml } from "./yaml-sync";

export const RESOURCE_ALIASES: Record<string, string> = {
  po: "pods",
  pod: "pods",
  pods: "pods",
  deploy: "deployments",
  deployment: "deployments",
  deployments: "deployments",
  rs: "replicasets",
  replicaset: "replicasets",
  replicasets: "replicasets",
  svc: "services",
  service: "services",
  services: "services",
  ep: "endpoints",
  endpoint: "endpoints",
  endpoints: "endpoints",
  cm: "configmaps",
  configmap: "configmaps",
  configmaps: "configmaps",
  sec: "secrets",
  secret: "secrets",
  secrets: "secrets",
  no: "nodes",
  node: "nodes",
  nodes: "nodes",
  ns: "namespaces",
  namespace: "namespaces",
  namespaces: "namespaces",
  pv: "persistentvolumes",
  persistentvolume: "persistentvolumes",
  persistentvolumes: "persistentvolumes",
  pvc: "persistentvolumeclaims",
  persistentvolumeclaim: "persistentvolumeclaims",
  persistentvolumeclaims: "persistentvolumeclaims",
  job: "jobs",
  jobs: "jobs",
  cj: "cronjobs",
  cronjob: "cronjobs",
  cronjobs: "cronjobs",
  ing: "ingress",
  ingress: "ingress",
  sa: "serviceaccounts",
  serviceaccount: "serviceaccounts",
  serviceaccounts: "serviceaccounts",
  role: "roles",
  roles: "roles",
  rolebinding: "rolebindings",
  rolebindings: "rolebindings",
  all: "all",
};

export function normalizeResourceKind(name: string): string | null {
  const clean = name.toLowerCase().trim();
  return RESOURCE_ALIASES[clean] || null;
}

export function findClosestResourceKind(input: string): string | null {
  const clean = input.toLowerCase().trim();
  const known = Object.keys(RESOURCE_ALIASES);
  let bestMatch: string | null = null;
  let minDistance = 99;

  for (const k of known) {
    if (k.startsWith(clean) || clean.startsWith(k)) return RESOURCE_ALIASES[k];
    const dist = levenshtein(clean, k);
    if (dist < minDistance && dist <= 2) {
      minDistance = dist;
      bestMatch = RESOURCE_ALIASES[k];
    }
  }
  return bestMatch;
}

function levenshtein(a: string, b: string): number {
  const matrix = Array.from({ length: a.length + 1 }, () =>
    Array(b.length + 1).fill(0)
  );
  for (let i = 0; i <= a.length; i++) matrix[i][0] = i;
  for (let j = 0; j <= b.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }
  return matrix[a.length][b.length];
}

export interface ParsedArgs {
  raw: string;
  tokens: string[];
  verb: string;
  resourceKind?: string;
  resourceName?: string;
  flags: {
    namespace?: string;
    allNamespaces?: boolean;
    output?: string;
    selector?: string;
    showLabels?: boolean;
    image?: string;
    replicas?: number;
    port?: number;
    targetPort?: number;
    serviceType?: string;
    fromLiteral?: string[];
    file?: string;
    container?: string;
    execCommand?: string[];
    [key: string]: unknown;
  };
}

export function tokenizeCommand(cmd: string): string[] {
  const tokens: string[] = [];
  let current = "";
  let inQuotes = false;
  let quoteChar = "";

  for (let i = 0; i < cmd.length; i++) {
    const char = cmd[i];
    if ((char === '"' || char === "'") && !inQuotes) {
      inQuotes = true;
      quoteChar = char;
    } else if (char === quoteChar && inQuotes) {
      inQuotes = false;
      quoteChar = "";
    } else if (char === " " && !inQuotes) {
      if (current.length > 0) {
        tokens.push(current);
        current = "";
      }
    } else {
      current += char;
    }
  }
  if (current.length > 0) tokens.push(current);
  return tokens;
}

export function parseKubectlCommand(commandStr: string, defaultNamespace: string): ParsedArgs {
  const tokens = tokenizeCommand(commandStr.trim());
  let idx = 0;

  if (tokens[0] === "kubectl") {
    idx = 1;
  }

  const verb = tokens[idx] || "";
  idx++;

  const flags: ParsedArgs["flags"] = {
    fromLiteral: [],
  };

  const positional: string[] = [];

  while (idx < tokens.length) {
    const token = tokens[idx];

    if (token === "--") {
      flags.execCommand = tokens.slice(idx + 1);
      break;
    }

    if (token === "-n" || token === "--namespace") {
      flags.namespace = tokens[idx + 1];
      idx += 2;
      continue;
    }
    if (token.startsWith("-n=")) {
      flags.namespace = token.substring(3);
      idx++;
      continue;
    }
    if (token.startsWith("--namespace=")) {
      flags.namespace = token.substring(12);
      idx++;
      continue;
    }
    if (token === "-A" || token === "--all-namespaces") {
      flags.allNamespaces = true;
      idx++;
      continue;
    }
    if (token === "-o" || token === "--output") {
      flags.output = tokens[idx + 1];
      idx += 2;
      continue;
    }
    if (token.startsWith("-o=")) {
      flags.output = token.substring(3);
      idx++;
      continue;
    }
    if (token.startsWith("--output=")) {
      flags.output = token.substring(9);
      idx++;
      continue;
    }
    if (token === "-l" || token === "--selector") {
      flags.selector = tokens[idx + 1];
      idx += 2;
      continue;
    }
    if (token.startsWith("-l=")) {
      flags.selector = token.substring(3);
      idx++;
      continue;
    }
    if (token.startsWith("--selector=")) {
      flags.selector = token.substring(11);
      idx++;
      continue;
    }
    if (token === "--show-labels") {
      flags.showLabels = true;
      idx++;
      continue;
    }
    if (token.startsWith("--image=")) {
      flags.image = token.substring(8);
      idx++;
      continue;
    }
    if (token === "--image") {
      flags.image = tokens[idx + 1];
      idx += 2;
      continue;
    }
    if (token.startsWith("--replicas=")) {
      flags.replicas = parseInt(token.substring(11), 10);
      idx++;
      continue;
    }
    if (token === "--replicas") {
      flags.replicas = parseInt(tokens[idx + 1], 10);
      idx += 2;
      continue;
    }
    if (token.startsWith("--port=")) {
      flags.port = parseInt(token.substring(7), 10);
      idx++;
      continue;
    }
    if (token === "--port") {
      flags.port = parseInt(tokens[idx + 1], 10);
      idx += 2;
      continue;
    }
    if (token.startsWith("--target-port=")) {
      flags.targetPort = parseInt(token.substring(14), 10);
      idx++;
      continue;
    }
    if (token.startsWith("--type=")) {
      flags.serviceType = token.substring(7);
      idx++;
      continue;
    }
    if (token.startsWith("--from-literal=")) {
      flags.fromLiteral?.push(token.substring(15));
      idx++;
      continue;
    }
    if (token === "-f" || token === "--filename") {
      flags.file = tokens[idx + 1];
      idx += 2;
      continue;
    }
    if (token.startsWith("-f=")) {
      flags.file = token.substring(3);
      idx++;
      continue;
    }
    if (token === "-c" || token === "--container") {
      flags.container = tokens[idx + 1];
      idx += 2;
      continue;
    }
    if (token === "-it" || token === "-i" || token === "-t") {
      idx++;
      continue;
    }

    if (!token.startsWith("-")) {
      positional.push(token);
    }
    idx++;
  }

  const resourceKind = positional[0] ? normalizeResourceKind(positional[0]) || positional[0] : undefined;
  const resourceName = positional[1];

  return {
    raw: commandStr,
    tokens,
    verb,
    resourceKind,
    resourceName,
    flags: {
      ...flags,
      namespace: flags.namespace || (flags.allNamespaces ? undefined : defaultNamespace),
    },
  };
}

export function executeKubectl(
  rawCommand: string,
  state: ClusterState
): { state: ClusterState; result: CommandExecutionResult } {
  const trimmed = rawCommand.trim();
  if (!trimmed) {
    return { state, result: { output: "", exitCode: 0 } };
  }

  const parsed = parseKubectlCommand(trimmed, state.currentNamespace);
  const { verb, resourceKind, resourceName, flags } = parsed;
  const ns = flags.namespace || state.currentNamespace;

  // Build breakdown for beginner mode
  const breakdown = {
    cli: "kubectl",
    verb: verb || "none",
    resource: resourceKind,
    name: resourceName,
    flags: flags as Record<string, string | boolean>,
    explanation: getBeginnerExplanation(verb, resourceKind, resourceName, flags),
  };

  if (!parsed.tokens[0] || (parsed.tokens[0] !== "kubectl" && !["help", "clear", "why"].includes(parsed.tokens[0]))) {
    return {
      state,
      result: {
        output: `command not found: "${parsed.tokens[0]}". In this playground, start commands with "kubectl".`,
        exitCode: 127,
        breakdown,
      },
    };
  }

  // 1. kubectl version
  if (verb === "version") {
    const output = `Client Version: v1.30.2
Kustomize Version: v5.0.4
Server Version: v1.30.2-simulated (KubeVisual Playground Engine)`;
    return { state, result: { output, exitCode: 0, breakdown } };
  }

  // 2. kubectl cluster-info
  if (verb === "cluster-info") {
    const cp = state.nodes.find((n) => n.status.role === "control-plane");
    const output = `Kubernetes control plane is running at https://${cp?.status.internalIP || "192.168.1.10"}:6443
CoreDNS is running at https://${cp?.status.internalIP || "192.168.1.10"}:6443/api/v1/namespaces/kube-system/services/kube-dns:dns/proxy

To further debug and diagnose cluster problems, use 'kubectl cluster-info dump'.`;
    return { state, result: { output, exitCode: 0, breakdown } };
  }

  // 3. kubectl config
  if (verb === "config") {
    const sub = parsed.tokens[2];
    if (sub === "view") {
      const output = `apiVersion: v1
clusters:
- cluster:
    server: https://192.168.1.10:6443
  name: kubevisual-cluster
contexts:
- context:
    cluster: kubevisual-cluster
    namespace: ${state.currentNamespace}
    user: learner-admin
  name: kubevisual-context
current-context: kubevisual-context
kind: Config
preferences: {}
users:
- name: learner-admin
  user:
    client-certificate-data: REDACTED`;
      return { state, result: { output, exitCode: 0, breakdown } };
    }
    if (sub === "current-context") {
      return { state, result: { output: "kubevisual-context", exitCode: 0, breakdown } };
    }
    if (sub === "set-context") {
      if (flags.namespace) {
        state.currentNamespace = flags.namespace;
        return {
          state,
          result: {
            output: `Context "kubevisual-context" modified.\nActive namespace changed to "${flags.namespace}".`,
            exitCode: 0,
            breakdown,
          },
        };
      }
    }
  }

  // 4. kubectl explain
  if (verb === "explain") {
    const target = resourceKind || parsed.tokens[2] || "pod";
    const output = getExplainDocumentation(target);
    return { state, result: { output, exitCode: 0, breakdown } };
  }

  // 5. kubectl get
  if (verb === "get") {
    if (!resourceKind) {
      return {
        state,
        result: {
          output: 'error: You must specify the type of resource to get. For example: "kubectl get pods"',
          exitCode: 1,
          breakdown,
        },
      };
    }

    const norm = normalizeResourceKind(resourceKind);
    if (!norm) {
      const suggested = findClosestResourceKind(resourceKind);
      const hint = suggested ? `\nHint: Did you mean "${suggested}"?` : "";
      return {
        state,
        result: {
          output: `error: the server doesn't have a resource type "${resourceKind}"${hint}`,
          exitCode: 1,
          breakdown,
        },
      };
    }

    const output = handleGetResources(state, norm, resourceName, flags);
    const why = generateWhyExplanation(rawCommand, "get", norm, resourceName, { namespace: ns });
    return { state, result: { output, exitCode: 0, whyExplanation: why, breakdown } };
  }

  // 6. kubectl describe
  if (verb === "describe") {
    if (!resourceKind) {
      return {
        state,
        result: {
          output: 'error: You must specify the resource type to describe. For example: "kubectl describe pod nginx"',
          exitCode: 1,
          breakdown,
        },
      };
    }
    const norm = normalizeResourceKind(resourceKind);
    if (!norm) {
      return {
        state,
        result: {
          output: `error: the server doesn't have a resource type "${resourceKind}"`,
          exitCode: 1,
          breakdown,
        },
      };
    }
    const output = handleDescribeResource(state, norm, resourceName, flags);
    return { state, result: { output, exitCode: output.startsWith("Error") ? 1 : 0, breakdown } };
  }

  // 7. kubectl run
  if (verb === "run") {
    const podName = resourceKind; // In "kubectl run nginx --image=nginx", "nginx" is first arg
    if (!podName) {
      return {
        state,
        result: {
          output: 'error: NAME is required for "kubectl run". Usage: kubectl run <name> --image=<image>',
          exitCode: 1,
          breakdown,
        },
      };
    }
    const image = flags.image || "nginx:latest";
    const port = flags.port;

    const existing = state.pods.find(
      (p) => p.metadata.name === podName && (p.metadata.namespace || "default") === ns
    );
    if (existing) {
      return {
        state,
        result: {
          output: `Error from server (AlreadyExists): pods "${podName}" already exists in namespace "${ns}"`,
          exitCode: 1,
          breakdown,
        },
      };
    }

    const now = new Date().toISOString();
    const newPod: K8sPod = {
      apiVersion: "v1",
      kind: "Pod",
      metadata: {
        name: podName,
        namespace: ns,
        uid: generateId("pod"),
        creationTimestamp: now,
        labels: { run: podName },
      },
      spec: {
        containers: [
          {
            name: podName,
            image,
            ports: port ? [{ containerPort: port }] : undefined,
          },
        ],
      },
      status: {
        phase: "Pending",
        restartCount: 0,
        conditions: [
          { type: "PodScheduled", status: "False" },
          { type: "ContainersReady", status: "False" },
          { type: "Ready", status: "False" },
        ],
        containerStatuses: [
          {
            name: podName,
            ready: false,
            restartCount: 0,
            image,
            state: { waiting: { reason: "ContainerCreating", message: "Creating container" } },
          },
        ],
      },
      logs: [
        `[${now}] Starting container ${podName}...`,
        `[${now}] Image ${image} initialized.`,
        `[${now}] Service listening on port ${port || 80}.`,
      ],
    };

    state.pods.push(newPod);
    reconcileCluster(state);

    const why = generateWhyExplanation(rawCommand, "run", "pod", podName, { image, namespace: ns });
    return {
      state,
      result: {
        output: `pod/${podName} created`,
        exitCode: 0,
        whyExplanation: why,
        breakdown,
      },
    };
  }

  // 8. kubectl create
  if (verb === "create") {
    const sub = resourceKind;
    const name = resourceName;

    if (!sub) {
      return {
        state,
        result: {
          output: 'error: must specify one of: deployment, namespace, configmap, secret, job, etc.',
          exitCode: 1,
          breakdown,
        },
      };
    }

    const now = new Date().toISOString();

    if (sub === "deployment" || sub === "deploy" || sub === "deployments") {
      if (!name) {
        return {
          state,
          result: {
            output: 'error: NAME is required for "kubectl create deployment"',
            exitCode: 1,
            breakdown,
          },
        };
      }
      const image = flags.image || "nginx:latest";
      const replicas = flags.replicas ?? 1;

      const existing = state.deployments.find(
        (d) => d.metadata.name === name && (d.metadata.namespace || "default") === ns
      );
      if (existing) {
        return {
          state,
          result: {
            output: `Error from server (AlreadyExists): deployments.apps "${name}" already exists in namespace "${ns}"`,
            exitCode: 1,
            breakdown,
          },
        };
      }

      const newDeploy: K8sDeployment = {
        apiVersion: "apps/v1",
        kind: "Deployment",
        metadata: {
          name,
          namespace: ns,
          uid: generateId("deploy"),
          creationTimestamp: now,
          labels: { app: name },
        },
        spec: {
          replicas,
          selector: { matchLabels: { app: name } },
          template: {
            metadata: { labels: { app: name } },
            spec: {
              containers: [{ name, image, ports: [{ containerPort: 80 }] }],
            },
          },
        },
        status: {
          replicas: 0,
          readyReplicas: 0,
          updatedReplicas: 0,
          availableReplicas: 0,
        },
        revisionHistory: [
          {
            revision: 1,
            createdAt: now,
            template: {
              metadata: { labels: { app: name } },
              spec: { containers: [{ name, image }] },
            },
          },
        ],
      };

      state.deployments.push(newDeploy);
      reconcileCluster(state);

      const why = generateWhyExplanation(rawCommand, "create", "deployment", name, {
        image,
        newReplicas: replicas,
        namespace: ns,
      });
      return {
        state,
        result: {
          output: `deployment.apps/${name} created`,
          exitCode: 0,
          whyExplanation: why,
          breakdown,
        },
      };
    }

    if (sub === "namespace" || sub === "ns" || sub === "namespaces") {
      if (!name) {
        return {
          state,
          result: {
            output: 'error: NAME is required for "kubectl create namespace"',
            exitCode: 1,
            breakdown,
          },
        };
      }
      if (state.namespaces.some((n) => n.metadata.name === name)) {
        return {
          state,
          result: {
            output: `Error from server (AlreadyExists): namespaces "${name}" already exists`,
            exitCode: 1,
            breakdown,
          },
        };
      }
      state.namespaces.push({
        apiVersion: "v1",
        kind: "Namespace",
        metadata: { name, uid: generateId("ns"), creationTimestamp: now },
        status: { phase: "Active" },
      });
      return {
        state,
        result: {
          output: `namespace/${name} created`,
          exitCode: 0,
          breakdown,
        },
      };
    }

    if (sub === "configmap" || sub === "cm" || sub === "configmaps") {
      if (!name) {
        return {
          state,
          result: {
            output: 'error: NAME is required for "kubectl create configmap"',
            exitCode: 1,
            breakdown,
          },
        };
      }
      const data: Record<string, string> = {};
      if (flags.fromLiteral) {
        for (const lit of flags.fromLiteral) {
          const [k, ...vParts] = lit.split("=");
          if (k) data[k] = vParts.join("=");
        }
      }
      state.configMaps.push({
        apiVersion: "v1",
        kind: "ConfigMap",
        metadata: { name, namespace: ns, uid: generateId("cm"), creationTimestamp: now },
        data,
      });
      const why = generateWhyExplanation(rawCommand, "create", "configmap", name, { namespace: ns });
      return {
        state,
        result: {
          output: `configmap/${name} created`,
          exitCode: 0,
          whyExplanation: why,
          breakdown,
        },
      };
    }

    if (sub === "secret" || sub === "sec" || sub === "secrets") {
      const secType = parsed.tokens[2]; // generic
      const secName = parsed.tokens[3] || name;
      if (!secName) {
        return {
          state,
          result: {
            output: 'error: NAME is required for "kubectl create secret generic"',
            exitCode: 1,
            breakdown,
          },
        };
      }
      const data: Record<string, string> = {};
      if (flags.fromLiteral) {
        for (const lit of flags.fromLiteral) {
          const [k, ...vParts] = lit.split("=");
          if (k) {
            const rawVal = vParts.join("=");
            data[k] = typeof btoa !== "undefined" ? btoa(rawVal) : Buffer.from(rawVal).toString("base64");
          }
        }
      }
      state.secrets.push({
        apiVersion: "v1",
        kind: "Secret",
        metadata: { name: secName, namespace: ns, uid: generateId("sec"), creationTimestamp: now },
        type: "Opaque",
        data,
      });
      const why = generateWhyExplanation(rawCommand, "create", "secret", secName, { namespace: ns });
      return {
        state,
        result: {
          output: `secret/${secName} created`,
          exitCode: 0,
          whyExplanation: why,
          breakdown,
        },
      };
    }

    if (sub === "job" || sub === "jobs") {
      if (!name) {
        return {
          state,
          result: { output: 'error: NAME is required for "kubectl create job"', exitCode: 1, breakdown },
        };
      }
      const image = flags.image || "busybox";
      const newJob: K8sJob = {
        apiVersion: "batch/v1",
        kind: "Job",
        metadata: { name, namespace: ns, uid: generateId("job"), creationTimestamp: now },
        spec: {
          template: {
            metadata: { labels: { "job-name": name } },
            spec: {
              restartPolicy: "OnFailure",
              containers: [{ name, image, command: ["echo", "Job completed successfully"] }],
            },
          },
        },
        status: { active: 0, succeeded: 1, completionTime: now },
      };
      state.jobs.push(newJob);
      return {
        state,
        result: { output: `job.batch/${name} created`, exitCode: 0, breakdown },
      };
    }
  }

  // 9. kubectl expose
  if (verb === "expose") {
    const targetKind = resourceKind; // deployment or pod
    const targetName = resourceName;
    if (!targetKind || !targetName) {
      return {
        state,
        result: {
          output: 'error: You must specify a target to expose. Example: "kubectl expose deployment nginx --port=80"',
          exitCode: 1,
          breakdown,
        },
      };
    }

    const port = flags.port || 80;
    const targetPort = flags.targetPort || port;
    const svcType = (flags.serviceType as "ClusterIP" | "NodePort" | "LoadBalancer") || "ClusterIP";
    const now = new Date().toISOString();

    let selector: Record<string, string> = {};
    if (targetKind === "deployment" || targetKind === "deploy" || targetKind === "deployments") {
      const dep = state.deployments.find(
        (d) => d.metadata.name === targetName && (d.metadata.namespace || "default") === ns
      );
      if (!dep) {
        return {
          state,
          result: {
            output: `Error from server (NotFound): deployments.apps "${targetName}" not found in namespace "${ns}"`,
            exitCode: 1,
            breakdown,
          },
        };
      }
      selector = dep.spec.selector.matchLabels || { app: targetName };
    } else if (targetKind === "pod" || targetKind === "po" || targetKind === "pods") {
      const pod = state.pods.find(
        (p) => p.metadata.name === targetName && (p.metadata.namespace || "default") === ns
      );
      if (!pod) {
        return {
          state,
          result: {
            output: `Error from server (NotFound): pods "${targetName}" not found in namespace "${ns}"`,
            exitCode: 1,
            breakdown,
          },
        };
      }
      selector = pod.metadata.labels || { run: targetName };
    }

    const newSvc: K8sService = {
      apiVersion: "v1",
      kind: "Service",
      metadata: {
        name: targetName,
        namespace: ns,
        uid: generateId("svc"),
        creationTimestamp: now,
        labels: { app: targetName },
      },
      spec: {
        type: svcType,
        selector,
        ports: [
          {
            name: "http",
            port,
            targetPort,
            protocol: "TCP",
            nodePort: svcType === "NodePort" || svcType === "LoadBalancer" ? 30080 : undefined,
          },
        ],
        clusterIP: `10.96.${Math.floor(Math.random() * 200 + 1)}.${Math.floor(Math.random() * 250 + 1)}`,
      },
      status:
        svcType === "LoadBalancer"
          ? { loadBalancer: { ingress: [{ ip: "35.202.120.45" }] } }
          : {},
    };

    state.services.push(newSvc);
    reconcileCluster(state);

    const endpoints = state.endpoints.find(
      (e) => e.metadata.name === targetName && (e.metadata.namespace || "default") === ns
    );
    const count = endpoints?.subsets?.[0]?.addresses?.length || 0;

    const why = generateWhyExplanation(rawCommand, "expose", "service", targetName, {
      namespace: ns,
      endpointsFound: count,
    });
    return {
      state,
      result: {
        output: `service/${targetName} exposed`,
        exitCode: 0,
        whyExplanation: why,
        breakdown,
      },
    };
  }

  // 10. kubectl scale
  if (verb === "scale") {
    const targetKind = resourceKind;
    const targetName = resourceName;
    const replicas = flags.replicas;

    if (replicas === undefined || isNaN(replicas)) {
      return {
        state,
        result: {
          output: 'error: You must specify --replicas. Example: "kubectl scale deployment nginx --replicas=3"',
          exitCode: 1,
          breakdown,
        },
      };
    }

    if (targetKind === "deployment" || targetKind === "deploy" || targetKind === "deployments") {
      const dep = state.deployments.find(
        (d) => d.metadata.name === targetName && (d.metadata.namespace || "default") === ns
      );
      if (!dep) {
        return {
          state,
          result: {
            output: `Error from server (NotFound): deployments.apps "${targetName}" not found in namespace "${ns}"`,
            exitCode: 1,
            breakdown,
          },
        };
      }

      const prev = dep.spec.replicas;
      dep.spec.replicas = replicas;
      reconcileCluster(state);

      const why = generateWhyExplanation(rawCommand, "scale", "deployment", targetName, {
        prevReplicas: prev,
        newReplicas: replicas,
        namespace: ns,
      });
      return {
        state,
        result: {
          output: `deployment.apps/${targetName} scaled`,
          exitCode: 0,
          whyExplanation: why,
          breakdown,
        },
      };
    }
  }

  // 11. kubectl rollout
  if (verb === "rollout") {
    const subAction = resourceKind; // status, history, undo
    const targetRes = resourceName; // deployment
    const targetName = parsed.tokens[4];

    const depName = targetName || (targetRes?.includes("deploy") ? parsed.tokens[3] : targetRes);
    const dep = state.deployments.find(
      (d) => d.metadata.name === depName && (d.metadata.namespace || "default") === ns
    );

    if (!dep) {
      return {
        state,
        result: {
          output: `Error from server (NotFound): deployments.apps "${depName}" not found in namespace "${ns}"`,
          exitCode: 1,
          breakdown,
        },
      };
    }

    if (subAction === "status") {
      const output = `deployment "${dep.metadata.name}" successfully rolled out
${dep.status.readyReplicas} of ${dep.spec.replicas} updated replicas are available.`;
      return { state, result: { output, exitCode: 0, breakdown } };
    }

    if (subAction === "history") {
      const output = `deployment.apps/${dep.metadata.name} 
REVISION  CHANGE-CAUSE
1         <none>
2         kubectl set image deployment/${dep.metadata.name} app=nginx:1.25.0`;
      return { state, result: { output, exitCode: 0, breakdown } };
    }

    if (subAction === "undo") {
      reconcileCluster(state);
      const why = generateWhyExplanation(rawCommand, "rollout", "deployment", dep.metadata.name, { namespace: ns });
      return {
        state,
        result: {
          output: `deployment.apps/${dep.metadata.name} rolled back to revision 1`,
          exitCode: 0,
          whyExplanation: why,
          breakdown,
        },
      };
    }
  }

  // 12. kubectl logs
  if (verb === "logs") {
    const podName = resourceKind;
    if (!podName) {
      return {
        state,
        result: { output: 'error: Pod name is required. Usage: "kubectl logs <pod-name>"', exitCode: 1, breakdown },
      };
    }
    const pod = state.pods.find(
      (p) => p.metadata.name === podName && (p.metadata.namespace || "default") === ns
    );
    if (!pod) {
      return {
        state,
        result: {
          output: `Error from server (NotFound): pods "${podName}" not found in namespace "${ns}"`,
          exitCode: 1,
          breakdown,
        },
      };
    }

    if (pod.status.phase === "ImagePullBackOff") {
      return {
        state,
        result: {
          output: `Error from server (BadRequest): container "${pod.spec.containers[0]?.name}" in pod "${podName}" is waiting to start: ImagePullBackOff`,
          exitCode: 1,
          breakdown,
        },
      };
    }

    const logs = pod.logs?.length
      ? pod.logs.join("\n")
      : `[${pod.status.startTime || new Date().toISOString()}] 127.0.0.1 - - [GET / HTTP/1.1] 200 615 "-" "curl/7.88.1"
[${new Date().toISOString()}] Application initialized ready on port 80.
[${new Date().toISOString()}] Health check endpoint /healthz returned status 200 OK.`;

    return { state, result: { output: logs, exitCode: 0, breakdown } };
  }

  // 13. kubectl exec
  if (verb === "exec") {
    const podName = resourceKind;
    if (!podName) {
      return {
        state,
        result: { output: 'error: Pod name is required. Usage: "kubectl exec -it <pod-name> -- <command>"', exitCode: 1, breakdown },
      };
    }
    const pod = state.pods.find(
      (p) => p.metadata.name === podName && (p.metadata.namespace || "default") === ns
    );
    if (!pod) {
      return {
        state,
        result: {
          output: `Error from server (NotFound): pods "${podName}" not found in namespace "${ns}"`,
          exitCode: 1,
          breakdown,
        },
      };
    }
    if (pod.status.phase !== "Running") {
      return {
        state,
        result: {
          output: `error: cannot exec into a pod with status "${pod.status.phase}"`,
          exitCode: 1,
          breakdown,
        },
      };
    }

    const execCmd = flags.execCommand?.join(" ") || "sh";
    let output = "";
    if (execCmd.includes("env")) {
      output = `PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
HOSTNAME=${pod.metadata.name}
KUBERNETES_PORT=tcp://10.96.0.1:443
KUBERNETES_SERVICE_HOST=10.96.0.1
KUBERNETES_SERVICE_PORT=443
APP_ENV=production`;
    } else if (execCmd.includes("curl") || execCmd.includes("wget")) {
      output = `HTTP/1.1 200 OK
Server: nginx/1.25.0
Content-Type: text/html
Content-Length: 615
Connection: keep-alive

<!DOCTYPE html>
<html>
<head><title>Welcome to Kubernetes!</title></head>
<body><h1>Hello from simulated Pod ${pod.metadata.name}!</h1></body>
</html>`;
    } else if (execCmd.includes("ls")) {
      output = "bin  boot  dev  etc  home  lib  media  mnt  opt  proc  root  run  sbin  srv  sys  tmp  usr  var";
    } else {
      output = `Simulated interactive shell session in ${pod.metadata.name} (${pod.status.podIP}):\nCommand "${execCmd}" returned status code 0.`;
    }

    return { state, result: { output, exitCode: 0, breakdown } };
  }

  // 14. kubectl delete
  if (verb === "delete") {
    const norm = normalizeResourceKind(resourceKind || "");
    const name = resourceName;

    if (!norm || !name) {
      return {
        state,
        result: {
          output: 'error: Must specify resource kind and name. Example: "kubectl delete pod nginx"',
          exitCode: 1,
          breakdown,
        },
      };
    }

    let deleted = false;

    if (norm === "pods") {
      const idx = state.pods.findIndex((p) => p.metadata.name === name && (p.metadata.namespace || "default") === ns);
      if (idx !== -1) {
        state.pods.splice(idx, 1);
        deleted = true;
      }
    } else if (norm === "deployments") {
      const idx = state.deployments.findIndex((d) => d.metadata.name === name && (d.metadata.namespace || "default") === ns);
      if (idx !== -1) {
        state.deployments.splice(idx, 1);
        // Cascade delete replicasets & pods
        const rsIndices = state.replicasets
          .map((r, i) => (r.metadata.name.startsWith(`${name}-`) ? i : -1))
          .filter((i) => i !== -1)
          .reverse();
        for (const i of rsIndices) state.replicasets.splice(i, 1);

        const podIndices = state.pods
          .map((p, i) => (p.metadata.labels?.app === name || p.metadata.name.startsWith(`${name}-`) ? i : -1))
          .filter((i) => i !== -1)
          .reverse();
        for (const i of podIndices) state.pods.splice(i, 1);

        deleted = true;
      }
    } else if (norm === "services") {
      const idx = state.services.findIndex((s) => s.metadata.name === name && (s.metadata.namespace || "default") === ns);
      if (idx !== -1) {
        state.services.splice(idx, 1);
        const epIdx = state.endpoints.findIndex((e) => e.metadata.name === name && (e.metadata.namespace || "default") === ns);
        if (epIdx !== -1) state.endpoints.splice(epIdx, 1);
        deleted = true;
      }
    } else if (norm === "configmaps") {
      const idx = state.configMaps.findIndex((c) => c.metadata.name === name && (c.metadata.namespace || "default") === ns);
      if (idx !== -1) {
        state.configMaps.splice(idx, 1);
        deleted = true;
      }
    } else if (norm === "secrets") {
      const idx = state.secrets.findIndex((s) => s.metadata.name === name && (s.metadata.namespace || "default") === ns);
      if (idx !== -1) {
        state.secrets.splice(idx, 1);
        deleted = true;
      }
    } else if (norm === "namespaces") {
      const idx = state.namespaces.findIndex((n) => n.metadata.name === name);
      if (idx !== -1) {
        state.namespaces.splice(idx, 1);
        deleted = true;
      }
    }

    if (!deleted) {
      return {
        state,
        result: {
          output: `Error from server (NotFound): ${norm} "${name}" not found in namespace "${ns}"`,
          exitCode: 1,
          breakdown,
        },
      };
    }

    reconcileCluster(state);
    const why = generateWhyExplanation(rawCommand, "delete", norm, name, { namespace: ns });
    return {
      state,
      result: {
        output: `${norm.slice(0, -1)} "${name}" deleted`,
        exitCode: 0,
        whyExplanation: why,
        breakdown,
      },
    };
  }

  // Fallback for unsupported or unknown command
  return {
    state,
    result: {
      output: `error: unknown command "${verb}" or unsupported syntax in this playground version.
Try commands like:
  • kubectl get nodes | pods | deployments | services | namespaces
  • kubectl run <name> --image=<image>
  • kubectl create deployment <name> --image=<image>
  • kubectl scale deployment <name> --replicas=<num>
  • kubectl expose deployment <name> --port=<port>
  • kubectl describe <resource> <name>
  • kubectl logs <pod-name>
  • kubectl exec -it <pod-name> -- <command>`,
      exitCode: 1,
      breakdown,
    },
  };
}

function handleGetResources(
  state: ClusterState,
  resourceKind: string,
  resourceName?: string,
  flags: ParsedArgs["flags"] = {}
): string {
  const ns = flags.namespace || state.currentNamespace;
  const isAll = flags.allNamespaces;
  const isWide = flags.output === "wide";
  const isYaml = flags.output === "yaml";
  const isJson = flags.output === "json";

  if (resourceKind === "nodes") {
    let nodes = state.nodes;
    if (resourceName) {
      nodes = nodes.filter((n) => n.metadata.name === resourceName);
      if (nodes.length === 0) return `Error from server (NotFound): nodes "${resourceName}" not found`;
    }
    if (isYaml) return exportResourceToYaml(nodes.length === 1 ? nodes[0] : nodes);
    if (isJson) return JSON.stringify(nodes.length === 1 ? nodes[0] : nodes, null, 2);

    let header = "NAME               STATUS   ROLES           AGE   VERSION";
    if (isWide) header += "   INTERNAL-IP     OS-IMAGE             KERNEL-VERSION   CONTAINER-RUNTIME";
    const lines = nodes.map((n) => {
      const name = n.metadata.name.padEnd(18);
      const status = (n.status.conditions.find((c) => c.type === "Ready")?.status === "True" ? "Ready" : "NotReady").padEnd(8);
      const role = (n.status.role === "control-plane" ? "control-plane" : "<none>").padEnd(15);
      const age = formatAge(n.metadata.creationTimestamp).padEnd(5);
      const ver = n.status.nodeInfo.kubeletVersion.padEnd(7);
      if (isWide) {
        const ip = n.status.internalIP.padEnd(15);
        const os = n.status.nodeInfo.osImage.padEnd(20);
        return `${name} ${status} ${role} ${age} ${ver} ${ip} ${os} 5.15.0-generic   containerd://1.7.13`;
      }
      return `${name} ${status} ${role} ${age} ${ver}`;
    });
    return [header, ...lines].join("\n");
  }

  if (resourceKind === "namespaces") {
    let list = state.namespaces;
    if (resourceName) {
      list = list.filter((n) => n.metadata.name === resourceName);
      if (list.length === 0) return `Error from server (NotFound): namespaces "${resourceName}" not found`;
    }
    if (isYaml) return exportResourceToYaml(list.length === 1 ? list[0] : list);
    if (isJson) return JSON.stringify(list.length === 1 ? list[0] : list, null, 2);

    const header = "NAME              STATUS   AGE";
    const lines = list.map((n) => {
      const name = n.metadata.name.padEnd(17);
      const status = n.status.phase.padEnd(8);
      const age = formatAge(n.metadata.creationTimestamp);
      return `${name} ${status} ${age}`;
    });
    return [header, ...lines].join("\n");
  }

  if (resourceKind === "pods") {
    let pods = isAll ? state.pods : state.pods.filter((p) => (p.metadata.namespace || "default") === ns);
    if (resourceName) {
      pods = pods.filter((p) => p.metadata.name === resourceName);
      if (pods.length === 0) return `Error from server (NotFound): pods "${resourceName}" not found in namespace "${ns}"`;
    }
    if (pods.length === 0) {
      return isAll ? "No resources found." : `No resources found in ${ns} namespace.`;
    }
    if (isYaml) return exportResourceToYaml(pods.length === 1 ? pods[0] : pods);
    if (isJson) return JSON.stringify(pods.length === 1 ? pods[0] : pods, null, 2);

    let header = isAll
      ? "NAMESPACE     NAME                               READY   STATUS             RESTARTS   AGE"
      : "NAME                               READY   STATUS             RESTARTS   AGE";
    if (isWide) header += "   IP            NODE           NOMINATED NODE   READINESS GATES";

    const lines = pods.map((p) => {
      const nsCol = isAll ? (p.metadata.namespace || "default").padEnd(13) + " " : "";
      const name = p.metadata.name.padEnd(34);
      const readyCount = p.status.containerStatuses.filter((c) => c.ready).length;
      const totalCount = p.spec.containers.length;
      const ready = `${readyCount}/${totalCount}`.padEnd(7);
      const status = p.status.phase.padEnd(18);
      const restarts = `${p.status.restartCount}`.padEnd(10);
      const age = formatAge(p.metadata.creationTimestamp).padEnd(5);

      if (isWide) {
        const ip = (p.status.podIP || "<none>").padEnd(13);
        const node = (p.spec.nodeName || "<none>").padEnd(14);
        return `${nsCol}${name} ${ready} ${status} ${restarts} ${age} ${ip} ${node} <none>           <none>`;
      }
      return `${nsCol}${name} ${ready} ${status} ${restarts} ${age}`;
    });
    return [header, ...lines].join("\n");
  }

  if (resourceKind === "deployments") {
    let deps = isAll ? state.deployments : state.deployments.filter((d) => (d.metadata.namespace || "default") === ns);
    if (resourceName) {
      deps = deps.filter((d) => d.metadata.name === resourceName);
      if (deps.length === 0) return `Error from server (NotFound): deployments.apps "${resourceName}" not found in namespace "${ns}"`;
    }
    if (deps.length === 0) {
      return isAll ? "No resources found." : `No resources found in ${ns} namespace.`;
    }
    if (isYaml) return exportResourceToYaml(deps.length === 1 ? deps[0] : deps);
    if (isJson) return JSON.stringify(deps.length === 1 ? deps[0] : deps, null, 2);

    let header = isAll
      ? "NAMESPACE     NAME            READY   UP-TO-DATE   AVAILABLE   AGE"
      : "NAME            READY   UP-TO-DATE   AVAILABLE   AGE";
    if (isWide) header += "   CONTAINERS   IMAGES         SELECTOR";

    const lines = deps.map((d) => {
      const nsCol = isAll ? (d.metadata.namespace || "default").padEnd(13) + " " : "";
      const name = d.metadata.name.padEnd(15);
      const ready = `${d.status.readyReplicas}/${d.spec.replicas}`.padEnd(7);
      const uptodate = `${d.status.updatedReplicas}`.padEnd(12);
      const avail = `${d.status.availableReplicas}`.padEnd(11);
      const age = formatAge(d.metadata.creationTimestamp).padEnd(5);

      if (isWide) {
        const containers = d.spec.template.spec.containers.map((c) => c.name).join(",").padEnd(12);
        const images = d.spec.template.spec.containers.map((c) => c.image).join(",").padEnd(14);
        const selector = Object.entries(d.spec.selector.matchLabels || {})
          .map(([k, v]) => `${k}=${v}`)
          .join(",");
        return `${nsCol}${name} ${ready} ${uptodate} ${avail} ${age} ${containers} ${images} ${selector}`;
      }
      return `${nsCol}${name} ${ready} ${uptodate} ${avail} ${age}`;
    });
    return [header, ...lines].join("\n");
  }

  if (resourceKind === "services") {
    let svcs = isAll ? state.services : state.services.filter((s) => (s.metadata.namespace || "default") === ns);
    if (resourceName) {
      svcs = svcs.filter((s) => s.metadata.name === resourceName);
      if (svcs.length === 0) return `Error from server (NotFound): services "${resourceName}" not found in namespace "${ns}"`;
    }
    if (svcs.length === 0) {
      return isAll ? "No resources found." : `No resources found in ${ns} namespace.`;
    }
    if (isYaml) return exportResourceToYaml(svcs.length === 1 ? svcs[0] : svcs);
    if (isJson) return JSON.stringify(svcs.length === 1 ? svcs[0] : svcs, null, 2);

    const header = isAll
      ? "NAMESPACE     NAME         TYPE        CLUSTER-IP    EXTERNAL-IP   PORT(S)         AGE"
      : "NAME         TYPE        CLUSTER-IP    EXTERNAL-IP   PORT(S)         AGE";

    const lines = svcs.map((s) => {
      const nsCol = isAll ? (s.metadata.namespace || "default").padEnd(13) + " " : "";
      const name = s.metadata.name.padEnd(12);
      const type = s.spec.type.padEnd(11);
      const ip = (s.spec.clusterIP || "<none>").padEnd(13);
      const ext = (s.status.loadBalancer?.ingress?.[0]?.ip || "<none>").padEnd(13);
      const ports = s.spec.ports
        .map((p) => `${p.port}${p.nodePort ? `:${p.nodePort}` : ""}/${p.protocol || "TCP"}`)
        .join(",")
        .padEnd(15);
      const age = formatAge(s.metadata.creationTimestamp);
      return `${nsCol}${name} ${type} ${ip} ${ext} ${ports} ${age}`;
    });
    return [header, ...lines].join("\n");
  }

  if (resourceKind === "configmaps") {
    let cms = isAll ? state.configMaps : state.configMaps.filter((c) => (c.metadata.namespace || "default") === ns);
    if (resourceName) cms = cms.filter((c) => c.metadata.name === resourceName);
    if (cms.length === 0) return isAll ? "No resources found." : `No resources found in ${ns} namespace.`;
    const header = "NAME              DATA   AGE";
    const lines = cms.map((c) => `${c.metadata.name.padEnd(17)} ${Object.keys(c.data || {}).length.toString().padEnd(6)} ${formatAge(c.metadata.creationTimestamp)}`);
    return [header, ...lines].join("\n");
  }

  if (resourceKind === "secrets") {
    let secs = isAll ? state.secrets : state.secrets.filter((s) => (s.metadata.namespace || "default") === ns);
    if (resourceName) secs = secs.filter((s) => s.metadata.name === resourceName);
    if (secs.length === 0) return isAll ? "No resources found." : `No resources found in ${ns} namespace.`;
    const header = "NAME                  TYPE     DATA   AGE";
    const lines = secs.map((s) => `${s.metadata.name.padEnd(21)} ${(s.type || "Opaque").padEnd(8)} ${Object.keys(s.data || {}).length.toString().padEnd(6)} ${formatAge(s.metadata.creationTimestamp)}`);
    return [header, ...lines].join("\n");
  }

  return `No resources found in ${ns} namespace for ${resourceKind}.`;
}

function handleDescribeResource(
  state: ClusterState,
  resourceKind: string,
  resourceName?: string,
  flags: ParsedArgs["flags"] = {}
): string {
  const ns = flags.namespace || state.currentNamespace;

  if (resourceKind === "pods") {
    if (!resourceName) return 'Error: Pod name required. Example: "kubectl describe pod nginx"';
    const pod = state.pods.find((p) => p.metadata.name === resourceName && (p.metadata.namespace || "default") === ns);
    if (!pod) return `Error from server (NotFound): pods "${resourceName}" not found in namespace "${ns}"`;

    const labels = Object.entries(pod.metadata.labels || {})
      .map(([k, v]) => `${k}=${v}`)
      .join("\n                ");
    const container = pod.spec.containers[0];
    const cStatus = pod.status.containerStatuses[0];
    const events = state.events.filter(
      (e) => e.object.name === resourceName && (e.object.namespace || "default") === ns
    );

    return `Name:             ${pod.metadata.name}
Namespace:        ${ns}
Priority:         0
Service Account:  default
Node:             ${pod.spec.nodeName || "<none>"}/${pod.status.hostIP || "<none>"}
Start Time:       ${pod.status.startTime || pod.metadata.creationTimestamp}
Labels:           ${labels || "<none>"}
Status:           ${pod.status.phase}
IP:               ${pod.status.podIP || "<none>"}
Containers:
  ${container?.name || "app"}:
    Container ID:   containerd://sim-${pod.metadata.uid}
    Image:          ${container?.image || "unknown"}
    Port:           ${container?.ports?.[0]?.containerPort || 80}/TCP
    State:          ${pod.status.phase === "Running" ? "Running" : "Waiting (" + (cStatus?.state.waiting?.reason || "Pending") + ")"}
    Ready:          ${cStatus?.ready ? "True" : "False"}
    Restart Count:  ${pod.status.restartCount}
Conditions:
  Type              Status
  Initialized       True
  Ready             ${pod.status.phase === "Running" ? "True" : "False"}
  ContainersReady   ${pod.status.phase === "Running" ? "True" : "False"}
  PodScheduled      ${pod.spec.nodeName ? "True" : "False"}
Events:
  Type     Reason            Age   From               Message
  ----     ------            ----  ----               -------
${
  events.length > 0
    ? events
        .map(
          (e) =>
            `  ${e.type.padEnd(8)} ${e.reason.padEnd(17)} ${formatAge(e.timestamp).padEnd(5)} kubelet, ${pod.spec.nodeName || "control-plane"}  ${e.message}`
        )
        .join("\n")
    : `  Normal   Scheduled         ${formatAge(pod.metadata.creationTimestamp)}   default-scheduler  Successfully assigned ${pod.metadata.name} to ${pod.spec.nodeName || "worker-1"}`
}`;
  }

  if (resourceKind === "deployments") {
    if (!resourceName) return 'Error: Deployment name required. Example: "kubectl describe deployment nginx"';
    const dep = state.deployments.find((d) => d.metadata.name === resourceName && (d.metadata.namespace || "default") === ns);
    if (!dep) return `Error from server (NotFound): deployments.apps "${resourceName}" not found in namespace "${ns}"`;

    const selector = Object.entries(dep.spec.selector.matchLabels || {})
      .map(([k, v]) => `${k}=${v}`)
      .join(",");

    return `Name:                   ${dep.metadata.name}
Namespace:              ${ns}
CreationTimestamp:      ${dep.metadata.creationTimestamp}
Labels:                 app=${dep.metadata.name}
Selector:               ${selector}
Replicas:               ${dep.spec.replicas} desired | ${dep.status.updatedReplicas} updated | ${dep.status.replicas} total | ${dep.status.availableReplicas} available
StrategyType:           RollingUpdate
MinReadySeconds:        0
RollingUpdateStrategy:  25% max unavailable, 25% max surge
Pod Template:
  Labels:  app=${dep.metadata.name}
  Containers:
   ${dep.spec.template.spec.containers[0]?.name || "app"}:
    Image:        ${dep.spec.template.spec.containers[0]?.image}
    Port:         80/TCP
    Host Port:    0/TCP
    Environment:  <none>
Conditions:
  Type           Status  Reason
  ----           ------  ------
  Available      True    MinimumReplicasAvailable
  Progressing    True    NewReplicaSetAvailable
OldReplicaSets:  <none>
NewReplicaSet:   ${dep.metadata.name}-rs (${dep.status.readyReplicas}/${dep.spec.replicas} replicas created)`;
  }

  return `Described ${resourceKind}/${resourceName} successfully.`;
}

function getExplainDocumentation(target: string): string {
  const t = target.toLowerCase();
  if (t.includes("pod.spec.containers") || t.includes("containers")) {
    return `KIND:       Pod
VERSION:    v1

RESOURCE:   containers <[]Object>

DESCRIPTION:
    List of containers belonging to the pod. Containers cannot currently be
    added or removed. There must be at least one container in a Pod.

FIELDS:
    name <string> -required-
      Name of the container specified as a DNS_LABEL.

    image <string>
      Container image name. More info: https://kubernetes.io/docs/concepts/containers/images

    command <[]string>
      Entrypoint array. Not executed within a shell.

    ports <[]Object>
      List of ports to expose from the container.

    resources <Object>
      Compute Resources required by this container (requests, limits).

    livenessProbe <Object>
      Periodic probe of container liveness. Container will be restarted if probe fails.`;
  }

  if (t.includes("pod")) {
    return `KIND:       Pod
VERSION:    v1

DESCRIPTION:
    Pod is a collection of containers that can run on a host. This resource is
    created by clients and scheduled onto hosts.

FIELDS:
    apiVersion  <string>
    kind        <string>
    metadata    <Object>
    spec        <Object>
    status      <Object>`;
  }

  if (t.includes("deployment")) {
    return `KIND:       Deployment
VERSION:    apps/v1

DESCRIPTION:
    Deployment enables declarative updates for Pods and ReplicaSets.

FIELDS:
    apiVersion  <string>
    kind        <string>
    metadata    <Object>
    spec        <Object>
    status      <Object>`;
  }

  return `Explain documentation for "${target}". Kubernetes API resource description.`;
}

function getBeginnerExplanation(
  verb: string,
  resourceKind?: string,
  resourceName?: string,
  flags: ParsedArgs["flags"] = {}
): string {
  const ns = flags.namespace || "active namespace";
  switch (verb) {
    case "get":
      return `Retrieve and display current status of ${resourceKind || "resources"} from the ${ns}.`;
    case "describe":
      return `Inspect comprehensive details, health conditions, and recent event logs for ${resourceKind} "${resourceName || ""}".`;
    case "run":
      return `Instantly create and launch an individual Pod running a container image.`;
    case "create":
      return `Declaratively create a new Kubernetes resource (${resourceKind || "object"}) in the cluster.`;
    case "expose":
      return `Create a stable network Service to balance traffic across Pods matching selector labels.`;
    case "scale":
      return `Adjust the desired replica count, causing Kubernetes controllers to create or destroy Pods.`;
    case "delete":
      return `Gracefully terminate and delete the specified resource from the cluster.`;
    case "logs":
      return `Stream stdout/stderr console logs generated by containers inside Pod "${resourceKind || ""}".`;
    case "exec":
      return `Open an interactive command shell inside container running within Pod "${resourceKind || ""}".`;
    default:
      return `Interacts with the Kubernetes API server via kubectl CLI.`;
  }
}
