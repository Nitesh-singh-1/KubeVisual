import { Chapter } from "./types";

export const chapter03Yaml: Chapter = {
  id: "chapter-03-yaml",
  number: 3,
  title: "Declarative YAML & Manifests",
  shortDescription: "Understand the 4 required top-level fields of every Kubernetes manifest and master `kubectl apply -f` workflows.",
  estimatedMinutes: 20,
  badge: "Declarative GitOps",
  objectives: [
    "Learn the 4 essential top-level YAML keys: `apiVersion`, `kind`, `metadata`, and `spec`",
    "Understand the power of Infrastructure-as-Code and GitOps using YAML manifests",
    "Apply declarative configurations using `kubectl apply -f`",
    "Inspect and compare `kubectl apply` vs imperative CLI commands",
  ],
  sections: [
    {
      title: "The 4 Essential Fields of Every Kubernetes Manifest",
      content: `In production environments, you almost never create resources using ad-hoc imperative CLI commands. Instead, you declare your desired cluster state in version-controlled **YAML manifests**.

Every Kubernetes YAML file requires four foundational top-level fields:

\`\`\`yaml
apiVersion: v1
kind: Pod
metadata:
  name: web-app
  labels:
    app: web-app
spec:
  containers:
    - name: nginx-container
      image: nginx:1.25.0
      ports:
        - containerPort: 80
\`\`\`

1. **apiVersion**: Which version of the Kubernetes API you are using to create this object (e.g. \`v1\` for Pods/Services, \`apps/v1\` for Deployments).
2. **kind**: What kind of object you want to create (e.g. \`Pod\`, \`Deployment\`, \`Service\`, \`ConfigMap\`).
3. **metadata**: Data that helps uniquely identify the object, including a \`name\` string, optional \`namespace\`, and \`labels\` (key-value tags).
4. **spec**: The exact desired state of the object (what containers, images, ports, replicas, environment variables, or volumes should exist).`,
    },
    {
      title: "Applying Manifests with `kubectl apply`",
      content: `The primary declarative workflow command is:

\`\`\`bash
kubectl apply -f pod.yaml
\`\`\`

When you run \`kubectl apply\`:
• If the resource does not exist, Kubernetes creates it (\`pod/web-app created\`).
• If the resource already exists, Kubernetes calculates the diff between the previous configuration and the new file, patching only the changed fields in-place (\`pod/web-app configured\`).
• If nothing changed, Kubernetes reports \`pod/web-app unchanged\`.

To delete resources defined in a manifest:
\`\`\`bash
kubectl delete -f pod.yaml
\`\`\``,
    },
  ],
  commands: [
    {
      command: "kubectl apply -f pod.yaml",
      description: "Declaratively applies or updates resources defined in a YAML manifest.",
    },
    {
      command: "kubectl get pod web-app -o yaml",
      description: "Outputs the live, populated YAML representation from the cluster.",
    },
  ],
  exercise: {
    id: "ex-ch03",
    title: "Deploy a Pod via YAML",
    description: "Practice creating a Pod using declarative YAML.",
    task: "Apply a Pod manifest named 'declarative-pod' with image 'nginx'.",
    hints: [
      { hint: "You can write YAML in the YAML tab or use 'kubectl run declarative-pod --image=nginx'." },
      { hint: "Verify the metadata name is 'declarative-pod'." },
    ],
    solutionCommand: "kubectl run declarative-pod --image=nginx",
    solutionExplanation: "Applying the manifest creates the 'declarative-pod' object in the current namespace.",
    validate: (state) => state.pods.some((p) => p.metadata.name === "declarative-pod"),
    successMessage: "Excellent! You deployed a workload using declarative object definitions.",
  },
  quiz: [
    {
      id: "q03-1",
      question: "Which four top-level fields are required in every Kubernetes YAML manifest?",
      options: [
        "apiVersion, kind, metadata, spec",
        "name, image, port, replicas",
        "cluster, node, container, status",
        "header, body, footer, checksum",
      ],
      correctIndex: 0,
      explanation: "Every Kubernetes manifest requires apiVersion, kind, metadata, and spec.",
      difficulty: "easy",
      conceptTag: "YAML Fields",
    },
    {
      id: "q03-2",
      question: "What is the primary advantage of 'kubectl apply -f' over imperative commands like 'kubectl run'?",
      options: [
        "It runs faster on the CPU",
        "Declarative manifests can be stored in Git (GitOps), reviewed via Pull Requests, and reliably reproduced across environments",
        "It bypasses the API Server authentication",
        "It eliminates the need for container images",
      ],
      correctIndex: 1,
      explanation: "Declarative Infrastructure-as-Code stored in Git enables version control, audit trails, code reviews, and reproducible deployments.",
      difficulty: "easy",
      conceptTag: "GitOps",
    },
    {
      id: "q03-3",
      question: "What is the correct apiVersion for a Deployment in modern Kubernetes?",
      options: ["v1", "apps/v1", "extensions/v1beta1", "batch/v1"],
      correctIndex: 1,
      explanation: "Deployments reside under the `apps/v1` API group in modern Kubernetes.",
      difficulty: "medium",
      conceptTag: "apiVersion",
    },
    {
      id: "q03-4",
      question: "What does the 'metadata.labels' field do in a manifest?",
      options: [
        "Encrypts the Pod memory",
        "Attaches arbitrary key-value metadata tags used for grouping, filtering, and Service selector matching",
        "Sets the root password inside the container",
        "Configures CPU frequency limits",
      ],
      correctIndex: 1,
      explanation: "Labels are key-value pairs attached to objects, utilized by Services and Deployments to select and organize resources.",
      difficulty: "easy",
      conceptTag: "Labels",
    },
    {
      id: "q03-5",
      question: "What happens if you run 'kubectl apply -f' on a YAML file with no modifications since the last apply?",
      options: [
        "Kubernetes deletes the resource",
        "Kubernetes reports the resource is 'unchanged' without restarting containers",
        "The cluster throws a duplicate error",
        "The Pod is killed and recreated",
      ],
      correctIndex: 1,
      explanation: "kubectl apply calculates the three-way merge diff and identifies that actual state matches desired state.",
      difficulty: "medium",
      conceptTag: "Three-way Merge",
    },
    {
      id: "q03-6",
      question: "In YAML, how is list/array syntax represented under a key like 'containers'?",
      options: ["With square brackets or leading hyphen dashes (-)", "With curly braces", "With semicolons", "With XML tags"],
      correctIndex: 0,
      explanation: "YAML lists use leading hyphen dashes (-) for items or inline square brackets [item1, item2].",
      difficulty: "easy",
      conceptTag: "YAML Syntax",
    },
    {
      id: "q03-7",
      question: "Where in a YAML manifest do you define the desired container image, ports, and resource requests?",
      options: ["metadata", "status", "spec", "apiVersion"],
      correctIndex: 2,
      explanation: "The `spec` block describes the desired state, including containers, images, ports, and volume mounts.",
      difficulty: "easy",
      conceptTag: "PodSpec",
    },
    {
      id: "q03-8",
      question: "Can multiple Kubernetes manifests be combined in a single YAML file?",
      options: [
        "No, Kubernetes strictly allows 1 resource per file",
        "Yes, by separating distinct manifests with triple dashes ('---')",
        "Only if they are of the exact same kind",
        "Yes, by separating them with commas",
      ],
      correctIndex: 1,
      explanation: "The standard YAML document separator '---' allows chaining multiple Kubernetes resources in a single file.",
      difficulty: "easy",
      conceptTag: "Multi-doc YAML",
    },
    {
      id: "q03-9",
      question: "Which field is automatically populated and maintained by Kubernetes itself rather than written by the user in YAML?",
      options: ["spec", "metadata.name", "status", "kind"],
      correctIndex: 2,
      explanation: "The `status` field is populated by cluster controllers to reflect current runtime conditions and observed state.",
      difficulty: "medium",
      conceptTag: "Status Field",
    },
    {
      id: "q03-10",
      question: "How do you delete all resources defined inside a file called 'app-stack.yaml'?",
      options: ["kubectl rm -f app-stack.yaml", "kubectl delete -f app-stack.yaml", "kubectl drop app-stack.yaml", "kubectl clear app-stack.yaml"],
      correctIndex: 1,
      explanation: "'kubectl delete -f <file>' reads the resource kinds and names from the file and issues deletion requests.",
      difficulty: "easy",
      conceptTag: "CLI",
    },
  ],
};
