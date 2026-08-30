import {
  ClusterState,
  K8sDeployment,
  K8sReplicaSet,
  K8sPod,
  K8sEndpoints,
  KubernetesEvent,
} from "./types";
import { generateId } from "../utils";

let podIpCounter = 15;

function allocatePodIp(nodeName: string): string {
  podIpCounter++;
  const subnet = nodeName.includes("worker-2") ? "2" : "1";
  return `10.244.${subnet}.${podIpCounter % 250 + 2}`;
}

export function matchLabels(
  targetLabels?: Record<string, string>,
  selector?: Record<string, string>
): boolean {
  if (!selector || Object.keys(selector).length === 0) return false;
  if (!targetLabels) return false;
  for (const [key, value] of Object.entries(selector)) {
    if (targetLabels[key] !== value) return false;
  }
  return true;
}

export function reconcileCluster(state: ClusterState): { state: ClusterState; newEvents: KubernetesEvent[] } {
  const newEvents: KubernetesEvent[] = [];
  const now = new Date().toISOString();

  // 1. Reconcile Deployments -> ReplicaSets
  for (const deploy of state.deployments) {
    const ns = deploy.metadata.namespace || "default";
    let rs = state.replicasets.find(
      (r) => (r.metadata.namespace || "default") === ns &&
        (r.metadata.ownerReferences?.some((o) => o.name === deploy.metadata.name) ||
          r.metadata.name.startsWith(`${deploy.metadata.name}-`))
    );

    if (!rs) {
      // Create ReplicaSet for deployment
      const rsName = `${deploy.metadata.name}-${Math.random().toString(36).substring(2, 7)}`;
      rs = {
        apiVersion: "apps/v1",
        kind: "ReplicaSet",
        metadata: {
          name: rsName,
          namespace: ns,
          uid: generateId("rs"),
          creationTimestamp: now,
          labels: { ...deploy.metadata.labels, "app.kubernetes.io/managed-by": "Deployment" },
          ownerReferences: [
            {
              apiVersion: "apps/v1",
              kind: "Deployment",
              name: deploy.metadata.name,
              uid: deploy.metadata.uid,
            },
          ],
        },
        spec: {
          replicas: deploy.spec.replicas,
          selector: deploy.spec.selector,
          template: deploy.spec.template,
        },
        status: {
          replicas: 0,
          readyReplicas: 0,
          availableReplicas: 0,
        },
      };
      state.replicasets.push(rs);
      newEvents.push({
        id: generateId("ev"),
        timestamp: now,
        type: "Normal",
        reason: "ScalingReplicaSet",
        object: { kind: "Deployment", name: deploy.metadata.name, namespace: ns },
        message: `Scaled up replica set ${rsName} to ${deploy.spec.replicas}`,
      });
    } else {
      // Update existing ReplicaSet desired replicas
      if (rs.spec.replicas !== deploy.spec.replicas) {
        rs.spec.replicas = deploy.spec.replicas;
        newEvents.push({
          id: generateId("ev"),
          timestamp: now,
          type: "Normal",
          reason: "ScalingReplicaSet",
          object: { kind: "Deployment", name: deploy.metadata.name, namespace: ns },
          message: `Scaled replica set ${rs.metadata.name} to ${deploy.spec.replicas}`,
        });
      }
    }
  }

  // 2. Reconcile ReplicaSets -> Pods
  for (const rs of state.replicasets) {
    const ns = rs.metadata.namespace || "default";
    const matchingPods = state.pods.filter(
      (p) => (p.metadata.namespace || "default") === ns &&
        matchLabels(p.metadata.labels, rs.spec.selector?.matchLabels)
    );

    const desiredCount = rs.spec.replicas ?? 1;
    const currentCount = matchingPods.length;

    if (currentCount < desiredCount) {
      // Create missing pods
      const needed = desiredCount - currentCount;
      for (let i = 0; i < needed; i++) {
        const podSuffix = Math.random().toString(36).substring(2, 7);
        const podName = `${rs.metadata.name}-${podSuffix}`;
        const newPod: K8sPod = {
          apiVersion: "v1",
          kind: "Pod",
          metadata: {
            name: podName,
            namespace: ns,
            uid: generateId("pod"),
            creationTimestamp: now,
            labels: { ...rs.spec.template.metadata.labels },
            annotations: { ...rs.spec.template.metadata.annotations },
          },
          spec: {
            containers: JSON.parse(JSON.stringify(rs.spec.template.spec.containers || [])),
            restartPolicy: rs.spec.template.spec.restartPolicy || "Always",
            volumes: rs.spec.template.spec.volumes,
          },
          status: {
            phase: "Pending",
            restartCount: 0,
            conditions: [
              { type: "PodScheduled", status: "False" },
              { type: "ContainersReady", status: "False" },
              { type: "Ready", status: "False" },
            ],
            containerStatuses: (rs.spec.template.spec.containers || []).map((c) => ({
              name: c.name,
              ready: false,
              restartCount: 0,
              image: c.image,
              state: { waiting: { reason: "ContainerCreating", message: "Container is creating" } },
            })),
          },
          logs: [
            `[${now}] Initializing container...`,
            `[${now}] Starting application process...`,
            `[${now}] Application ready and listening.`,
          ],
        };
        state.pods.push(newPod);
        newEvents.push({
          id: generateId("ev"),
          timestamp: now,
          type: "Normal",
          reason: "SuccessfulCreate",
          object: { kind: "ReplicaSet", name: rs.metadata.name, namespace: ns },
          message: `Created pod: ${podName}`,
        });
      }
    } else if (currentCount > desiredCount) {
      // Remove excess pods
      const excess = currentCount - desiredCount;
      for (let i = 0; i < excess; i++) {
        const podToDelete = matchingPods[matchingPods.length - 1 - i];
        if (podToDelete) {
          const idx = state.pods.findIndex((p) => p.metadata.uid === podToDelete.metadata.uid);
          if (idx !== -1) {
            state.pods.splice(idx, 1);
            newEvents.push({
              id: generateId("ev"),
              timestamp: now,
              type: "Normal",
              reason: "SuccessfulDelete",
              object: { kind: "ReplicaSet", name: rs.metadata.name, namespace: ns },
              message: `Deleted pod: ${podToDelete.metadata.name}`,
            });
          }
        }
      }
    }
  }

  // 3. Scheduler: Assign Pending Pods to Worker Nodes
  const workerNodes = state.nodes.filter((n) => n.status.role === "worker");
  let workerIdx = 0;

  for (const pod of state.pods) {
    if (pod.status.phase === "Pending" && !pod.spec.nodeName && workerNodes.length > 0) {
      const selectedNode = workerNodes[workerIdx % workerNodes.length];
      workerIdx++;
      pod.spec.nodeName = selectedNode.metadata.name;
      pod.status.hostIP = selectedNode.status.internalIP;
      pod.status.podIP = allocatePodIp(selectedNode.metadata.name);
      pod.status.startTime = now;

      // Update condition
      const schedCond = pod.status.conditions.find((c) => c.type === "PodScheduled");
      if (schedCond) schedCond.status = "True";

      newEvents.push({
        id: generateId("ev"),
        timestamp: now,
        type: "Normal",
        reason: "Scheduled",
        object: { kind: "Pod", name: pod.metadata.name, namespace: pod.metadata.namespace },
        message: `Successfully assigned ${pod.metadata.name} to ${selectedNode.metadata.name}`,
      });
    }
  }

  // 4. Kubelet: Transition Pod Lifecycle & Probes / Image Check
  for (const pod of state.pods) {
    if (pod.status.phase === "Pending" && pod.spec.nodeName) {
      // Check container image validity
      const mainContainer = pod.spec.containers[0];
      const image = mainContainer?.image?.toLowerCase() || "";

      if (image.includes("nonexistent") || image.includes("invalid") || image.includes("missing")) {
        pod.status.phase = "ImagePullBackOff";
        if (pod.status.containerStatuses[0]) {
          pod.status.containerStatuses[0].state = {
            waiting: {
              reason: "ImagePullBackOff",
              message: `Back-off pulling image "${mainContainer.image}"`,
            },
          };
        }
        newEvents.push({
          id: generateId("ev"),
          timestamp: now,
          type: "Warning",
          reason: "Failed",
          object: { kind: "Pod", name: pod.metadata.name, namespace: pod.metadata.namespace },
          message: `Failed to pull image "${mainContainer.image}": rpc error: code = NotFound`,
        });
      } else if (image.includes("crash") || image.includes("error")) {
        pod.status.phase = "CrashLoopBackOff";
        pod.status.restartCount += 1;
        if (pod.status.containerStatuses[0]) {
          pod.status.containerStatuses[0].restartCount += 1;
          pod.status.containerStatuses[0].state = {
            waiting: {
              reason: "CrashLoopBackOff",
              message: `back-off 10s restarting failed container`,
            },
          };
        }
        newEvents.push({
          id: generateId("ev"),
          timestamp: now,
          type: "Warning",
          reason: "BackOff",
          object: { kind: "Pod", name: pod.metadata.name, namespace: pod.metadata.namespace },
          message: `Back-off restarting failed container in pod ${pod.metadata.name}`,
        });
      } else {
        // Normal running
        pod.status.phase = "Running";
        pod.status.conditions.forEach((c) => {
          c.status = "True";
        });
        pod.status.containerStatuses.forEach((cs) => {
          cs.ready = true;
          cs.state = { running: { startedAt: now } };
        });
        newEvents.push({
          id: generateId("ev"),
          timestamp: now,
          type: "Normal",
          reason: "Started",
          object: { kind: "Pod", name: pod.metadata.name, namespace: pod.metadata.namespace },
          message: `Started container ${mainContainer?.name || "app"}`,
        });
      }
    }
  }

  // 5. Update ReplicaSet and Deployment Status Counts
  for (const rs of state.replicasets) {
    const ns = rs.metadata.namespace || "default";
    const pods = state.pods.filter(
      (p) => (p.metadata.namespace || "default") === ns &&
        matchLabels(p.metadata.labels, rs.spec.selector?.matchLabels)
    );
    rs.status.replicas = pods.length;
    rs.status.readyReplicas = pods.filter((p) => p.status.phase === "Running").length;
    rs.status.availableReplicas = rs.status.readyReplicas;
  }

  for (const dep of state.deployments) {
    const ns = dep.metadata.namespace || "default";
    const pods = state.pods.filter(
      (p) => (p.metadata.namespace || "default") === ns &&
        matchLabels(p.metadata.labels, dep.spec.selector?.matchLabels)
    );
    dep.status.replicas = pods.length;
    dep.status.readyReplicas = pods.filter((p) => p.status.phase === "Running").length;
    dep.status.updatedReplicas = pods.length;
    dep.status.availableReplicas = dep.status.readyReplicas;
  }

  // 6. Reconcile Services -> Endpoints
  for (const svc of state.services) {
    const ns = svc.metadata.namespace || "default";
    let ep = state.endpoints.find(
      (e) => (e.metadata.namespace || "default") === ns && e.metadata.name === svc.metadata.name
    );

    if (!ep) {
      ep = {
        apiVersion: "v1",
        kind: "Endpoints",
        metadata: {
          name: svc.metadata.name,
          namespace: ns,
          uid: generateId("ep"),
          creationTimestamp: now,
        },
        subsets: [],
      };
      state.endpoints.push(ep);
    }

    if (svc.spec.selector && Object.keys(svc.spec.selector).length > 0) {
      const matchingPods = state.pods.filter(
        (p) => (p.metadata.namespace || "default") === ns &&
          p.status.phase === "Running" &&
          p.status.podIP &&
          matchLabels(p.metadata.labels, svc.spec.selector)
      );

      const ports = svc.spec.ports.map((p) => ({
        name: p.name,
        port: typeof p.targetPort === "number" ? p.targetPort : p.port,
        protocol: p.protocol || "TCP",
      }));

      if (matchingPods.length > 0) {
        ep.subsets = [
          {
            addresses: matchingPods.map((p) => ({
              ip: p.status.podIP!,
              targetRef: {
                kind: "Pod",
                name: p.metadata.name,
                namespace: ns,
              },
            })),
            ports,
          },
        ];
      } else {
        ep.subsets = [];
      }
    }
  }

  // Append new events to cluster state
  state.events = [...newEvents, ...state.events].slice(0, 100);

  return { state, newEvents };
}
