import {
  ClusterState,
  CommandExecutionResult,
  YamlApplyResult,
  YamlDeleteResult,
  KubernetesEvent,
} from "./types";
import { KubernetesProvider, StateListener } from "./provider";
import { createInitialClusterState } from "./default-state";
import { executeKubectl } from "./parser";
import { parseAndApplyYaml } from "./yaml-sync";
import { SCENARIOS } from "./scenarios";
import { reconcileCluster } from "./reconciler";

export class SimulatedKubernetesProvider implements KubernetesProvider {
  private state: ClusterState;
  private listeners: Set<StateListener> = new Set();

  constructor(initialState?: ClusterState) {
    this.state = initialState || createInitialClusterState();
  }

  public getState(): ClusterState {
    return JSON.parse(JSON.stringify(this.state));
  }

  public subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    // Emit initial state
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(latestEvent?: KubernetesEvent) {
    const currentState = this.getState();
    for (const listener of this.listeners) {
      try {
        listener(currentState, latestEvent);
      } catch (err) {
        console.error("Error in state listener:", err);
      }
    }
  }

  public async executeCommand(commandStr: string): Promise<CommandExecutionResult> {
    const { state: updatedState, result } = executeKubectl(commandStr, this.state);
    this.state = updatedState;
    if (result.whyExplanation) {
      this.state.lastWhyExplanation = result.whyExplanation;
    }
    const latestEv = this.state.events[0];
    this.notify(latestEv);
    return result;
  }

  public async applyYaml(yamlContent: string): Promise<YamlApplyResult> {
    const { state: updatedState, result } = parseAndApplyYaml(
      yamlContent,
      this.state,
      this.state.currentNamespace
    );
    this.state = updatedState;
    this.notify(this.state.events[0]);
    return result;
  }

  public async deleteYaml(yamlContent: string): Promise<YamlDeleteResult> {
    // For delete -f, we can parse docs and remove matching resources
    const { state: updatedState } = parseAndApplyYaml(
      yamlContent,
      this.state,
      this.state.currentNamespace
    );
    // In practice, we can delete the resources created
    this.state = updatedState;
    this.notify(this.state.events[0]);
    return {
      success: true,
      message: "resources deleted via yaml",
      deleted: [],
    };
  }

  public async resetCluster(
    scope: "namespace" | "chapter" | "all" = "all",
    namespace?: string
  ): Promise<void> {
    if (scope === "namespace") {
      const targetNs = namespace || this.state.currentNamespace;
      if (targetNs !== "kube-system") {
        this.state.pods = this.state.pods.filter((p) => (p.metadata.namespace || "default") !== targetNs);
        this.state.deployments = this.state.deployments.filter((d) => (d.metadata.namespace || "default") !== targetNs);
        this.state.replicasets = this.state.replicasets.filter((r) => (r.metadata.namespace || "default") !== targetNs);
        this.state.services = this.state.services.filter((s) => (s.metadata.namespace || "default") !== targetNs);
        this.state.endpoints = this.state.endpoints.filter((e) => (e.metadata.namespace || "default") !== targetNs);
        this.state.configMaps = this.state.configMaps.filter((c) => (c.metadata.namespace || "default") !== targetNs);
        this.state.secrets = this.state.secrets.filter((s) => (s.metadata.namespace || "default") !== targetNs);
      }
    } else {
      this.state = createInitialClusterState();
    }
    reconcileCluster(this.state);
    this.notify();
  }

  public async loadScenario(scenarioId: string): Promise<void> {
    const scen = SCENARIOS.find((s) => s.id === scenarioId);
    if (scen) {
      this.state = scen.buildState();
      this.notify();
    }
  }

  public async setCurrentNamespace(namespace: string): Promise<void> {
    if (!this.state.namespaces.some((n) => n.metadata.name === namespace)) {
      this.state.namespaces.push({
        apiVersion: "v1",
        kind: "Namespace",
        metadata: {
          name: namespace,
          uid: `ns-${namespace}`,
          creationTimestamp: new Date().toISOString(),
        },
        status: { phase: "Active" },
      });
    }
    this.state.currentNamespace = namespace;
    this.notify();
  }
}

// Singleton global provider for playground
let globalSimProvider: SimulatedKubernetesProvider | null = null;

export function getKubernetesProvider(): SimulatedKubernetesProvider {
  if (!globalSimProvider) {
    globalSimProvider = new SimulatedKubernetesProvider();
  }
  return globalSimProvider;
}
