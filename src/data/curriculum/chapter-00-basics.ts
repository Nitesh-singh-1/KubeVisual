import { Chapter } from "./types";

export const chapter00Basics: Chapter = {
  id: "chapter-00-basics",
  number: 0,
  title: "Kubernetes Basics & Architecture",
  shortDescription: "Understand the core building blocks: Control Plane, Worker Nodes, Pods, and the Desired State reconciliation loop.",
  estimatedMinutes: 15,
  badge: "Foundations",
  objectives: [
    "Learn why Kubernetes was built and the problem it solves for containers",
    "Understand the distinction between Control Plane and Worker Nodes",
    "Inspect the roles of kube-apiserver, etcd, kube-scheduler, and kubelet",
    "Grasp the foundational concept of 'Desired State' vs 'Actual State'",
  ],
  sections: [
    {
      title: "What is Kubernetes?",
      content: `Kubernetes (also known as K8s) is an open-source container orchestration engine originally designed by Google and maintained by the Cloud Native Computing Foundation (CNCF).

While Docker allows you to package and run an application inside a lightweight container, Docker alone cannot automatically restart containers if a server dies, scale containers up when traffic spikes, distribute load across dozens of servers, or orchestrate rolling zero-downtime deployments.

Kubernetes abstracts physical or virtual machines into a single unified computing cluster.`,
      realK8sComparison: "In real cloud environments (EKS, GKE, AKS), Kubernetes runs across dozens or hundreds of virtual machines. In this browser playground, we simulate the exact Kubernetes object model and controller reconciliation in-memory.",
    },
    {
      title: "Cluster Architecture: Control Plane vs Worker Nodes",
      content: `A Kubernetes cluster consists of two distinct tiers:

1. **The Control Plane** (The Brain):
   • **kube-apiserver**: The central REST API gateway. All CLI commands, web dashboards, and worker nodes talk exclusively to the API server.
   • **etcd**: Consistent, highly-available distributed key-value store that holds the complete desired and actual cluster state.
   • **kube-scheduler**: Watches for newly created Pods with no assigned node, and selects the optimal worker node based on resource requests and affinities.
   • **kube-controller-manager**: Runs core background loops (Deployment controller, ReplicaSet controller, Node controller) that continuously reconcile state.

2. **Worker Nodes** (The Muscle):
   • **kubelet**: An agent that runs on every node in the cluster, ensuring that containers are running and healthy as described in PodSpecs.
   • **kube-proxy**: Maintains network packet forwarding rules (iptables/IPVS) so Services can route traffic to Pods across nodes.
   • **Container Runtime** (containerd / CRI-O): Responsible for pulling images and running container processes.`,
      diagram: `
+----------------------------------------------------------------+
|                       CONTROL PLANE                            |
|  +-------------------+  +---------------+  +----------------+  |
|  |   kube-apiserver  |  | kube-scheduler|  |  kube-ctrl-mgr |  |
|  +---------+---------+  +-------+-------+  +--------+-------+  |
|            |                    |                   |          |
|            +------------+-------+-------------------+          |
|                         |                                      |
|                     +---+----+                                 |
|                     |  etcd  |                                 |
|                     +--------+                                 |
+-------------------------+--------------------------------------+
                          |
             +------------+------------+
             |                         |
+------------v------------+ +----------v---------------+
|      WORKER NODE 1      | |      WORKER NODE 2       |
|  +-------------------+  | |  +-------------------+   |
|  |      kubelet      |  | |  |      kubelet      |   |
|  +---------+---------+  | |  +---------+---------+   |
|  |     kube-proxy    |  | |  |     kube-proxy    |   |
|  +---------+---------+  | |  +---------+---------+   |
|  |     [Pod] [Pod]   |  | |  |     [Pod] [Pod]   |   |
|  +-------------------+  | |  +-------------------+   |
+-------------------------+ +--------------------------+
`,
    },
    {
      title: "The Core Philosophy: Desired State vs Actual State",
      content: `Kubernetes operates on a declarative reconciliation loop:

1. **You declare your Desired State** (e.g. "I want 3 replicas of the nginx web application").
2. **Kubernetes inspects the Actual State** (e.g. "Currently only 1 replica is running").
3. **The Controller Manager acts to eliminate the difference** (instantiating 2 more Pods, scheduling them, and launching containers).
4. **If a node crashes**, the controller immediately detects the loss of 2 Pods and automatically spins them up on another healthy node.`,
    },
  ],
  commands: [
    {
      command: "kubectl cluster-info",
      description: "Displays endpoint addresses of the Control Plane and core cluster services.",
      sampleOutput: `Kubernetes control plane is running at https://192.168.1.10:6443
CoreDNS is running at https://192.168.1.10:6443/api/v1/namespaces/kube-system/services/kube-dns:dns/proxy`,
      explanation: "Proves that the CLI can reach the kube-apiserver and queries core cluster endpoints.",
    },
    {
      command: "kubectl get nodes",
      description: "Lists all Control Plane and Worker nodes along with their health status and roles.",
      sampleOutput: `NAME               STATUS   ROLES           AGE   VERSION
k8s-control-plane  Ready    control-plane   3d    v1.30.2
k8s-worker-1       Ready    worker          3d    v1.30.2
k8s-worker-2       Ready    worker          3d    v1.30.2`,
    },
  ],
  exercise: {
    id: "ex-ch00",
    title: "Inspect the Cluster Topology",
    description: "Verify that the Kubernetes Control Plane and Worker Nodes are operational.",
    task: "Run the command to list all nodes in the cluster and verify their status is Ready.",
    hints: [
      { hint: "Use the 'kubectl get' command." },
      { hint: "Specify 'nodes' as the resource type." },
    ],
    solutionCommand: "kubectl get nodes",
    solutionExplanation: "'kubectl get nodes' queries the kube-apiserver for all registered Node objects.",
    validate: (state) => state.nodes.length >= 2 && state.nodes.every((n) => n.status.conditions.some((c) => c.type === "Ready")),
    successMessage: "Great job! You inspected the Kubernetes cluster nodes and confirmed the Control Plane and Worker Nodes are healthy.",
  },
  quiz: [
    {
      id: "q00-1",
      question: "Which component is the central communication hub and REST API endpoint for the entire Kubernetes cluster?",
      options: ["kube-scheduler", "kube-apiserver", "etcd", "kubelet"],
      correctIndex: 1,
      explanation: "kube-apiserver exposes the Kubernetes REST API. All components and CLI clients interact exclusively through it.",
      difficulty: "easy",
      conceptTag: "Control Plane",
    },
    {
      id: "q00-2",
      question: "Where does Kubernetes store all its persistent cluster state and configuration data?",
      options: ["Redis", "PostgreSQL", "etcd", "Local filesystem on Worker Node"],
      correctIndex: 2,
      explanation: "etcd is a distributed, consistent key-value store used as Kubernetes' backing store for all cluster data.",
      difficulty: "easy",
      conceptTag: "etcd",
    },
    {
      id: "q00-3",
      question: "What is the primary responsibility of the kube-scheduler?",
      options: [
        "Running container images on the worker nodes",
        "Assigning unscheduled Pods to suitable worker nodes based on resources",
        "Managing iptables network packet routing",
        "Executing rolling updates for deployments",
      ],
      correctIndex: 1,
      explanation: "kube-scheduler searches for Pods with no assigned node ('Pending') and chooses an available node that meets all requirements.",
      difficulty: "easy",
      conceptTag: "Scheduler",
    },
    {
      id: "q00-4",
      question: "Which agent runs on every Worker Node to communicate with the container runtime and report node status?",
      options: ["kube-proxy", "containerd", "kubelet", "kube-controller-manager"],
      correctIndex: 2,
      explanation: "kubelet is the node agent that registers the node with the API server and ensures containers defined in PodSpecs are running.",
      difficulty: "medium",
      conceptTag: "kubelet",
    },
    {
      id: "q00-5",
      question: "What is the fundamental concept behind Kubernetes controllers?",
      options: [
        "Manual script execution upon user request",
        "Continuously driving the Actual State towards the declared Desired State",
        "Recompiling source code into Docker images",
        "Blocking all network traffic by default",
      ],
      correctIndex: 1,
      explanation: "Controllers run continuous reconciliation loops comparing actual state to desired state and making adjustments.",
      difficulty: "medium",
      conceptTag: "Reconciliation",
    },
    {
      id: "q00-6",
      question: "What is the smallest deployable compute unit in Kubernetes?",
      options: ["Container", "Pod", "ReplicaSet", "Virtual Machine"],
      correctIndex: 1,
      explanation: "In Kubernetes, a Pod is the atomic unit of deployment. You never deploy isolated containers directly.",
      difficulty: "easy",
      conceptTag: "Pods",
    },
    {
      id: "q00-7",
      question: "What handles network routing and load balancing for Services on each worker node?",
      options: ["kube-proxy", "kube-apiserver", "CoreDNS", "cgroup"],
      correctIndex: 0,
      explanation: "kube-proxy configures network rules (iptables or IPVS) on worker nodes to route traffic sent to Service IPs.",
      difficulty: "medium",
      conceptTag: "Networking",
    },
    {
      id: "q00-8",
      question: "If a worker node suddenly experiences hardware failure, what happens to the Pods managed by a Deployment?",
      options: [
        "The Pods are lost forever and application goes offline",
        "The Control Plane detects the loss and automatically reschedules replacement Pods on surviving healthy nodes",
        "The cluster shuts down automatically for safety",
        "The user must manually create new virtual machines",
      ],
      correctIndex: 1,
      explanation: "Because Deployments maintain desired replica counts, the controller detects missing Pods and creates replacements on surviving nodes.",
      difficulty: "medium",
      conceptTag: "Self-Healing",
    },
    {
      id: "q00-9",
      question: "Why do we say Kubernetes is declarative rather than imperative?",
      options: [
        "Because it uses SQL queries to execute commands",
        "Because you specify WHAT state you want, and Kubernetes figures out HOW to achieve it",
        "Because you must write sequential step-by-step bash scripts for every operation",
        "Because it only works in declarative programming languages like Haskell",
      ],
      correctIndex: 1,
      explanation: "Declarative configuration defines the target end-state (e.g. 5 replicas), leaving execution mechanics to Kubernetes.",
      difficulty: "medium",
      conceptTag: "Declarative",
    },
    {
      id: "q00-10",
      question: "Can a single Pod contain multiple containers?",
      options: [
        "No, Kubernetes strictly enforces 1 container per Pod",
        "Yes, tightly coupled containers (e.g., sidecars, log forwarders) can share network and storage within one Pod",
        "Only if they are written in the same programming language",
        "Only on Control Plane nodes",
      ],
      correctIndex: 1,
      explanation: "Multi-container Pods share the same network IP namespace, localhost loopback, and shared volumes (sidecar pattern).",
      difficulty: "medium",
      conceptTag: "Multi-Container",
    },
  ],
};
