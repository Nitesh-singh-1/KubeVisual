import yaml from "js-yaml";
import {
  ClusterState,
  YamlApplyResult,
  YamlDeleteResult,
  K8sPod,
  K8sDeployment,
  K8sService,
  K8sConfigMap,
  K8sSecret,
  K8sNamespace,
  K8sPersistentVolume,
  K8sPersistentVolumeClaim,
} from "./types";
import { generateId } from "../utils";
import { reconcileCluster } from "./reconciler";

export function exportResourceToYaml(resource: unknown): string {
  try {
    return yaml.dump(resource, {
      indent: 2,
      noArrayIndent: false,
      skipInvalid: true,
    });
  } catch (err) {
    return `# Error serializing resource to YAML: ${String(err)}`;
  }
}

export function parseAndApplyYaml(
  yamlContent: string,
  state: ClusterState,
  targetNamespace?: string
): { state: ClusterState; result: YamlApplyResult } {
  try {
    const docs = yaml.loadAll(yamlContent) as Array<Record<string, any>>;
    const validDocs = docs.filter((d) => d && typeof d === "object" && d.kind);

    if (validDocs.length === 0) {
      return {
        state,
        result: {
          success: false,
          message: "No valid Kubernetes manifests found in YAML.",
          createdOrUpdated: [],
          error: "Empty or invalid YAML document",
        },
      };
    }

    const createdOrUpdated: YamlApplyResult["createdOrUpdated"] = [];
    const now = new Date().toISOString();

    for (const doc of validDocs) {
      const kind = doc.kind;
      const metadata = doc.metadata || {};
      const name = metadata.name;
      const ns = metadata.namespace || targetNamespace || state.currentNamespace || "default";

      if (!name) {
        return {
          state,
          result: {
            success: false,
            message: `Resource of kind "${kind}" is missing metadata.name`,
            createdOrUpdated,
            error: "Validation failed: metadata.name is required",
          },
        };
      }

      // Ensure target namespace exists
      if (!state.namespaces.some((n) => n.metadata.name === ns)) {
        state.namespaces.push({
          apiVersion: "v1",
          kind: "Namespace",
          metadata: { name: ns, uid: generateId("ns"), creationTimestamp: now },
          status: { phase: "Active" },
        });
      }

      if (kind === "Pod") {
        const existingIdx = state.pods.findIndex(
          (p) => p.metadata.name === name && (p.metadata.namespace || "default") === ns
        );
        const podObj: K8sPod = {
          apiVersion: doc.apiVersion || "v1",
          kind: "Pod",
          metadata: {
            name,
            namespace: ns,
            uid: existingIdx !== -1 ? state.pods[existingIdx].metadata.uid : generateId("pod"),
            creationTimestamp: existingIdx !== -1 ? state.pods[existingIdx].metadata.creationTimestamp : now,
            labels: metadata.labels || {},
            annotations: metadata.annotations,
          },
          spec: doc.spec || { containers: [] },
          status: {
            phase: "Pending",
            restartCount: 0,
            conditions: [
              { type: "PodScheduled", status: "False" },
              { type: "ContainersReady", status: "False" },
              { type: "Ready", status: "False" },
            ],
            containerStatuses: (doc.spec?.containers || []).map((c: any) => ({
              name: c.name,
              ready: false,
              restartCount: 0,
              image: c.image,
              state: { waiting: { reason: "ContainerCreating", message: "Creating container" } },
            })),
          },
        };

        if (existingIdx !== -1) {
          state.pods[existingIdx] = podObj;
          createdOrUpdated.push({ kind: "Pod", name, namespace: ns, action: "configured" });
        } else {
          state.pods.push(podObj);
          createdOrUpdated.push({ kind: "Pod", name, namespace: ns, action: "created" });
        }
      } else if (kind === "Deployment") {
        const existingIdx = state.deployments.findIndex(
          (d) => d.metadata.name === name && (d.metadata.namespace || "default") === ns
        );
        const deployObj: K8sDeployment = {
          apiVersion: doc.apiVersion || "apps/v1",
          kind: "Deployment",
          metadata: {
            name,
            namespace: ns,
            uid: existingIdx !== -1 ? state.deployments[existingIdx].metadata.uid : generateId("deploy"),
            creationTimestamp: existingIdx !== -1 ? state.deployments[existingIdx].metadata.creationTimestamp : now,
            labels: metadata.labels || {},
            annotations: metadata.annotations,
          },
          spec: doc.spec || {
            replicas: 1,
            selector: { matchLabels: {} },
            template: { metadata: { labels: {} }, spec: { containers: [] } },
          },
          status: {
            replicas: 0,
            readyReplicas: 0,
            updatedReplicas: 0,
            availableReplicas: 0,
          },
        };

        if (existingIdx !== -1) {
          state.deployments[existingIdx] = deployObj;
          createdOrUpdated.push({ kind: "Deployment", name, namespace: ns, action: "configured" });
        } else {
          state.deployments.push(deployObj);
          createdOrUpdated.push({ kind: "Deployment", name, namespace: ns, action: "created" });
        }
      } else if (kind === "Service") {
        const existingIdx = state.services.findIndex(
          (s) => s.metadata.name === name && (s.metadata.namespace || "default") === ns
        );
        const svcObj: K8sService = {
          apiVersion: doc.apiVersion || "v1",
          kind: "Service",
          metadata: {
            name,
            namespace: ns,
            uid: existingIdx !== -1 ? state.services[existingIdx].metadata.uid : generateId("svc"),
            creationTimestamp: existingIdx !== -1 ? state.services[existingIdx].metadata.creationTimestamp : now,
            labels: metadata.labels || {},
            annotations: metadata.annotations,
          },
          spec: {
            type: doc.spec?.type || "ClusterIP",
            selector: doc.spec?.selector,
            ports: doc.spec?.ports || [{ port: 80, targetPort: 80 }],
            clusterIP: doc.spec?.clusterIP || `10.96.${Math.floor(Math.random() * 200 + 1)}.${Math.floor(Math.random() * 250 + 1)}`,
          },
          status: {},
        };

        if (existingIdx !== -1) {
          state.services[existingIdx] = svcObj;
          createdOrUpdated.push({ kind: "Service", name, namespace: ns, action: "configured" });
        } else {
          state.services.push(svcObj);
          createdOrUpdated.push({ kind: "Service", name, namespace: ns, action: "created" });
        }
      } else if (kind === "ConfigMap") {
        const existingIdx = state.configMaps.findIndex(
          (c) => c.metadata.name === name && (c.metadata.namespace || "default") === ns
        );
        const cmObj: K8sConfigMap = {
          apiVersion: "v1",
          kind: "ConfigMap",
          metadata: {
            name,
            namespace: ns,
            uid: generateId("cm"),
            creationTimestamp: now,
            labels: metadata.labels,
          },
          data: doc.data || {},
        };
        if (existingIdx !== -1) {
          state.configMaps[existingIdx] = cmObj;
          createdOrUpdated.push({ kind: "ConfigMap", name, namespace: ns, action: "configured" });
        } else {
          state.configMaps.push(cmObj);
          createdOrUpdated.push({ kind: "ConfigMap", name, namespace: ns, action: "created" });
        }
      } else if (kind === "Secret") {
        const existingIdx = state.secrets.findIndex(
          (s) => s.metadata.name === name && (s.metadata.namespace || "default") === ns
        );
        const secObj: K8sSecret = {
          apiVersion: "v1",
          kind: "Secret",
          metadata: {
            name,
            namespace: ns,
            uid: generateId("sec"),
            creationTimestamp: now,
            labels: metadata.labels,
          },
          type: doc.type || "Opaque",
          data: doc.data || {},
        };
        if (existingIdx !== -1) {
          state.secrets[existingIdx] = secObj;
          createdOrUpdated.push({ kind: "Secret", name, namespace: ns, action: "configured" });
        } else {
          state.secrets.push(secObj);
          createdOrUpdated.push({ kind: "Secret", name, namespace: ns, action: "created" });
        }
      } else if (kind === "Namespace") {
        const existingIdx = state.namespaces.findIndex((n) => n.metadata.name === name);
        if (existingIdx === -1) {
          state.namespaces.push({
            apiVersion: "v1",
            kind: "Namespace",
            metadata: { name, uid: generateId("ns"), creationTimestamp: now },
            status: { phase: "Active" },
          });
          createdOrUpdated.push({ kind: "Namespace", name, namespace: name, action: "created" });
        } else {
          createdOrUpdated.push({ kind: "Namespace", name, namespace: name, action: "unchanged" });
        }
      }
    }

    // Trigger reconciliation
    reconcileCluster(state);

    const message = createdOrUpdated
      .map((item) => `${item.kind.toLowerCase()}/${item.name} ${item.action}`)
      .join("\n");

    return {
      state,
      result: {
        success: true,
        message,
        createdOrUpdated,
      },
    };
  } catch (err) {
    return {
      state,
      result: {
        success: false,
        message: `YAML parsing error: ${(err as Error).message}`,
        createdOrUpdated: [],
        error: (err as Error).message,
      },
    };
  }
}
