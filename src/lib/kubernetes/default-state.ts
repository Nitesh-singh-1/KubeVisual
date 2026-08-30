import { ClusterState, K8sNode, K8sNamespace, K8sPod, K8sService } from "./types";

const now = new Date(Date.now() - 3600 * 1000 * 24 * 3).toISOString(); // 3 days ago

export const initialNodes: K8sNode[] = [
  {
    apiVersion: "v1",
    kind: "Node",
    metadata: {
      name: "k8s-control-plane",
      uid: "node-cp-001",
      creationTimestamp: now,
      labels: {
        "kubernetes.io/hostname": "k8s-control-plane",
        "node-role.kubernetes.io/control-plane": "",
        "kubernetes.io/os": "linux",
        "kubernetes.io/arch": "amd64",
      },
    },
    spec: {
      podCIDR: "10.244.0.0/24",
      unschedulable: false,
    },
    status: {
      role: "control-plane",
      internalIP: "192.168.1.10",
      capacity: { cpu: "4", memory: "8Gi", pods: "110" },
      allocatable: { cpu: "3800m", memory: "7.2Gi", pods: "110" },
      conditions: [
        { type: "Ready", status: "True", reason: "KubeletReady", message: "kubelet is posting ready status" },
        { type: "MemoryPressure", status: "False" },
        { type: "DiskPressure", status: "False" },
        { type: "PIDPressure", status: "False" },
      ],
      nodeInfo: {
        kubeletVersion: "v1.30.2",
        osImage: "Ubuntu 22.04 LTS",
        architecture: "amd64",
      },
    },
  },
  {
    apiVersion: "v1",
    kind: "Node",
    metadata: {
      name: "k8s-worker-1",
      uid: "node-worker-001",
      creationTimestamp: now,
      labels: {
        "kubernetes.io/hostname": "k8s-worker-1",
        "node-role.kubernetes.io/worker": "",
        "kubernetes.io/os": "linux",
        "kubernetes.io/arch": "amd64",
        "topology.kubernetes.io/zone": "us-east-1a",
      },
    },
    spec: {
      podCIDR: "10.244.1.0/24",
      unschedulable: false,
    },
    status: {
      role: "worker",
      internalIP: "192.168.1.11",
      capacity: { cpu: "4", memory: "16Gi", pods: "110" },
      allocatable: { cpu: "3900m", memory: "15.4Gi", pods: "110" },
      conditions: [
        { type: "Ready", status: "True", reason: "KubeletReady", message: "kubelet is posting ready status" },
        { type: "MemoryPressure", status: "False" },
        { type: "DiskPressure", status: "False" },
        { type: "PIDPressure", status: "False" },
      ],
      nodeInfo: {
        kubeletVersion: "v1.30.2",
        osImage: "Ubuntu 22.04 LTS",
        architecture: "amd64",
      },
    },
  },
  {
    apiVersion: "v1",
    kind: "Node",
    metadata: {
      name: "k8s-worker-2",
      uid: "node-worker-002",
      creationTimestamp: now,
      labels: {
        "kubernetes.io/hostname": "k8s-worker-2",
        "node-role.kubernetes.io/worker": "",
        "kubernetes.io/os": "linux",
        "kubernetes.io/arch": "amd64",
        "topology.kubernetes.io/zone": "us-east-1b",
      },
    },
    spec: {
      podCIDR: "10.244.2.0/24",
      unschedulable: false,
    },
    status: {
      role: "worker",
      internalIP: "192.168.1.12",
      capacity: { cpu: "4", memory: "16Gi", pods: "110" },
      allocatable: { cpu: "3900m", memory: "15.4Gi", pods: "110" },
      conditions: [
        { type: "Ready", status: "True", reason: "KubeletReady", message: "kubelet is posting ready status" },
        { type: "MemoryPressure", status: "False" },
        { type: "DiskPressure", status: "False" },
        { type: "PIDPressure", status: "False" },
      ],
      nodeInfo: {
        kubeletVersion: "v1.30.2",
        osImage: "Ubuntu 22.04 LTS",
        architecture: "amd64",
      },
    },
  },
];

export const initialNamespaces: K8sNamespace[] = [
  {
    apiVersion: "v1",
    kind: "Namespace",
    metadata: { name: "default", uid: "ns-default", creationTimestamp: now },
    status: { phase: "Active" },
  },
  {
    apiVersion: "v1",
    kind: "Namespace",
    metadata: { name: "kube-system", uid: "ns-kube-system", creationTimestamp: now },
    status: { phase: "Active" },
  },
  {
    apiVersion: "v1",
    kind: "Namespace",
    metadata: { name: "kube-public", uid: "ns-kube-public", creationTimestamp: now },
    status: { phase: "Active" },
  },
  {
    apiVersion: "v1",
    kind: "Namespace",
    metadata: { name: "kube-node-lease", uid: "ns-kube-lease", creationTimestamp: now },
    status: { phase: "Active" },
  },
];

export const initialSystemPods: K8sPod[] = [
  {
    apiVersion: "v1",
    kind: "Pod",
    metadata: {
      name: "coredns-7c65d6cfc9-w4kmz",
      namespace: "kube-system",
      uid: "pod-coredns-1",
      creationTimestamp: now,
      labels: { "k8s-app": "kube-dns" },
    },
    spec: {
      nodeName: "k8s-control-plane",
      containers: [{ name: "coredns", image: "registry.k8s.io/coredns/coredns:v1.11.1" }],
    },
    status: {
      phase: "Running",
      podIP: "10.244.0.2",
      hostIP: "192.168.1.10",
      startTime: now,
      restartCount: 0,
      conditions: [{ type: "Ready", status: "True" }],
      containerStatuses: [
        {
          name: "coredns",
          ready: true,
          restartCount: 0,
          image: "registry.k8s.io/coredns/coredns:v1.11.1",
          state: { running: { startedAt: now } },
        },
      ],
    },
  },
  {
    apiVersion: "v1",
    kind: "Pod",
    metadata: {
      name: "kube-proxy-8x9q2",
      namespace: "kube-system",
      uid: "pod-proxy-1",
      creationTimestamp: now,
      labels: { "k8s-app": "kube-proxy" },
    },
    spec: {
      nodeName: "k8s-worker-1",
      containers: [{ name: "kube-proxy", image: "registry.k8s.io/kube-proxy:v1.30.2" }],
    },
    status: {
      phase: "Running",
      podIP: "192.168.1.11",
      hostIP: "192.168.1.11",
      startTime: now,
      restartCount: 0,
      conditions: [{ type: "Ready", status: "True" }],
      containerStatuses: [
        {
          name: "kube-proxy",
          ready: true,
          restartCount: 0,
          image: "registry.k8s.io/kube-proxy:v1.30.2",
          state: { running: { startedAt: now } },
        },
      ],
    },
  },
];

export const initialServices: K8sService[] = [
  {
    apiVersion: "v1",
    kind: "Service",
    metadata: {
      name: "kubernetes",
      namespace: "default",
      uid: "svc-k8s-api",
      creationTimestamp: now,
      labels: { "component": "apiserver", "provider": "kubernetes" },
    },
    spec: {
      type: "ClusterIP",
      clusterIP: "10.96.0.1",
      ports: [{ name: "https", port: 443, targetPort: 6443, protocol: "TCP" }],
    },
    status: {},
  },
  {
    apiVersion: "v1",
    kind: "Service",
    metadata: {
      name: "kube-dns",
      namespace: "kube-system",
      uid: "svc-kube-dns",
      creationTimestamp: now,
      labels: { "k8s-app": "kube-dns" },
    },
    spec: {
      type: "ClusterIP",
      clusterIP: "10.96.0.10",
      selector: { "k8s-app": "kube-dns" },
      ports: [
        { name: "dns", port: 53, protocol: "UDP" },
        { name: "dns-tcp", port: 53, protocol: "TCP" },
      ],
    },
    status: {},
  },
];

export function createInitialClusterState(): ClusterState {
  return {
    currentNamespace: "default",
    nodes: JSON.parse(JSON.stringify(initialNodes)),
    namespaces: JSON.parse(JSON.stringify(initialNamespaces)),
    pods: JSON.parse(JSON.stringify(initialSystemPods)),
    deployments: [],
    replicasets: [],
    services: JSON.parse(JSON.stringify(initialServices)),
    endpoints: [
      {
        apiVersion: "v1",
        kind: "Endpoints",
        metadata: {
          name: "kubernetes",
          namespace: "default",
          uid: "ep-k8s-api",
          creationTimestamp: now,
        },
        subsets: [
          {
            addresses: [{ ip: "192.168.1.10" }],
            ports: [{ name: "https", port: 6443, protocol: "TCP" }],
          },
        ],
      },
      {
        apiVersion: "v1",
        kind: "Endpoints",
        metadata: {
          name: "kube-dns",
          namespace: "kube-system",
          uid: "ep-kube-dns",
          creationTimestamp: now,
        },
        subsets: [
          {
            addresses: [{ ip: "10.244.0.2" }],
            ports: [
              { name: "dns", port: 53, protocol: "UDP" },
              { name: "dns-tcp", port: 53, protocol: "TCP" },
            ],
          },
        ],
      },
    ],
    configMaps: [],
    secrets: [],
    persistentVolumes: [],
    persistentVolumeClaims: [],
    jobs: [],
    cronJobs: [],
    ingress: [],
    serviceAccounts: [
      {
        apiVersion: "v1",
        kind: "ServiceAccount",
        metadata: { name: "default", namespace: "default", uid: "sa-default", creationTimestamp: now },
      },
    ],
    roles: [],
    roleBindings: [],
    events: [
      {
        id: "ev-0",
        timestamp: new Date().toISOString(),
        type: "Normal",
        reason: "NodeReady",
        object: { kind: "Node", name: "k8s-control-plane" },
        message: "Node k8s-control-plane status is now: NodeReady",
      },
      {
        id: "ev-1",
        timestamp: new Date().toISOString(),
        type: "Normal",
        reason: "NodeReady",
        object: { kind: "Node", name: "k8s-worker-1" },
        message: "Node k8s-worker-1 status is now: NodeReady",
      },
      {
        id: "ev-2",
        timestamp: new Date().toISOString(),
        type: "Normal",
        reason: "NodeReady",
        object: { kind: "Node", name: "k8s-worker-2" },
        message: "Node k8s-worker-2 status is now: NodeReady",
      },
    ],
  };
}
