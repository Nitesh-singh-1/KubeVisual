export type ResourceKind =
  | "Node"
  | "Namespace"
  | "Pod"
  | "Deployment"
  | "ReplicaSet"
  | "Service"
  | "Endpoints"
  | "ConfigMap"
  | "Secret"
  | "PersistentVolume"
  | "PersistentVolumeClaim"
  | "Job"
  | "CronJob"
  | "Ingress"
  | "ServiceAccount"
  | "Role"
  | "RoleBinding";

export interface ObjectMetadata {
  name: string;
  namespace?: string;
  uid: string;
  creationTimestamp: string;
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
  generation?: number;
}

export interface NodeCondition {
  type: "Ready" | "MemoryPressure" | "DiskPressure" | "PIDPressure" | "NetworkUnavailable";
  status: "True" | "False" | "Unknown";
  reason?: string;
  message?: string;
}

export interface K8sNode {
  apiVersion: "v1";
  kind: "Node";
  metadata: ObjectMetadata;
  spec: {
    podCIDR?: string;
    unschedulable?: boolean;
  };
  status: {
    capacity: {
      cpu: string;
      memory: string;
      pods: string;
    };
    allocatable: {
      cpu: string;
      memory: string;
      pods: string;
    };
    conditions: NodeCondition[];
    nodeInfo: {
      kubeletVersion: string;
      osImage: string;
      architecture: string;
    };
    role: "control-plane" | "worker";
    internalIP: string;
  };
}

export interface K8sNamespace {
  apiVersion: "v1";
  kind: "Namespace";
  metadata: ObjectMetadata;
  status: {
    phase: "Active" | "Terminating";
  };
}

export interface ContainerPort {
  name?: string;
  containerPort: number;
  protocol?: "TCP" | "UDP";
}

export interface EnvVar {
  name: string;
  value?: string;
  valueFrom?: {
    configMapKeyRef?: {
      name: string;
      key: string;
    };
    secretKeyRef?: {
      name: string;
      key: string;
    };
  };
}

export interface VolumeMount {
  name: string;
  mountPath: string;
  readOnly?: boolean;
}

export interface Probe {
  httpGet?: {
    path: string;
    port: number | string;
  };
  exec?: {
    command: string[];
  };
  tcpSocket?: {
    port: number | string;
  };
  initialDelaySeconds?: number;
  periodSeconds?: number;
  timeoutSeconds?: number;
  failureThreshold?: number;
}

export interface ContainerSpec {
  name: string;
  image: string;
  command?: string[];
  args?: string[];
  ports?: ContainerPort[];
  env?: EnvVar[];
  resources?: {
    requests?: {
      cpu?: string;
      memory?: string;
    };
    limits?: {
      cpu?: string;
      memory?: string;
    };
  };
  volumeMounts?: VolumeMount[];
  livenessProbe?: Probe;
  readinessProbe?: Probe;
  startupProbe?: Probe;
}

export interface ContainerStatus {
  name: string;
  ready: boolean;
  restartCount: number;
  image: string;
  state: {
    running?: { startedAt: string };
    waiting?: { reason: string; message: string };
    terminated?: { exitCode: number; reason: string; finishedAt: string };
  };
}

export type PodPhase =
  | "Pending"
  | "ContainerCreating"
  | "Running"
  | "Succeeded"
  | "Failed"
  | "CrashLoopBackOff"
  | "ImagePullBackOff"
  | "Terminating";

export interface PodCondition {
  type: "Initialized" | "Ready" | "ContainersReady" | "PodScheduled";
  status: "True" | "False" | "Unknown";
  lastTransitionTime?: string;
  reason?: string;
  message?: string;
}

export interface PodVolume {
  name: string;
  emptyDir?: Record<string, unknown>;
  configMap?: { name: string };
  secret?: { secretName: string };
  persistentVolumeClaim?: { claimName: string };
}

export interface K8sPod {
  apiVersion: "v1";
  kind: "Pod";
  metadata: ObjectMetadata;
  spec: {
    containers: ContainerSpec[];
    restartPolicy?: "Always" | "OnFailure" | "Never";
    nodeName?: string;
    nodeSelector?: Record<string, string>;
    volumes?: PodVolume[];
  };
  status: {
    phase: PodPhase;
    podIP?: string;
    hostIP?: string;
    startTime?: string;
    conditions: PodCondition[];
    containerStatuses: ContainerStatus[];
    restartCount: number;
  };
  // Simulated logs
  logs?: string[];
}

export interface PodTemplateSpec {
  metadata: {
    labels: Record<string, string>;
    annotations?: Record<string, string>;
  };
  spec: {
    containers: ContainerSpec[];
    restartPolicy?: "Always" | "OnFailure" | "Never";
    volumes?: PodVolume[];
  };
}

export interface K8sReplicaSet {
  apiVersion: "apps/v1";
  kind: "ReplicaSet";
  metadata: ObjectMetadata & {
    ownerReferences?: Array<{
      apiVersion: string;
      kind: string;
      name: string;
      uid: string;
    }>;
  };
  spec: {
    replicas: number;
    selector: {
      matchLabels: Record<string, string>;
    };
    template: PodTemplateSpec;
  };
  status: {
    replicas: number;
    readyReplicas: number;
    availableReplicas: number;
  };
}

export interface K8sDeployment {
  apiVersion: "apps/v1";
  kind: "Deployment";
  metadata: ObjectMetadata;
  spec: {
    replicas: number;
    selector: {
      matchLabels: Record<string, string>;
    };
    template: PodTemplateSpec;
    strategy?: {
      type: "RollingUpdate" | "Recreate";
      rollingUpdate?: {
        maxUnavailable?: string | number;
        maxSurge?: string | number;
      };
    };
  };
  status: {
    replicas: number;
    readyReplicas: number;
    updatedReplicas: number;
    availableReplicas: number;
    conditions?: Array<{
      type: "Available" | "Progressing" | "ReplicaFailure";
      status: "True" | "False";
      reason?: string;
      message?: string;
    }>;
  };
  revisionHistory?: Array<{
    revision: number;
    template: PodTemplateSpec;
    createdAt: string;
  }>;
}

export interface ServicePort {
  name?: string;
  protocol?: "TCP" | "UDP";
  port: number;
  targetPort?: number | string;
  nodePort?: number;
}

export interface K8sService {
  apiVersion: "v1";
  kind: "Service";
  metadata: ObjectMetadata;
  spec: {
    type: "ClusterIP" | "NodePort" | "LoadBalancer" | "ExternalName";
    selector?: Record<string, string>;
    ports: ServicePort[];
    clusterIP?: string;
  };
  status: {
    loadBalancer?: {
      ingress?: Array<{ ip?: string; hostname?: string }>;
    };
  };
}

export interface K8sEndpoints {
  apiVersion: "v1";
  kind: "Endpoints";
  metadata: ObjectMetadata;
  subsets: Array<{
    addresses: Array<{
      ip: string;
      targetRef?: {
        kind: "Pod";
        name: string;
        namespace: string;
      };
    }>;
    ports: Array<{
      name?: string;
      port: number;
      protocol?: string;
    }>;
  }>;
}

export interface K8sConfigMap {
  apiVersion: "v1";
  kind: "ConfigMap";
  metadata: ObjectMetadata;
  data?: Record<string, string>;
}

export interface K8sSecret {
  apiVersion: "v1";
  kind: "Secret";
  metadata: ObjectMetadata;
  type?: string;
  data?: Record<string, string>; // base64 encoded strings
  stringData?: Record<string, string>; // plain text for creation
}

export interface K8sPersistentVolume {
  apiVersion: "v1";
  kind: "PersistentVolume";
  metadata: ObjectMetadata;
  spec: {
    capacity: {
      storage: string;
    };
    accessModes: Array<"ReadWriteOnce" | "ReadOnlyMany" | "ReadWriteMany">;
    persistentVolumeReclaimPolicy?: "Retain" | "Recycle" | "Delete";
    storageClassName?: string;
    hostPath?: { path: string };
  };
  status: {
    phase: "Available" | "Bound" | "Released" | "Failed";
    claimRef?: {
      namespace: string;
      name: string;
    };
  };
}

export interface K8sPersistentVolumeClaim {
  apiVersion: "v1";
  kind: "PersistentVolumeClaim";
  metadata: ObjectMetadata;
  spec: {
    accessModes: Array<"ReadWriteOnce" | "ReadOnlyMany" | "ReadWriteMany">;
    resources: {
      requests: {
        storage: string;
      };
    };
    storageClassName?: string;
    volumeName?: string;
  };
  status: {
    phase: "Pending" | "Bound" | "Lost";
    capacity?: {
      storage: string;
    };
  };
}

export interface K8sJob {
  apiVersion: "batch/v1";
  kind: "Job";
  metadata: ObjectMetadata;
  spec: {
    completions?: number;
    parallelism?: number;
    backoffLimit?: number;
    template: PodTemplateSpec;
  };
  status: {
    active?: number;
    succeeded?: number;
    failed?: number;
    startTime?: string;
    completionTime?: string;
  };
}

export interface K8sCronJob {
  apiVersion: "batch/v1";
  kind: "CronJob";
  metadata: ObjectMetadata;
  spec: {
    schedule: string;
    jobTemplate: {
      spec: K8sJob["spec"];
    };
  };
  status: {
    lastScheduleTime?: string;
    active?: Array<{ name: string; namespace: string }>;
  };
}

export interface IngressRule {
  host?: string;
  http: {
    paths: Array<{
      path: string;
      pathType: "Prefix" | "Exact" | "ImplementationSpecific";
      backend: {
        service: {
          name: string;
          port: {
            number?: number;
            name?: string;
          };
        };
      };
    }>;
  };
}

export interface K8sIngress {
  apiVersion: "networking.k8s.io/v1";
  kind: "Ingress";
  metadata: ObjectMetadata;
  spec: {
    ingressClassName?: string;
    rules: IngressRule[];
  };
  status: {
    loadBalancer?: {
      ingress?: Array<{ ip?: string; hostname?: string }>;
    };
  };
}

export interface K8sServiceAccount {
  apiVersion: "v1";
  kind: "ServiceAccount";
  metadata: ObjectMetadata;
  secrets?: Array<{ name: string }>;
}

export interface RoleRule {
  apiGroups: string[];
  resources: string[];
  verbs: string[];
}

export interface K8sRole {
  apiVersion: "rbac.authorization.k8s.io/v1";
  kind: "Role" | "ClusterRole";
  metadata: ObjectMetadata;
  rules: RoleRule[];
}

export interface RoleSubject {
  kind: "User" | "Group" | "ServiceAccount";
  name: string;
  namespace?: string;
}

export interface K8sRoleBinding {
  apiVersion: "rbac.authorization.k8s.io/v1";
  kind: "RoleBinding" | "ClusterRoleBinding";
  metadata: ObjectMetadata;
  subjects: RoleSubject[];
  roleRef: {
    kind: "Role" | "ClusterRole";
    name: string;
    apiGroup: string;
  };
}

export interface KubernetesEvent {
  id: string;
  timestamp: string;
  type: "Normal" | "Warning";
  reason: string;
  object: {
    kind: ResourceKind;
    name: string;
    namespace?: string;
  };
  message: string;
}

export interface WhyExplanationStep {
  stepNumber: number;
  title: string;
  actor: string; // e.g. "kubectl", "Deployment Controller", "ReplicaSet Controller", "Kubelet", "Scheduler", "Endpoint Controller"
  description: string;
  highlightResource?: {
    kind: ResourceKind;
    name: string;
  };
}

export interface WhyExplanation {
  command: string;
  summary: string;
  steps: WhyExplanationStep[];
  takeaway: string;
  conceptUrl?: string;
}

export interface ClusterState {
  currentNamespace: string;
  nodes: K8sNode[];
  namespaces: K8sNamespace[];
  pods: K8sPod[];
  deployments: K8sDeployment[];
  replicasets: K8sReplicaSet[];
  services: K8sService[];
  endpoints: K8sEndpoints[];
  configMaps: K8sConfigMap[];
  secrets: K8sSecret[];
  persistentVolumes: K8sPersistentVolume[];
  persistentVolumeClaims: K8sPersistentVolumeClaim[];
  jobs: K8sJob[];
  cronJobs: K8sCronJob[];
  ingress: K8sIngress[];
  serviceAccounts: K8sServiceAccount[];
  roles: K8sRole[];
  roleBindings: K8sRoleBinding[];
  events: KubernetesEvent[];
  lastWhyExplanation?: WhyExplanation;
}

export interface CommandExecutionResult {
  output: string;
  error?: string;
  exitCode: number;
  whyExplanation?: WhyExplanation;
  breakdown?: {
    cli: string;
    verb: string;
    resource?: string;
    name?: string;
    flags: Record<string, string | boolean>;
    explanation: string;
  };
}

export interface YamlApplyResult {
  success: boolean;
  message: string;
  createdOrUpdated: Array<{ kind: string; name: string; namespace: string; action: "created" | "configured" | "unchanged" }>;
  error?: string;
}

export interface YamlDeleteResult {
  success: boolean;
  message: string;
  deleted: Array<{ kind: string; name: string; namespace: string }>;
  error?: string;
}
