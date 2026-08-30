import { Chapter } from "./types";

export const chapter01Kubectl: Chapter = {
  id: "chapter-01-kubectl",
  number: 1,
  title: "kubectl Fundamentals",
  shortDescription: "Master the official Kubernetes CLI: syntax, commands, resource types, flags, and contextual exploration.",
  estimatedMinutes: 20,
  badge: "CLI Skills",
  objectives: [
    "Understand the standard anatomy of a kubectl command: `kubectl [verb] [resource] [name] [flags]`",
    "Learn core exploration commands: `get`, `describe`, `explain`, `config`",
    "Use output format flags (`-o wide`, `-o yaml`, `-o json`) and namespace flags (`-n`, `-A`)",
    "Discover built-in documentation for API fields using `kubectl explain`",
  ],
  sections: [
    {
      title: "The Anatomy of a kubectl Command",
      content: `\`kubectl\` is the official command-line interface for communicating with the Kubernetes API server.

Every standard command follows this structure:

\`\`\`bash
kubectl [command/verb] [resource_type] [resource_name] [flags]
\`\`\`

Examples:
• \`kubectl get pods\` $\\rightarrow$ verb = get, resource = pods
• \`kubectl describe pod nginx\` $\\rightarrow$ verb = describe, resource = pod, name = nginx
• \`kubectl get pods -n dev -o wide\` $\\rightarrow$ verb = get, resource = pods, flags = \`-n dev\`, \`-o wide\`

Common Verbs:
• **get**: Display one or many resources in tabular format
• **describe**: Show detailed internal state, conditions, and recent events
• **create / run**: Imperatively create a new resource
• **apply**: Declaratively create or update resources from YAML/JSON files
• **delete**: Remove resources from the cluster
• **logs**: Print stdout/stderr logs from a container
• **exec**: Execute an interactive shell command inside a container`,
      realK8sComparison: "In real Kubernetes, kubectl reads your `~/.kube/config` file to locate the cluster API server endpoint and TLS client certificates. In this playground, kubectl communicates directly with the in-memory simulated cluster engine.",
    },
    {
      title: "Exploration & Output Formatting",
      content: `By default, \`kubectl get\` prints a concise summary table.

You can customize the output using flags:
• **-o wide**: Appends additional columns such as Pod IP, Assigned Node, and Container Images.
• **-o yaml**: Serializes the live resource object into pure YAML format.
• **-o json**: Serializes the live resource object into JSON format.
• **-A / --all-namespaces**: Lists resources across every namespace in the cluster.
• **-l / --selector**: Filters resources matching specific label key-value pairs (e.g. \`-l app=frontend\`).`,
    },
    {
      title: "Interactive Documentation: kubectl explain",
      content: `Kubernetes has hundreds of configuration fields. You never need to memorize them all because \`kubectl explain\` provides built-in schema documentation right from the CLI:

\`\`\`bash
kubectl explain pod
kubectl explain pod.spec
kubectl explain pod.spec.containers
kubectl explain deployment.spec.strategy
\`\`\``,
    },
  ],
  commands: [
    {
      command: "kubectl get pods",
      description: "List all pods in the active namespace.",
      sampleOutput: `No resources found in default namespace.`,
    },
    {
      command: "kubectl get namespaces",
      description: "Lists all logical isolation boundaries in the cluster.",
      sampleOutput: `NAME              STATUS   AGE
default           Active   3d
kube-system       Active   3d
kube-public       Active   3d
kube-node-lease   Active   3d`,
    },
    {
      command: "kubectl explain pod.spec.containers",
      description: "View documentation and schema fields for container definitions.",
    },
  ],
  exercise: {
    id: "ex-ch01",
    title: "Explore Cluster Namespaces",
    description: "Practice using kubectl get to discover the logical boundaries defined in the cluster.",
    task: "Run the command to list all namespaces present in the cluster.",
    hints: [
      { hint: "Use the 'get' verb with kubectl." },
      { hint: "The resource name is 'namespaces' or alias 'ns'." },
    ],
    solutionCommand: "kubectl get namespaces",
    solutionExplanation: "'kubectl get namespaces' queries the API server for all Namespace resources.",
    validate: (state) => state.namespaces.length >= 2,
    successMessage: "Awesome! You retrieved all cluster namespaces and verified the standard kube-system and default boundaries.",
  },
  quiz: [
    {
      id: "q01-1",
      question: "Which flag allows listing resources across all namespaces simultaneously?",
      options: ["--all-resources", "-A or --all-namespaces", "--global", "-a"],
      correctIndex: 1,
      explanation: "'-A' or '--all-namespaces' lists matching resources across all namespaces.",
      difficulty: "easy",
      conceptTag: "Flags",
    },
    {
      id: "q01-2",
      question: "What is the primary difference between 'kubectl get' and 'kubectl describe'?",
      options: [
        "'get' deletes resources, while 'describe' creates them",
        "'get' prints a concise tabular summary, while 'describe' provides exhaustive details, health status, and events",
        "'get' only works for Pods, while 'describe' only works for Services",
        "There is no difference; they are aliases",
      ],
      correctIndex: 1,
      explanation: "'describe' queries the API server and aggregates detailed metrics, conditions, container statuses, and related events.",
      difficulty: "easy",
      conceptTag: "kubectl Verbs",
    },
    {
      id: "q01-3",
      question: "Which command prints the documentation and field specifications for Kubernetes resources directly in your terminal?",
      options: ["kubectl man", "kubectl help-all", "kubectl explain", "kubectl docs"],
      correctIndex: 2,
      explanation: "'kubectl explain <resource>.<field>' inspects the OpenAPI schema of the cluster to display documentation.",
      difficulty: "medium",
      conceptTag: "Documentation",
    },
    {
      id: "q01-4",
      question: "How do you view Pod IPs and assigned Worker Nodes without switching to YAML output?",
      options: ["kubectl get pods -o wide", "kubectl get pods --details", "kubectl show pods ip", "kubectl get pods -v 9"],
      correctIndex: 0,
      explanation: "'-o wide' appends extra columns (IP, Node, Nominated Node) to the standard get output.",
      difficulty: "easy",
      conceptTag: "Formatting",
    },
    {
      id: "q01-5",
      question: "What short alias can you use for 'deployments'?",
      options: ["dep", "deploy", "dpl", "dp"],
      correctIndex: 1,
      explanation: "Kubernetes registers short aliases: 'po' for pods, 'deploy' for deployments, 'svc' for services, 'ns' for namespaces, 'no' for nodes.",
      difficulty: "easy",
      conceptTag: "Aliases",
    },
    {
      id: "q01-6",
      question: "Which command prints the current active Kubernetes context?",
      options: ["kubectl config current-context", "kubectl get context", "kubectl context status", "kubectl cluster current"],
      correctIndex: 0,
      explanation: "'kubectl config current-context' reads the active context configuration from kubeconfig.",
      difficulty: "medium",
      conceptTag: "Kubeconfig",
    },
    {
      id: "q01-7",
      question: "If you want to filter pods with label 'tier=backend', which flag should you use?",
      options: ["--filter tier=backend", "-l tier=backend", "--where tier=backend", "-f tier=backend"],
      correctIndex: 1,
      explanation: "'-l' or '--selector' filters Kubernetes resources by label selectors.",
      difficulty: "medium",
      conceptTag: "Selectors",
    },
    {
      id: "q01-8",
      question: "How can you view the raw YAML definition of a running Pod named 'frontend'?",
      options: ["kubectl get pod frontend -o yaml", "kubectl export pod frontend", "kubectl yaml pod frontend", "kubectl cat pod frontend"],
      correctIndex: 0,
      explanation: "'kubectl get <resource> <name> -o yaml' outputs the live Kubernetes object serialized in YAML format.",
      difficulty: "easy",
      conceptTag: "YAML Export",
    },
    {
      id: "q01-9",
      question: "What happens when you run 'kubectl get pods' if no Pods exist in the current namespace?",
      options: [
        "The cluster crashes",
        "It outputs 'No resources found in default namespace.' with exit code 0",
        "It generates an error with exit code 1",
        "It automatically creates an nginx pod",
      ],
      correctIndex: 1,
      explanation: "kubectl gracefully informs the user that no matching resources were found in the specified namespace.",
      difficulty: "easy",
      conceptTag: "CLI Output",
    },
    {
      id: "q01-10",
      question: "Which file does kubectl look for by default to find authentication and cluster connection details on a developer's computer?",
      options: ["/etc/kubernetes.json", "~/.kube/config", "~/.k8s/auth.yaml", "/var/run/k8s/token"],
      correctIndex: 1,
      explanation: "The default kubeconfig file location is `$HOME/.kube/config` (or referenced by the KUBECONFIG environment variable).",
      difficulty: "medium",
      conceptTag: "Kubeconfig",
    },
  ],
};
