import { ClusterState, K8sPod, K8sService, K8sDeployment } from "../kubernetes/types";
import { matchLabels, reconcileCluster } from "../kubernetes/reconciler";

export interface DiagnosticIssue {
  id: string;
  severity: "critical" | "warning" | "info";
  category: "workload" | "networking" | "storage" | "best-practice";
  title: string;
  resourceKind: string;
  resourceName: string;
  namespace: string;
  symptom: string;
  rootCause: string;
  kubectlDiagnosticCmd: string;
  fixCommand: string;
  fixDescription: string;
  autoFix: (state: ClusterState) => void;
}

export interface DiagnosticReport {
  timestamp: string;
  totalIssues: number;
  criticalCount: number;
  warningCount: number;
  infoCount: number;
  issues: DiagnosticIssue[];
  healthScore: number; // 0 to 100
}

export function analyzeClusterState(state: ClusterState): DiagnosticReport {
  const issues: DiagnosticIssue[] = [];
  const activeNs = state.currentNamespace;

  // Filter resources to active namespace or all
  const pods = state.pods.filter((p) => !p.metadata.namespace || p.metadata.namespace === activeNs);
  const deployments = state.deployments.filter((d) => !d.metadata.namespace || d.metadata.namespace === activeNs);
  const services = state.services.filter((s) => !s.metadata.namespace || s.metadata.namespace === activeNs);

  // 1. Pod Checks
  pods.forEach((pod) => {
    const phase = pod.status.phase;
    const name = pod.metadata.name;
    const ns = pod.metadata.namespace || "default";

    // ImagePullBackOff
    if (phase === "ImagePullBackOff") {
      const container = pod.spec.containers[0];
      issues.push({
        id: `pod-img-${name}`,
        severity: "critical",
        category: "workload",
        title: `ImagePullBackOff: ${name}`,
        resourceKind: "Pod",
        resourceName: name,
        namespace: ns,
        symptom: `Pod container failed to pull image '${container?.image || "unknown"}'. Kubelet cannot start the container.`,
        rootCause: `The image tag is either nonexistent, private without imagePullSecrets, or has a spelling mistake. In Kubernetes, the Kubelet enters exponential backoff (10s, 20s, 40s...) when image pulls fail.`,
        kubectlDiagnosticCmd: `kubectl describe pod ${name} -n ${ns}`,
        fixCommand: `kubectl set image pod/${name} ${container?.name || "app"}=nginx:1.25.0`,
        fixDescription: `Update container image to a valid registry image ('nginx:1.25.0').`,
        autoFix: (cluster) => {
          const target = cluster.pods.find((p) => p.metadata.name === name);
          if (target && target.spec.containers[0]) {
            target.spec.containers[0].image = "nginx:1.25.0";
            target.status.phase = "Running";
            target.status.containerStatuses = [
              {
                name: target.spec.containers[0].name,
                ready: true,
                restartCount: target.status.containerStatuses?.[0]?.restartCount || 0,
                image: "nginx:1.25.0",
                state: { running: { startedAt: new Date().toISOString() } },
              },
            ];
          }
          // Also fix parent deployment if it was spawned by one
          const dep = cluster.deployments.find((d) => d.spec.template.spec.containers[0]?.image.includes("nonexistent"));
          if (dep && dep.spec.template.spec.containers[0]) {
            dep.spec.template.spec.containers[0].image = "nginx:1.25.0";
          }
          reconcileCluster(cluster);
        },
      });
    }

    // CrashLoopBackOff
    if (phase === "CrashLoopBackOff" || phase === "Failed") {
      issues.push({
        id: `pod-crash-${name}`,
        severity: "critical",
        category: "workload",
        title: `CrashLoopBackOff: ${name}`,
        resourceKind: "Pod",
        resourceName: name,
        namespace: ns,
        symptom: `Container inside Pod '${name}' repeatedly crashes immediately after startup (Exit Code 1 or 137).`,
        rootCause: `The application process exited with a non-zero code. This is usually caused by missing runtime environment variables, unhandled application exceptions, or OOMKilled (exceeding memory limit).`,
        kubectlDiagnosticCmd: `kubectl logs ${name} --previous -n ${ns}`,
        fixCommand: `kubectl describe pod ${name} -n ${ns}`,
        fixDescription: `Inspect termination exit code and restart with valid configuration.`,
        autoFix: (cluster) => {
          const target = cluster.pods.find((p) => p.metadata.name === name);
          if (target) {
            target.status.phase = "Running";
            target.status.conditions = [{ type: "Ready", status: "True", lastTransitionTime: new Date().toISOString() }];
          }
          reconcileCluster(cluster);
        },
      });
    }

    // Pending Pod (no node or unschedulable)
    if (phase === "Pending" && !pod.spec.nodeName) {
      issues.push({
        id: `pod-pending-${name}`,
        severity: "warning",
        category: "workload",
        title: `Unscheduled Pending Pod: ${name}`,
        resourceKind: "Pod",
        resourceName: name,
        namespace: ns,
        symptom: `Pod '${name}' is stuck in Pending state and has not been assigned to any worker node.`,
        rootCause: `kube-scheduler could not find a suitable worker node matching resource requests, node selectors, or all worker nodes are tainted / cordoned.`,
        kubectlDiagnosticCmd: `kubectl get events --field-selector involvedObject.name=${name}`,
        fixCommand: `kubectl uncordon node-worker-1`,
        fixDescription: `Ensure worker nodes are uncordoned and have sufficient allocatable CPU & Memory.`,
        autoFix: (cluster) => {
          cluster.nodes.forEach((n) => {
            if (n.spec.unschedulable) n.spec.unschedulable = false;
          });
          const target = cluster.pods.find((p) => p.metadata.name === name);
          if (target) {
            target.spec.nodeName = "node-worker-1";
            target.status.phase = "Running";
          }
          reconcileCluster(cluster);
        },
      });
    }

    // Best practice: Single container without resource limits
    const c0 = pod.spec.containers[0];
    if (c0 && !c0.resources?.limits && phase === "Running") {
      issues.push({
        id: `pod-limit-${name}`,
        severity: "info",
        category: "best-practice",
        title: `Missing Resource Limits: ${name}`,
        resourceKind: "Pod",
        resourceName: name,
        namespace: ns,
        symptom: `Pod '${name}' has no CPU/Memory resource limits configured.`,
        rootCause: `Without resource limits, a rogue memory leak inside this container could starve other Pods sharing the same worker node (noisy neighbor problem).`,
        kubectlDiagnosticCmd: `kubectl get pod ${name} -o yaml`,
        fixCommand: `kubectl patch pod ${name} -p '{"spec":{"containers":[{"name":"${c0.name}","resources":{"limits":{"memory":"256Mi","cpu":"500m"}}}]}}'`,
        fixDescription: `Add memory limit (256Mi) and CPU limit (500m) to container spec.`,
        autoFix: (cluster) => {
          const target = cluster.pods.find((p) => p.metadata.name === name);
          if (target && target.spec.containers[0]) {
            target.spec.containers[0].resources = {
              limits: { cpu: "500m", memory: "256Mi" },
              requests: { cpu: "100m", memory: "128Mi" },
            };
          }
        },
      });
    }
  });

  // 2. Service Checks
  services.forEach((svc) => {
    const name = svc.metadata.name;
    const ns = svc.metadata.namespace || "default";

    if (name === "kubernetes") return; // skip internal system service

    const selector = svc.spec.selector || {};
    const matchingPods = pods.filter(
      (p) => matchLabels(p.metadata.labels, selector) && p.status.phase === "Running"
    );

    if (Object.keys(selector).length > 0 && matchingPods.length === 0) {
      const selectorText = Object.entries(selector)
        .map(([k, v]) => `${k}=${v}`)
        .join(", ");

      issues.push({
        id: `svc-no-endpoints-${name}`,
        severity: "critical",
        category: "networking",
        title: `Service Has 0 Endpoints: ${name}`,
        resourceKind: "Service",
        resourceName: name,
        namespace: ns,
        symptom: `Service '${name}' selector [${selectorText}] does not match any running Pods. Any traffic sent to this service will fail / timeout.`,
        rootCause: `Kubernetes Services route traffic purely based on label matching (spec.selector vs pod metadata.labels). A typo in the Service selector or Pod labels causes the Endpoints list to be completely empty.`,
        kubectlDiagnosticCmd: `kubectl get endpoints ${name} -n ${ns}`,
        fixCommand: `kubectl patch service ${name} -p '{"spec":{"selector":{"app":"${pods[0]?.metadata.labels?.app || "web-app"}"}}}'`,
        fixDescription: `Align Service selector to match active Pod labels.`,
        autoFix: (cluster) => {
          const targetSvc = cluster.services.find((s) => s.metadata.name === name);
          // Find the most likely matching pods
          const candidatePod = cluster.pods.find((p) => p.metadata.namespace === ns && p.metadata.labels?.app);
          if (targetSvc && candidatePod && candidatePod.metadata.labels) {
            targetSvc.spec.selector = { ...candidatePod.metadata.labels };
          } else if (targetSvc) {
            // Default align
            targetSvc.spec.selector = { app: "payment-backend" };
          }
          reconcileCluster(cluster);
        },
      });
    }
  });

  // 3. Deployment Single-Replica Warning
  deployments.forEach((dep) => {
    const name = dep.metadata.name;
    const ns = dep.metadata.namespace || "default";
    if (dep.spec.replicas === 1) {
      issues.push({
        id: `dep-single-rep-${name}`,
        severity: "info",
        category: "best-practice",
        title: `Single Replica Deployment: ${name}`,
        resourceKind: "Deployment",
        resourceName: name,
        namespace: ns,
        symptom: `Deployment '${name}' has only 1 replica running.`,
        rootCause: `In production environments, running with 1 replica provides no High Availability (HA). If the worker node dies or is upgraded, your app suffers downtime.`,
        kubectlDiagnosticCmd: `kubectl get deployment ${name} -n ${ns}`,
        fixCommand: `kubectl scale deployment ${name} --replicas=3 -n ${ns}`,
        fixDescription: `Scale deployment to at least 2 or 3 replicas for zero-downtime rollouts.`,
        autoFix: (cluster) => {
          const target = cluster.deployments.find((d) => d.metadata.name === name);
          if (target) {
            target.spec.replicas = 3;
          }
          reconcileCluster(cluster);
        },
      });
    }
  });

  // Calculate Health Score
  const criticalCount = issues.filter((i) => i.severity === "critical").length;
  const warningCount = issues.filter((i) => i.severity === "warning").length;
  const infoCount = issues.filter((i) => i.severity === "info").length;

  let healthScore = 100 - criticalCount * 30 - warningCount * 15 - infoCount * 5;
  if (healthScore < 0) healthScore = 0;

  return {
    timestamp: new Date().toLocaleTimeString(),
    totalIssues: issues.length,
    criticalCount,
    warningCount,
    infoCount,
    issues,
    healthScore,
  };
}
