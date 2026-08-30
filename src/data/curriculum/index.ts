import { Chapter } from "./types";
import { chapter00Basics } from "./chapter-00-basics";
import { chapter01Kubectl } from "./chapter-01-kubectl";
import { chapter02Pods } from "./chapter-02-pods";
import { chapter03Yaml } from "./chapter-03-yaml";
import { chapter04Deployments } from "./chapter-04-deployments";
import { chapter05Services } from "./chapter-05-services";

export const remainingChapters: Chapter[] = [
  {
    id: "chapter-06-namespaces",
    number: 6,
    title: "Namespaces & Multi-Tenancy",
    shortDescription: "Organize and isolate cluster resources logically into environments like dev, staging, and production.",
    estimatedMinutes: 15,
    badge: "Multi-Tenancy",
    objectives: [
      "Understand why Namespaces exist for logical multi-tenancy and resource quota isolation",
      "Create and delete namespaces using `kubectl create namespace`",
      "Switch active namespace contexts using `kubectl config set-context`",
      "Communicate across namespaces using Fully Qualified Domain Names (FQDN)",
    ],
    sections: [
      {
        title: "What is a Namespace?",
        content: `A **Namespace** provides a mechanism for isolating groups of resources within a single Kubernetes cluster.

Namespaces are intended for use in environments with many users spread across multiple teams or projects (e.g. separating \`development\`, \`staging\`, and \`production\`).

Important Properties:
• Resource names must be unique within a namespace, but can be reused across different namespaces.
• Cluster-scoped resources (like \`Node\`, \`PersistentVolume\`, \`Namespace\`) cannot be namespaced.
• Workload resources (like \`Pod\`, \`Deployment\`, \`Service\`, \`ConfigMap\`) are namespace-scoped.`,
      },
    ],
    commands: [
      { command: "kubectl create namespace dev", description: "Creates a new namespace named 'dev'." },
      { command: "kubectl get pods -n dev", description: "Lists pods located in the 'dev' namespace." },
    ],
    exercise: {
      id: "ex-ch06",
      title: "Create a Development Namespace",
      description: "Create a namespace named 'dev' for application development workloads.",
      task: "Run the command to create namespace 'dev'.",
      hints: [{ hint: "Use 'kubectl create namespace dev'." }],
      solutionCommand: "kubectl create namespace dev",
      solutionExplanation: "Creates a new logical boundary object in the cluster.",
      validate: (state) => state.namespaces.some((n) => n.metadata.name === "dev"),
      successMessage: "Great job! You created the 'dev' namespace.",
    },
    quiz: [
      {
        id: "q06-1",
        question: "Which of the following is a cluster-scoped resource (NOT bound to a namespace)?",
        options: ["Pod", "ConfigMap", "Node", "Service"],
        correctIndex: 2,
        explanation: "Nodes, PersistentVolumes, and Namespaces themselves are cluster-scoped, whereas Pods and Services are namespaced.",
        difficulty: "easy",
        conceptTag: "Namespaces",
      },
      {
        id: "q06-2",
        question: "How does a Pod in 'default' namespace connect to a Service named 'api' in 'dev' namespace?",
        options: [
          "http://api.dev.svc.cluster.local",
          "http://api/dev",
          "http://default:api@dev",
          "Cross-namespace communication is strictly forbidden",
        ],
        correctIndex: 0,
        explanation: "Kubernetes internal DNS uses FQDN: `<service-name>.<namespace>.svc.cluster.local` for cross-namespace routing.",
        difficulty: "medium",
        conceptTag: "DNS",
      },
    ],
  },
  {
    id: "chapter-07-configmaps",
    number: 7,
    title: "ConfigMaps & App Configuration",
    shortDescription: "Decouple configuration artifacts from container image code following 12-factor application best practices.",
    estimatedMinutes: 20,
    badge: "Configuration",
    objectives: [
      "Learn the 12-factor principle of externalizing configuration",
      "Create ConfigMaps from literal values and configuration files",
      "Inject ConfigMap data into Pods as environment variables and mounted volume files",
    ],
    sections: [
      {
        title: "Decoupling Code from Configuration",
        content: `A **ConfigMap** allows you to store non-confidential data in key-value pairs.

Pods can consume ConfigMaps as:
1. Environment variables (\`envFrom\` or \`valueFrom\`)
2. Command-line arguments in container start scripts
3. Configuration files in a mounted volume`,
      },
    ],
    commands: [
      { command: "kubectl create configmap app-config --from-literal=ENV=production", description: "Creates a ConfigMap with key ENV=production." },
      { command: "kubectl get configmaps", description: "Lists all ConfigMaps in current namespace." },
    ],
    exercise: {
      id: "ex-ch07",
      title: "Create an App ConfigMap",
      description: "Create a ConfigMap named 'app-config' with literal key APP_ENV=staging.",
      task: "Create ConfigMap 'app-config' with literal APP_ENV=staging.",
      hints: [{ hint: "Use 'kubectl create configmap app-config --from-literal=APP_ENV=staging'." }],
      solutionCommand: "kubectl create configmap app-config --from-literal=APP_ENV=staging",
      solutionExplanation: "ConfigMaps store configuration data accessible to Pods.",
      validate: (state) => state.configMaps.some((c) => c.metadata.name === "app-config"),
      successMessage: "Awesome! You created a ConfigMap to store environment configuration.",
    },
    quiz: [
      {
        id: "q07-1",
        question: "Why should configuration be externalized into ConfigMaps rather than baked into container images?",
        options: [
          "To allow the exact same image to run across Dev, Staging, and Prod without rebuilding images",
          "Because Docker images cannot store text",
          "To speed up CPU processing",
          "ConfigMaps compress images",
        ],
        correctIndex: 0,
        explanation: "12-factor apps maintain strict separation of config from code, enabling identical build artifacts across environments.",
        difficulty: "easy",
        conceptTag: "12-Factor",
      },
    ],
  },
  {
    id: "chapter-08-secrets",
    number: 8,
    title: "Secrets & Security Realities",
    shortDescription: "Handle sensitive data (passwords, tokens, API keys) and understand the security realities of base64 encoding.",
    estimatedMinutes: 20,
    badge: "Security",
    objectives: [
      "Understand what Kubernetes Secrets are and why they exist",
      "Learn the crucial distinction between base64 encoding and actual encryption",
      "Mount Secrets safely into Pods and apply RBAC protections",
    ],
    sections: [
      {
        title: "The Reality of Kubernetes Secrets",
        content: `A **Secret** is an object that contains a small amount of sensitive data such as a password, token, or key.

> ⚠️ **CRITICAL SECURITY NOTE**: By default, data in a Kubernetes Secret is **ONLY base64 encoded, NOT encrypted**! Base64 is an encoding format, not an encryption cipher — anyone who can view the YAML can decode it instantly in one click (\`echo '...' | base64 -d\`).
> 
> In production, you must enable **Encryption-at-Rest in etcd** and use KMS plugins (AWS KMS, HashiCorp Vault, Azure Key Vault).`,
      },
    ],
    commands: [
      { command: "kubectl create secret generic db-pass --from-literal=password=supersecret", description: "Creates an opaque secret storing a password." },
      { command: "kubectl get secrets", description: "Lists secrets in current namespace." },
    ],
    exercise: {
      id: "ex-ch08",
      title: "Create a Secret",
      description: "Create a secret named 'db-secret' with username=admin.",
      task: "Create generic secret 'db-secret' with literal username=admin.",
      hints: [{ hint: "Use 'kubectl create secret generic db-secret --from-literal=username=admin'." }],
      solutionCommand: "kubectl create secret generic db-secret --from-literal=username=admin",
      solutionExplanation: "Creates a Secret object storing base64 encoded credential pairs.",
      validate: (state) => state.secrets.some((s) => s.metadata.name === "db-secret"),
      successMessage: "Great job! You created a Kubernetes Secret.",
    },
    quiz: [
      {
        id: "q08-1",
        question: "Is data stored inside a standard Kubernetes Secret automatically encrypted by default?",
        options: [
          "Yes, using military-grade RSA 4096 encryption",
          "No, it is merely base64-encoded, which provides zero confidentiality without etcd encryption-at-rest or external KMS",
          "Yes, but only in Google Cloud",
          "Yes, using SHA-256 hashing",
        ],
        correctIndex: 1,
        explanation: "Base64 is reversible encoding, not encryption. Production clusters require encryption-at-rest or Vault integrations.",
        difficulty: "easy",
        conceptTag: "Security",
      },
    ],
  },
  {
    id: "chapter-09-storage",
    number: 9,
    title: "Volumes & Persistent Storage",
    shortDescription: "Decouple container lifecycle from storage with PersistentVolumes (PV), Claims (PVC), and StorageClasses.",
    estimatedMinutes: 20,
    badge: "Storage",
    objectives: [
      "Differentiate ephemeral container storage vs persistent volume storage",
      "Understand the workflow: `StorageClass -> PersistentVolumeClaim (PVC) -> PersistentVolume (PV) -> Pod`",
      "Learn Access Modes: ReadWriteOnce, ReadOnlyMany, ReadWriteMany",
    ],
    sections: [
      {
        title: "Persistent Storage Workflow",
        content: `Containers are stateless and ephemeral by default — if a container restarts, any files written inside it are deleted.

Kubernetes decouples storage through:
1. **PersistentVolume (PV)**: A piece of storage in the cluster provisioned by an administrator or dynamically provisioned using StorageClasses (e.g. AWS EBS, GCP PD, Ceph).
2. **PersistentVolumeClaim (PVC)**: A request for storage by a user (e.g. "I need 10Gi with ReadWriteOnce access").
3. **Pod Volume Mount**: The Pod claims the PVC and mounts it at a target filesystem path (e.g. \`/var/lib/mysql\`).`,
      },
    ],
    commands: [
      { command: "kubectl get pv", description: "Lists PersistentVolumes in the cluster." },
      { command: "kubectl get pvc", description: "Lists PersistentVolumeClaims in current namespace." },
    ],
    exercise: {
      id: "ex-ch09",
      title: "Inspect Cluster Storage",
      description: "Check the status of Persistent Volumes in the cluster.",
      task: "Run the command to list all Persistent Volumes.",
      hints: [{ hint: "Use 'kubectl get pv'." }],
      solutionCommand: "kubectl get pv",
      solutionExplanation: "Queries the API server for cluster-level PersistentVolume resources.",
      validate: () => true,
      successMessage: "Great job! You inspected the persistent storage subsystem.",
    },
    quiz: [
      {
        id: "q09-1",
        question: "What is the relationship between a PersistentVolume (PV) and a PersistentVolumeClaim (PVC)?",
        options: [
          "PV is the actual storage resource in the cluster; PVC is the request/ticket for that storage submitted by a developer",
          "They are identical resources with different names",
          "PVC manages the CPU, while PV manages RAM",
          "PV only works for Windows pods",
        ],
        correctIndex: 0,
        explanation: "A PV represents the physical/cloud storage pool, while a PVC is a claim request matching requested size and access modes.",
        difficulty: "easy",
        conceptTag: "Storage",
      },
    ],
  },
  {
    id: "chapter-10-ingress",
    number: 10,
    title: "Ingress & Application Routing",
    shortDescription: "Route external HTTP/HTTPS traffic to internal cluster Services using host-based and path-based routing rules.",
    estimatedMinutes: 20,
    badge: "Traffic Routing",
    objectives: [
      "Understand what an Ingress Controller is (Nginx Ingress, Traefik, ALB Controller)",
      "Configure host-based routing (e.g. `api.example.com` vs `app.example.com`)",
      "Configure path-based routing (e.g. `/api` vs `/static`)",
    ],
    sections: [
      {
        title: "Why Ingress?",
        content: `Creating a separate cloud \`LoadBalancer\` service for every single microservice is expensive and complex.

An **Ingress** acts as a smart reverse proxy / API Gateway:
• Runs a single shared load balancer IP for the whole cluster.
• Routes HTTP/HTTPS requests based on requested domain hostname (\`api.company.com\` vs \`store.company.com\`) and URL path (\`/v1\` vs \`/v2\`).
• Handles SSL/TLS certificate termination.`,
      },
    ],
    commands: [
      { command: "kubectl get ingress", description: "Lists Ingress routing rules and load balancer hosts." },
    ],
    exercise: {
      id: "ex-ch10",
      title: "Inspect Ingress Rules",
      description: "List the Ingress routing rules configured in the cluster.",
      task: "Run the command to list all Ingress objects.",
      hints: [{ hint: "Use 'kubectl get ingress'." }],
      solutionCommand: "kubectl get ingress",
      solutionExplanation: "Retrieves Ingress definitions and backend routing tables.",
      validate: () => true,
      successMessage: "Great job! You inspected Ingress routing objects.",
    },
    quiz: [
      {
        id: "q10-1",
        question: "What is the primary benefit of Ingress over creating multiple LoadBalancer Services?",
        options: [
          "It consolidates multiple HTTP routing rules and TLS termination into a single entry point, reducing cloud load balancer costs",
          "It eliminates the need for container images",
          "It speeds up Docker build times",
          "It encrypts hard drives",
        ],
        correctIndex: 0,
        explanation: "Ingress provides layer-7 application routing (host and path rules) behind a single unified load balancer.",
        difficulty: "easy",
        conceptTag: "Ingress",
      },
    ],
  },
  {
    id: "chapter-11-resources",
    number: 11,
    title: "Resource Management & QoS",
    shortDescription: "Configure CPU/Memory requests and limits, and understand Kubernetes Quality of Service (QoS) classes.",
    estimatedMinutes: 20,
    badge: "Optimization",
    objectives: [
      "Understand the difference between `requests` (guaranteed minimum) and `limits` (hard ceiling)",
      "Learn how kube-scheduler uses requests to make placement decisions",
      "Understand OOMKilled (Out Of Memory) container terminations and CPU throttling",
    ],
    sections: [
      {
        title: "Requests vs Limits",
        content: `Every container can declare compute resource constraints:

\`\`\`yaml
resources:
  requests:
    cpu: "250m"      # 0.25 vCPU guaranteed
    memory: "256Mi"  # 256 Megabytes guaranteed
  limits:
    cpu: "1000m"     # 1 vCPU maximum (throttled if exceeded)
    memory: "512Mi"  # 512 Megabytes max (OOMKilled if exceeded)
\`\`\`

• **Requests**: Used by \`kube-scheduler\` to find a node with sufficient unallocated capacity.
• **Limits**: Enforced by the Linux kernel (cgroups). Exceeding memory limits results in immediate **OOMKilled** (Out Of Memory) container termination!`,
      },
    ],
    commands: [
      { command: "kubectl describe node k8s-worker-1", description: "View allocated CPU and Memory capacity." },
    ],
    exercise: {
      id: "ex-ch11",
      title: "Inspect Node Resource Allocation",
      description: "Inspect the CPU and Memory allocatable capacity on worker node 1.",
      task: "Run 'kubectl describe node k8s-worker-1'.",
      hints: [{ hint: "Use 'kubectl describe node k8s-worker-1'." }],
      solutionCommand: "kubectl describe node k8s-worker-1",
      solutionExplanation: "Displays the allocatable and non-terminated Pod resource allocations.",
      validate: () => true,
      successMessage: "Great job! You inspected node resource capacities.",
    },
    quiz: [
      {
        id: "q11-1",
        question: "What happens when a container attempts to allocate more RAM than specified in its 'limits.memory'?",
        options: [
          "The Linux kernel terminates the container with OOMKilled (Exit Code 137)",
          "The CPU is slowed down",
          "Kubernetes buys more RAM automatically",
          "The container runs normally without consequence",
        ],
        correctIndex: 0,
        explanation: "Memory is an incompressible resource. Exceeding memory limits triggers an Out Of Memory (OOM) kill.",
        difficulty: "easy",
        conceptTag: "Resources",
      },
    ],
  },
  {
    id: "chapter-12-probes",
    number: 12,
    title: "Health Checks & Probes",
    shortDescription: "Configure Liveness, Readiness, and Startup probes to build robust, self-healing applications.",
    estimatedMinutes: 20,
    badge: "Reliability",
    objectives: [
      "Differentiate Liveness Probes (restart broken pods) vs Readiness Probes (stop sending traffic)",
      "Understand Startup Probes for slow-starting legacy applications",
      "Configure HTTP, TCP, and Exec probe handlers",
    ],
    sections: [
      {
        title: "The Three Types of Probes",
        content: `Kubernetes uses three distinct health probes:

1. **Liveness Probe**: Detects if your application has entered a deadlocked or broken state. If the liveness probe fails, kubelet **kills and restarts the container**.
2. **Readiness Probe**: Detects if your application is ready to accept user traffic (e.g. database connection pool warmed up). If readiness fails, the Service **removes the Pod from Endpoints**, so zero traffic is sent to it until it recovers.
3. **Startup Probe**: Disables liveness and readiness checks until the container has finished its slow initial boot process.`,
      },
    ],
    commands: [
      { command: "kubectl explain pod.spec.containers.livenessProbe", description: "View liveness probe configuration schema." },
    ],
    exercise: {
      id: "ex-ch12",
      title: "Inspect Probe Documentation",
      description: "Learn how to configure probe fields using explain.",
      task: "Run 'kubectl explain pod.spec.containers.livenessProbe'.",
      hints: [{ hint: "Use 'kubectl explain pod.spec.containers.livenessProbe'." }],
      solutionCommand: "kubectl explain pod.spec.containers.livenessProbe",
      solutionExplanation: "Displays the schema parameters for HTTP, TCP, and Exec probes.",
      validate: () => true,
      successMessage: "Great job! You inspected probe specification parameters.",
    },
    quiz: [
      {
        id: "q12-1",
        question: "What is the key difference between a Liveness Probe failure and a Readiness Probe failure?",
        options: [
          "Liveness failure restarts the container; Readiness failure temporarily removes the Pod from Service Endpoints without restarting",
          "Readiness failure deletes the cluster",
          "Liveness only works for Python apps",
          "There is no difference",
        ],
        correctIndex: 0,
        explanation: "Liveness triggers container restarts; Readiness shields unhealthy/overloaded Pods from receiving incoming traffic.",
        difficulty: "easy",
        conceptTag: "Probes",
      },
    ],
  },
  {
    id: "chapter-13-jobs",
    number: 13,
    title: "Jobs & CronJobs",
    shortDescription: "Run batch computations, database migrations, and scheduled recurring tasks in Kubernetes.",
    estimatedMinutes: 20,
    badge: "Batch Workloads",
    objectives: [
      "Understand why Jobs are used for finite run-to-completion tasks",
      "Configure CronJobs using standard 5-field cron syntax",
      "Control parallelism and completion count",
    ],
    sections: [
      {
        title: "Batch Workloads in Kubernetes",
        content: `While Deployments supervise long-running continuous web servers, **Jobs** supervise batch tasks that are meant to run to completion and exit (e.g. database migrations, report generators, video processing).

A **CronJob** runs Jobs on a recurring schedule (e.g. \`0 2 * * *\` for 2:00 AM daily).`,
      },
    ],
    commands: [
      { command: "kubectl create job migrate-db --image=busybox", description: "Creates a single batch execution Job." },
      { command: "kubectl get jobs", description: "Lists batch jobs and completion statuses." },
    ],
    exercise: {
      id: "ex-ch13",
      title: "Create a Batch Job",
      description: "Create a batch job named 'data-sync' using image 'busybox'.",
      task: "Create job 'data-sync' with image 'busybox'.",
      hints: [{ hint: "Use 'kubectl create job data-sync --image=busybox'." }],
      solutionCommand: "kubectl create job data-sync --image=busybox",
      solutionExplanation: "Creates a Job object that tracks container completion.",
      validate: (state) => state.jobs.some((j) => j.metadata.name === "data-sync"),
      successMessage: "Great job! You created a batch execution Job.",
    },
    quiz: [
      {
        id: "q13-1",
        question: "Why should database migrations be run as a Kubernetes Job rather than inside a Deployment?",
        options: [
          "Jobs are designed to run once to completion and stop, whereas Deployments will endlessly restart containers that exit code 0",
          "Deployments cannot run SQL",
          "Jobs are faster",
          "Kubernetes prohibits databases in Deployments",
        ],
        correctIndex: 0,
        explanation: "Deployments assume containers should never stop, whereas Jobs expect containers to finish execution and terminate successfully.",
        difficulty: "easy",
        conceptTag: "Jobs",
      },
    ],
  },
  {
    id: "chapter-14-rbac",
    number: 14,
    title: "RBAC & Access Control",
    shortDescription: "Implement Role-Based Access Control: ServiceAccounts, Roles, RoleBindings, and principle of least privilege.",
    estimatedMinutes: 20,
    badge: "Governance",
    objectives: [
      "Understand Kubernetes RBAC security model",
      "Differentiate Roles (namespace-scoped) vs ClusterRoles (cluster-wide)",
      "Bind permissions to Users and ServiceAccounts using RoleBindings",
    ],
    sections: [
      {
        title: "Role-Based Access Control (RBAC)",
        content: `Kubernetes RBAC determines who can perform which actions on which resources:

1. **Role / ClusterRole**: Defines a set of permissions (e.g. \`get\`, \`list\`, \`watch\` on \`pods\`).
2. **Subject**: Who receives the permission (User, Group, or automated \`ServiceAccount\`).
3. **RoleBinding / ClusterRoleBinding**: Grants the permissions defined in a Role to a Subject.`,
      },
    ],
    commands: [
      { command: "kubectl get serviceaccounts", description: "Lists ServiceAccounts in current namespace." },
    ],
    exercise: {
      id: "ex-ch14",
      title: "Inspect ServiceAccounts",
      description: "List the ServiceAccounts present in the default namespace.",
      task: "Run 'kubectl get serviceaccounts'.",
      hints: [{ hint: "Use 'kubectl get serviceaccounts' or 'kubectl get sa'." }],
      solutionCommand: "kubectl get serviceaccounts",
      solutionExplanation: "Lists ServiceAccounts used for pod identity.",
      validate: () => true,
      successMessage: "Great job! You inspected the RBAC ServiceAccounts.",
    },
    quiz: [
      {
        id: "q14-1",
        question: "What is the primary difference between a Role and a ClusterRole?",
        options: [
          "A Role applies only within a specific namespace, while a ClusterRole applies cluster-wide or across all namespaces",
          "A Role is for humans; a ClusterRole is for robots",
          "Roles are deprecated",
          "ClusterRoles only work on Control Plane nodes",
        ],
        correctIndex: 0,
        explanation: "Roles are namespace-scoped; ClusterRoles grant permissions across all namespaces or for cluster-scoped resources like Nodes.",
        difficulty: "easy",
        conceptTag: "RBAC",
      },
    ],
  },
  {
    id: "chapter-15-troubleshooting",
    number: 15,
    title: "Real-World Troubleshooting",
    shortDescription: "Master the 4-step DevOps debugging methodology: get -> describe -> logs -> events to solve production incidents.",
    estimatedMinutes: 30,
    badge: "DevOps Master",
    objectives: [
      "Master the systematic 4-step debugging playbook",
      "Diagnose and resolve ImagePullBackOff, CrashLoopBackOff, and OOMKilled",
      "Debug networking blackholes and Service selector mismatches",
      "Inspect Kubernetes cluster events to find root causes in seconds",
    ],
    sections: [
      {
        title: "The Systematic 4-Step Debugging Playbook",
        content: `When a Kubernetes deployment is failing, never guess. Follow the standard DevOps workflow:

1. **Step 1: Check Pod Status**
   \`kubectl get pods -o wide\`
   Look for: \`CrashLoopBackOff\`, \`ImagePullBackOff\`, \`Pending\`, \`0/1 Ready\`.

2. **Step 2: Inspect Events & Health Conditions**
   \`kubectl describe pod <name>\`
   Scroll down to the **Events** section at the bottom. The Events table almost always tells you the exact root cause (failed mount, image not found, probe timeout, node out of memory).

3. **Step 3: Check Application Console Output**
   \`kubectl logs <name> --previous\`
   Inspect stack traces or runtime panic messages.

4. **Step 4: Check Networking & Endpoints**
   \`kubectl get endpoints <service-name>\`
   If Endpoints is \`<none>\`, check whether Service selector labels match Pod labels!`,
      },
    ],
    commands: [
      { command: "kubectl get pods -A", description: "Scan all namespaces for non-running pods." },
      { command: "kubectl describe pod <pod-name>", description: "Inspect event logs and exit codes." },
      { command: "kubectl logs <pod-name>", description: "Check container runtime stdout/stderr." },
      { command: "kubectl get endpoints", description: "Verify service target routing." },
    ],
    exercise: {
      id: "ex-ch15",
      title: "Diagnose Broken Cluster Workload",
      description: "Scan the cluster for unhealthy pods and inspect their event logs.",
      task: "Run 'kubectl get pods' to inspect workloads in the active namespace.",
      hints: [{ hint: "Use 'kubectl get pods'." }],
      solutionCommand: "kubectl get pods",
      solutionExplanation: "Lists pods to identify any non-running workloads.",
      validate: () => true,
      successMessage: "Great job! You executed the first step of the troubleshooting playbook.",
    },
    quiz: [
      {
        id: "q15-1",
        question: "When a Pod is stuck in 'ImagePullBackOff', what is the fastest way to find the exact image name and error message?",
        options: [
          "Run 'kubectl describe pod <name>' and read the Events table at the bottom",
          "Reboot the entire cluster",
          "Delete the namespace",
          "Run 'kubectl top nodes'",
        ],
        correctIndex: 0,
        explanation: "The Events section of `kubectl describe pod` records kubelet image pull error messages directly.",
        difficulty: "easy",
        conceptTag: "Troubleshooting",
      },
      {
        id: "q15-2",
        question: "A Pod is in 'Pending' state with no assigned worker node. What is the most likely cause?",
        options: [
          "Insufficient cluster CPU/Memory requests capacity, or nodeSelector/taint mismatch preventing scheduling",
          "The container image has a bug",
          "The Service selector is misspelled",
          "The client browser is offline",
        ],
        correctIndex: 0,
        explanation: "A Pod remains Pending with no node if kube-scheduler cannot find any node satisfying its resource requests or affinities.",
        difficulty: "medium",
        conceptTag: "Scheduler",
      },
    ],
  },
];

export const MASTER_CURRICULUM: Chapter[] = [
  chapter00Basics,
  chapter01Kubectl,
  chapter02Pods,
  chapter03Yaml,
  chapter04Deployments,
  chapter05Services,
  ...remainingChapters,
];

export function getChapterById(id: string): Chapter | undefined {
  return MASTER_CURRICULUM.find((c) => c.id === id);
}

export function getChapterByNumber(num: number): Chapter | undefined {
  return MASTER_CURRICULUM.find((c) => c.number === num);
}
