import {
  ClusterState,
  CommandExecutionResult,
  YamlApplyResult,
  YamlDeleteResult,
  KubernetesEvent,
} from "./types";

export type StateListener = (state: ClusterState, latestEvent?: KubernetesEvent) => void;

export interface KubernetesProvider {
  getState(): ClusterState;
  executeCommand(command: string): Promise<CommandExecutionResult>;
  applyYaml(yamlContent: string): Promise<YamlApplyResult>;
  deleteYaml(yamlContent: string): Promise<YamlDeleteResult>;
  resetCluster(scope?: "namespace" | "chapter" | "all", namespace?: string): Promise<void>;
  loadScenario(scenarioId: string): Promise<void>;
  setCurrentNamespace(namespace: string): Promise<void>;
  subscribe(listener: StateListener): () => void;
}
