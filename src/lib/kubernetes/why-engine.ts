import { WhyExplanation, WhyExplanationStep, ResourceKind } from "./types";

export function generateWhyExplanation(
  command: string,
  verb: string,
  resourceType: string,
  resourceName?: string,
  extraContext?: {
    prevReplicas?: number;
    newReplicas?: number;
    image?: string;
    labels?: Record<string, string>;
    namespace?: string;
    endpointsFound?: number;
  }
): WhyExplanation {
  const steps: WhyExplanationStep[] = [];
  let summary = "";
  let takeaway = "";

  const cleanVerb = verb.toLowerCase();
  const cleanRes = resourceType.toLowerCase();

  if (cleanVerb === "create" || cleanVerb === "run" || cleanVerb === "apply" || cleanVerb === "expose") {
    if (cleanRes.includes("deploy")) {
      summary = `Created Deployment "${resourceName || "app"}" with replica management`;
      steps.push({
        stepNumber: 1,
        title: "API Server receives manifest",
        actor: "kube-apiserver",
        description: `kubectl sent a REST request to create Deployment "${resourceName}". The API server authenticated, authorized, and stored the desired state in etcd.`,
        highlightResource: { kind: "Deployment", name: resourceName || "" },
      });
      steps.push({
        stepNumber: 2,
        title: "Deployment Controller creates ReplicaSet",
        actor: "Deployment Controller",
        description: `The Deployment Controller detected the new Deployment specification and generated an underlying ReplicaSet to supervise Pod replicas.`,
        highlightResource: { kind: "ReplicaSet", name: `${resourceName}-rs` },
      });
      steps.push({
        stepNumber: 3,
        title: "ReplicaSet Controller creates Pods",
        actor: "ReplicaSet Controller",
        description: `The ReplicaSet Controller noticed 0 active Pods matching selector. It instantiated desired Pod templates in 'Pending' state.`,
        highlightResource: { kind: "Pod", name: `${resourceName}-pod` },
      });
      steps.push({
        stepNumber: 4,
        title: "Scheduler assigns Worker Nodes",
        actor: "kube-scheduler",
        description: `kube-scheduler evaluated node capacities and filter constraints, assigning each Pod to an optimal worker node.`,
      });
      steps.push({
        stepNumber: 5,
        title: "Kubelet pulls image and starts containers",
        actor: "kubelet",
        description: `The kubelet on each node instructed the container runtime (containerd) to pull '${extraContext?.image || "image"}' and transition the Pod to 'Running'.`,
      });
      takeaway = "Deployments don't manage Pods directly — they manage ReplicaSets, which in turn manage Pods. This enables declarative rollouts, scaling, and rollbacks.";
    } else if (cleanRes.includes("pod")) {
      summary = `Created individual Pod "${resourceName || "pod"}"`;
      steps.push({
        stepNumber: 1,
        title: "Pod spec submitted to Control Plane",
        actor: "kube-apiserver",
        description: `The Pod specification was validated and written to the etcd key-value store.`,
        highlightResource: { kind: "Pod", name: resourceName || "" },
      });
      steps.push({
        stepNumber: 2,
        title: "Scheduler places Pod on Node",
        actor: "kube-scheduler",
        description: `The scheduler selected an available worker node and set 'spec.nodeName'.`,
      });
      steps.push({
        stepNumber: 3,
        title: "Kubelet launches container",
        actor: "kubelet",
        description: `Node kubelet configured networking (Pod IP allocation), created container namespaces, and started execution.`,
      });
      takeaway = "Standalone Pods lack self-healing. If a standalone Pod crashes or its node dies, Kubernetes will NOT automatically recreate it without a Deployment or ReplicaSet.";
    } else if (cleanRes.includes("service") || cleanVerb === "expose") {
      summary = `Exposed workload via Service "${resourceName || "svc"}"`;
      steps.push({
        stepNumber: 1,
        title: "Service definition recorded",
        actor: "kube-apiserver",
        description: `Created Service object with selector matching label criteria. Allocated a stable virtual ClusterIP.`,
        highlightResource: { kind: "Service", name: resourceName || "" },
      });
      steps.push({
        stepNumber: 2,
        title: "Endpoint Controller scans matching Pods",
        actor: "Endpoint Controller",
        description: `The controller queried all Pods in namespace '${extraContext?.namespace || "default"}'. Found ${extraContext?.endpointsFound ?? "matching"} Pod(s) matching selector labels and populated the Endpoints object.`,
        highlightResource: { kind: "Endpoints", name: resourceName || "" },
      });
      steps.push({
        stepNumber: 3,
        title: "kube-proxy configures routing",
        actor: "kube-proxy",
        description: `kube-proxy on all cluster nodes updated iptables/IPVS rules to load-balance traffic from the Service ClusterIP to active Pod IPs.`,
      });
      takeaway = "Pods are ephemeral with changing dynamic IPs. Services provide stable DNS names and IP endpoints that automatically update as Pods scale or restart.";
    } else if (cleanRes.includes("configmap") || cleanRes.includes("secret")) {
      summary = `Stored configuration in ${cleanRes.includes("secret") ? "Secret" : "ConfigMap"} "${resourceName}"`;
      steps.push({
        stepNumber: 1,
        title: "Key-value data stored in Control Plane",
        actor: "kube-apiserver",
        description: `Object written to etcd. Pods can now mount this data as environment variables or volume files without rebuilding container images.`,
      });
      takeaway = "Decoupling application code from environment configuration follows the 12-factor app methodology and enables portable deployments.";
    }
  } else if (cleanVerb === "scale") {
    const prev = extraContext?.prevReplicas ?? 1;
    const next = extraContext?.newReplicas ?? 3;
    summary = `Scaled Deployment "${resourceName}" from ${prev} to ${next} replicas`;
    steps.push({
      stepNumber: 1,
      title: "Desired state updated in Deployment spec",
      actor: "kubectl / API Server",
      description: `Deployment 'spec.replicas' changed from ${prev} -> ${next}.`,
      highlightResource: { kind: "Deployment", name: resourceName || "" },
    });
    steps.push({
      stepNumber: 2,
      title: "ReplicaSet controller detects discrepancy",
      actor: "ReplicaSet Controller",
      description: `Reconciliation loop detected actual Pods (${prev}) ${next > prev ? "<" : ">"} desired Pods (${next}). Discrepancy delta: ${Math.abs(next - prev)}.`,
      highlightResource: { kind: "ReplicaSet", name: `${resourceName}-rs` },
    });
    steps.push({
      stepNumber: 3,
      title: next > prev ? "Created additional Pods" : "Terminated excess Pods",
      actor: next > prev ? "kube-scheduler & kubelet" : "kubelet",
      description: next > prev
        ? `Scheduled ${next - prev} new Pod(s), allocated virtual IPs, and started containers.`
        : `Sent SIGTERM to ${prev - next} Pod(s), allowed graceful termination, and cleaned up endpoints.`,
    });
    steps.push({
      stepNumber: 4,
      title: "Endpoint Controller synchronizes traffic",
      actor: "Endpoint Controller",
      description: `Updated matching Service Endpoints so that incoming requests are distributed across all ${next} active Pods.`,
    });
    takeaway = "Kubernetes is a declarative reconciliation loop: you declare desired state (replicas: 5), and controllers continuously work to match actual state to desired state.";
  } else if (cleanVerb === "delete") {
    summary = `Deleted ${resourceType} "${resourceName}"`;
    steps.push({
      stepNumber: 1,
      title: "Deletion timestamp set",
      actor: "kube-apiserver",
      description: `Marked resource for deletion. Finalizers and cascading deletion policies were initiated.`,
    });
    steps.push({
      stepNumber: 2,
      title: "Cascading controller cleanup",
      actor: "Kubernetes Controllers",
      description: `Controllers detached associated endpoints, unmounted volumes, terminated containers gracefully, and removed resources from etcd.`,
    });
    takeaway = "When you delete a Deployment, Kubernetes automatically performs cascading deletion to remove its owned ReplicaSets and Pods.";
  } else if (cleanVerb === "rollout") {
    summary = `Managed rollout lifecycle for "${resourceName}"`;
    steps.push({
      stepNumber: 1,
      title: "Rollout Controller inspected revision history",
      actor: "Deployment Controller",
      description: `The Deployment controller checked template hashes across historical ReplicaSets and initiated rolling replacement.`,
      highlightResource: { kind: "Deployment", name: resourceName || "" },
    });
    takeaway = "Rollouts allow zero-downtime updates by spinning up new version Pods and verifying readiness before draining old version Pods.";
  } else {
    summary = `Executed "kubectl ${verb} ${resourceType} ${resourceName || ""}"`;
    steps.push({
      stepNumber: 1,
      title: "API query processed",
      actor: "kube-apiserver",
      description: `Queried the cluster state for '${resourceType}' matching requested namespace and filters.`,
    });
    takeaway = "kubectl is a REST client that communicates with the kube-apiserver to inspect and manipulate cluster objects.";
  }

  return {
    command,
    summary,
    steps,
    takeaway,
  };
}
