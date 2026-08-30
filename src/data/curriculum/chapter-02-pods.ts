import { Chapter } from "./types";

export const chapter02Pods: Chapter = {
  id: "chapter-02-pods",
  number: 2,
  title: "Pods & Container Lifecycle",
  shortDescription: "Explore the atomic building block of Kubernetes: creating pods, inspecting logs, running interactive shells, and tracking status transitions.",
  estimatedMinutes: 20,
  badge: "Workloads",
  objectives: [
    "Understand what a Pod is and why Kubernetes uses Pods rather than raw containers",
    "Create and run Pods using `kubectl run`",
    "Inspect Pod details, container statuses, and events using `kubectl describe`",
    "Stream live container logs using `kubectl logs` and run interactive commands with `kubectl exec`",
    "Learn the Pod lifecycle: Pending, ContainerCreating, Running, CrashLoopBackOff, ImagePullBackOff, Terminating",
  ],
  sections: [
    {
      title: "What is a Pod?",
      content: `A **Pod** represents a single instance of a running process in your cluster. It is the smallest and simplest unit in the Kubernetes object model that you create or deploy.

Key Characteristics of a Pod:
1. **Shared Network Namespace**: All containers inside a single Pod share the same IP address and port space. They can communicate with each other over \`localhost\`.
2. **Shared Storage**: Containers in a Pod can share mounted volumes to exchange files.
3. **Co-scheduling**: All containers in a Pod are always scheduled together onto the exact same Worker Node.

Why not deploy containers directly?
Real-world enterprise applications often need supporting helper processes (e.g., logging sidecars, proxy caches, SSL terminators, metrics forwarders) running intimately alongside the main application container. The Pod abstraction models this tightly-coupled group.`,
    },
    {
      title: "Pod Lifecycle & Statuses",
      content: `A Pod transitions through several lifecycle phases:

• **Pending**: The Pod specification has been accepted by the API server, but one or more containers have not been created. This includes time waiting to be scheduled as well as downloading images over the network.
• **ContainerCreating**: The node kubelet is pulling the container image and setting up container namespaces and networking.
• **Running**: The Pod has been bound to a node, and all containers have been created. At least one container is currently running or starting.
• **ImagePullBackOff / ErrImagePull**: Kubelet cannot pull the specified container image (e.g., misspelled image name, invalid tag, or private repo auth failure).
• **CrashLoopBackOff**: The container starts, encounters an unhandled runtime error, exits with a non-zero exit code, and kubelet restarts it with an exponential back-off delay.
• **Completed / Succeeded**: All containers in the Pod have voluntarily terminated with exit code 0 (common for batch Jobs).`,
    },
    {
      title: "Inspecting, Logs, and Exec",
      content: `Kubernetes provides rich tools for interacting with live Pods:

• **kubectl logs <pod-name>**: Streams stdout and stderr console output emitted by the container.
• **kubectl exec -it <pod-name> -- <cmd>**: Executes a command directly inside the container namespace (e.g. \`sh\`, \`curl\`, \`env\`).
• **kubectl delete pod <pod-name>**: Gracefully signals the container (SIGTERM), waits for the termination grace period (default 30s), and cleans up.`,
    },
  ],
  commands: [
    {
      command: "kubectl run nginx --image=nginx",
      description: "Creates and starts an individual Pod named 'nginx' running the official Nginx image.",
      sampleOutput: `pod/nginx created`,
    },
    {
      command: "kubectl describe pod nginx",
      description: "Displays complete configuration, IP, status conditions, and recent event logs for pod 'nginx'.",
    },
    {
      command: "kubectl logs nginx",
      description: "Fetches container output logs.",
    },
    {
      command: "kubectl exec -it nginx -- /bin/sh",
      description: "Opens an interactive shell session inside the pod's container.",
    },
  ],
  exercise: {
    id: "ex-ch02",
    title: "Launch and Inspect an Nginx Pod",
    description: "Practice creating your first Pod and verifying its running state.",
    task: "Create a Pod named 'web-pod' running the image 'nginx'.",
    hints: [
      { hint: "Use the 'kubectl run' command." },
      { hint: "Specify the pod name as 'web-pod' and flag '--image=nginx'." },
    ],
    solutionCommand: "kubectl run web-pod --image=nginx",
    solutionExplanation: "'kubectl run web-pod --image=nginx' tells the API server to create a standalone Pod object and schedule it onto a worker node.",
    validate: (state) => state.pods.some((p) => p.metadata.name === "web-pod" && p.status.phase === "Running"),
    successMessage: "Great job! Your 'web-pod' was successfully scheduled, allocated an IP, and is now Running.",
  },
  quiz: [
    {
      id: "q02-1",
      question: "How do multiple containers running within the same Pod communicate with each other?",
      options: [
        "Via localhost and shared network ports",
        "Via public internet DNS",
        "They cannot communicate directly",
        "Through an external LoadBalancer only",
      ],
      correctIndex: 0,
      explanation: "Containers in the same Pod share the same network namespace and IP, enabling localhost communication.",
      difficulty: "easy",
      conceptTag: "Networking",
    },
    {
      id: "q02-2",
      question: "What does the 'ImagePullBackOff' status indicate?",
      options: [
        "The Pod ran out of CPU memory",
        "Kubelet failed to pull the container image from the registry (e.g. invalid name/tag or auth failure)",
        "The application crashed on startup",
        "The cluster is out of disk space",
      ],
      correctIndex: 1,
      explanation: "ImagePullBackOff means Kubernetes is waiting with exponential backoff after failing to download the image.",
      difficulty: "easy",
      conceptTag: "Troubleshooting",
    },
    {
      id: "q02-3",
      question: "What does 'CrashLoopBackOff' mean?",
      options: [
        "The container started, crashed/exited, and Kubernetes is repeatedly attempting to restart it with an increasing delay",
        "The worker node hardware crashed",
        "The YAML file had invalid syntax",
        "The network cable was unplugged",
      ],
      correctIndex: 0,
      explanation: "CrashLoopBackOff occurs when a container repeatedly terminates unexpectedly, triggering restart backoff.",
      difficulty: "easy",
      conceptTag: "Troubleshooting",
    },
    {
      id: "q02-4",
      question: "If you delete a standalone Pod created with 'kubectl run', will Kubernetes recreate it automatically?",
      options: [
        "Yes, Kubernetes always recreates all Pods",
        "No, standalone Pods have no controller (like a Deployment or ReplicaSet) to manage desired state",
        "Only if the node has more than 4GB of RAM",
        "Yes, after a 5 minute timeout",
      ],
      correctIndex: 1,
      explanation: "Standalone Pods lack self-healing. Only higher-level controllers (Deployments, StatefulSets) recreate lost Pods.",
      difficulty: "medium",
      conceptTag: "Self-Healing",
    },
    {
      id: "q02-5",
      question: "Which command allows you to view stdout/stderr output from a pod named 'api'?",
      options: ["kubectl inspect api", "kubectl cat api", "kubectl logs api", "kubectl print api"],
      correctIndex: 2,
      explanation: "'kubectl logs <pod-name>' prints container output streams.",
      difficulty: "easy",
      conceptTag: "CLI",
    },
    {
      id: "q02-6",
      question: "How do you specify a container image when using 'kubectl run'?",
      options: ["-i <image>", "--image=<image>", "--docker=<image>", "--template=<image>"],
      correctIndex: 1,
      explanation: "The '--image' flag specifies the container image to run.",
      difficulty: "easy",
      conceptTag: "CLI Flags",
    },
    {
      id: "q02-7",
      question: "Can two containers inside the SAME Pod listen on the exact SAME TCP port (e.g. port 80)?",
      options: [
        "Yes, because they are different containers",
        "No, because they share the same network namespace and IP address, causing a port conflict",
        "Only if they use UDP instead",
        "Yes, if they are in different namespaces",
      ],
      correctIndex: 1,
      explanation: "Because containers in a Pod share the network IP, port bindings must be unique within the Pod.",
      difficulty: "medium",
      conceptTag: "Networking",
    },
    {
      id: "q02-8",
      question: "What is the default container restart policy for a Pod in Kubernetes?",
      options: ["Never", "OnFailure", "Always", "UnlessStopped"],
      correctIndex: 2,
      explanation: "The default `restartPolicy` for Pods is `Always`.",
      difficulty: "medium",
      conceptTag: "Restart Policy",
    },
    {
      id: "q02-9",
      question: "Which command opens an interactive shell inside a container in pod 'nginx'?",
      options: [
        "kubectl ssh nginx",
        "kubectl exec -it nginx -- /bin/sh",
        "kubectl connect nginx",
        "kubectl attach-shell nginx",
      ],
      correctIndex: 1,
      explanation: "'kubectl exec -it <pod> -- <cmd>' runs an interactive shell session using TTY and stdin streams.",
      difficulty: "easy",
      conceptTag: "Exec",
    },
    {
      id: "q02-10",
      question: "What is the primary purpose of the 'Sidecar' container pattern?",
      options: [
        "To replace the main application container",
        "To enhance or augment the primary application container (e.g., logging, metrics, proxy) without changing app code",
        "To run Windows software on Linux nodes",
        "To manage cluster backups",
      ],
      correctIndex: 1,
      explanation: "Sidecar containers run alongside the main application to handle auxiliary concerns such as log shipping, telemetry, and proxying.",
      difficulty: "medium",
      conceptTag: "Design Patterns",
    },
  ],
};
