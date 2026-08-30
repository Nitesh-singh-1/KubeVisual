import { Chapter } from "./types";

export const chapter04Deployments: Chapter = {
  id: "chapter-04-deployments",
  number: 4,
  title: "Deployments & Scaling",
  shortDescription: "Understand how Deployments manage ReplicaSets, orchestrate zero-downtime rolling updates, and enable automatic self-healing.",
  estimatedMinutes: 25,
  badge: "High Availability",
  objectives: [
    "Understand the hierarchy: `Deployment -> ReplicaSet -> Pods`",
    "Create deployments with `kubectl create deployment`",
    "Scale workloads up and down using `kubectl scale`",
    "Execute zero-downtime rolling updates and observe revision histories with `kubectl rollout`",
    "Perform instant rollbacks when a new release contains bugs with `kubectl rollout undo`",
  ],
  sections: [
    {
      title: "Why Pods Alone Are Not Enough",
      content: `If you run a standalone Pod and its Worker Node fails, that Pod is lost forever.

A **Deployment** provides declarative updates for Pods and ReplicaSets:
• **Self-Healing**: If a Pod crashes or node dies, the Deployment controller immediately creates a replacement.
• **Replication & Scaling**: You declare how many instances (\`replicas\`) you want, and Kubernetes scales Pods across nodes.
• **Zero-Downtime Rolling Updates**: When you update a container image, Deployments create a new ReplicaSet, progressively launching new Pods and waiting for them to become healthy before terminating old Pods.
• **Rollbacks**: If a newly deployed image crashes, you can rollback to any previous revision with a single command.`,
      diagram: `
+-------------------------------------------------------------+
|                      DEPLOYMENT: web                        |
|                     (Desired: 3 Replicas)                   |
+------------------------------+------------------------------+
                               |
                               v
+-------------------------------------------------------------+
|                    REPLICASET: web-7c98b                    |
+--------------+---------------+---------------+--------------+
               |               |               |
               v               v               v
        +--------------+ +--------------+ +--------------+
        |   Pod: web-1 | |   Pod: web-2 | |   Pod: web-3 |
        +--------------+ +--------------+ +--------------+
`,
    },
    {
      title: "Scaling & Rolling Updates",
      content: `Scaling a Deployment is instantaneous:
\`\`\`bash
kubectl scale deployment web --replicas=5
\`\`\`

When performing a rolling update:
\`\`\`bash
kubectl set image deployment/web nginx=nginx:1.25.0
kubectl rollout status deployment web
\`\`\`

If an issue occurs during rollout:
\`\`\`bash
kubectl rollout history deployment web
kubectl rollout undo deployment web
\`\`\``,
    },
  ],
  commands: [
    {
      command: "kubectl create deployment web --image=nginx --replicas=3",
      description: "Creates an Nginx deployment with 3 desired replica pods.",
      sampleOutput: `deployment.apps/web created`,
    },
    {
      command: "kubectl scale deployment web --replicas=5",
      description: "Scales the desired replica count from 3 to 5.",
      sampleOutput: `deployment.apps/web scaled`,
    },
    {
      command: "kubectl rollout status deployment web",
      description: "Tracks the progress of a rolling update in real-time.",
    },
    {
      command: "kubectl rollout undo deployment web",
      description: "Rolls back to the previous deployment revision.",
    },
  ],
  exercise: {
    id: "ex-ch04",
    title: "Scale a Deployment to 3 Replicas",
    description: "Create a deployment named 'nginx-deploy' and scale it up to 3 replicas.",
    task: "Create deployment 'nginx-deploy' with image 'nginx', then scale it to 3 replicas.",
    hints: [
      { hint: "Use 'kubectl create deployment nginx-deploy --image=nginx'." },
      { hint: "Scale it using 'kubectl scale deployment nginx-deploy --replicas=3'." },
    ],
    solutionCommand: "kubectl create deployment nginx-deploy --image=nginx && kubectl scale deployment nginx-deploy --replicas=3",
    solutionExplanation: "Deployments manage ReplicaSets which ensure the requested replica count is maintained.",
    validate: (state) => {
      const dep = state.deployments.find((d) => d.metadata.name === "nginx-deploy");
      return dep !== undefined && dep.spec.replicas === 3 && dep.status.readyReplicas === 3;
    },
    successMessage: "Great job! You created a Deployment and scaled it up to 3 healthy replicas.",
  },
  quiz: [
    {
      id: "q04-1",
      question: "What intermediate Kubernetes controller sits between a Deployment and its managed Pods?",
      options: ["DaemonSet", "ReplicaSet", "StatefulSet", "Service"],
      correctIndex: 1,
      explanation: "Deployments manage ReplicaSets, which directly supervise the creation and deletion of Pods.",
      difficulty: "easy",
      conceptTag: "Architecture",
    },
    {
      id: "q04-2",
      question: "Which command scales a deployment named 'api' to 4 replicas?",
      options: [
        "kubectl resize deployment api 4",
        "kubectl scale deployment api --replicas=4",
        "kubectl set replicas deployment api 4",
        "kubectl expand deployment api to 4",
      ],
      correctIndex: 1,
      explanation: "'kubectl scale deployment <name> --replicas=<num>' adjusts the desired replica count.",
      difficulty: "easy",
      conceptTag: "Scaling",
    },
    {
      id: "q04-3",
      question: "How does a RollingUpdate strategy achieve zero-downtime during application updates?",
      options: [
        "By killing all old Pods first, then starting new ones",
        "By gradually creating new version Pods and waiting for them to become Ready before terminating old version Pods",
        "By routing all traffic to a maintenance page",
        "By doubling the RAM on worker nodes",
      ],
      correctIndex: 1,
      explanation: "Rolling updates incrementally replace instances of the previous version with the new version without interrupting service.",
      difficulty: "easy",
      conceptTag: "Rolling Updates",
    },
    {
      id: "q04-4",
      question: "Which command instantly rolls back a failed deployment to its previous stable revision?",
      options: ["kubectl rollout undo deployment <name>", "kubectl revert deployment <name>", "kubectl restore deployment <name>", "kubectl back deployment <name>"],
      correctIndex: 0,
      explanation: "'kubectl rollout undo deployment <name>' reverts the template to the prior revision.",
      difficulty: "easy",
      conceptTag: "Rollbacks",
    },
    {
      id: "q04-5",
      question: "What happens if one of the Pods in a 3-replica Deployment crashes?",
      options: [
        "The application remains at 2 replicas forever",
        "The ReplicaSet controller detects the deficit (2 actual vs 3 desired) and immediately creates a replacement Pod",
        "The entire Deployment is deleted",
        "All other Pods crash simultaneously",
      ],
      correctIndex: 1,
      explanation: "The core reconciliation loop of the ReplicaSet controller guarantees desired replica counts are restored.",
      difficulty: "easy",
      conceptTag: "Self-Healing",
    },
    {
      id: "q04-6",
      question: "What field in a Deployment spec establishes the link to the Pods it manages?",
      options: ["spec.selector.matchLabels", "spec.ports", "metadata.uid", "spec.restartPolicy"],
      correctIndex: 0,
      explanation: "Deployments use label selectors (`matchLabels`) to identify and manage their Pods.",
      difficulty: "medium",
      conceptTag: "Selectors",
    },
    {
      id: "q04-7",
      question: "Which command inspects the revision history of a Deployment?",
      options: ["kubectl rollout history deployment <name>", "kubectl git log deployment <name>", "kubectl version history <name>", "kubectl track deployment <name>"],
      correctIndex: 0,
      explanation: "'kubectl rollout history deployment <name>' lists past deployment revisions and change causes.",
      difficulty: "easy",
      conceptTag: "CLI",
    },
    {
      id: "q04-8",
      question: "What two parameters control the speed and safety of a RollingUpdate strategy?",
      options: [
        "maxSurge and maxUnavailable",
        "minMemory and maxMemory",
        "maxPods and minNodes",
        "timeoutSeconds and intervalSeconds",
      ],
      correctIndex: 0,
      explanation: "`maxSurge` (how many extra pods can exist above desired count) and `maxUnavailable` (how many pods can be offline during rollout) control rollout velocity.",
      difficulty: "medium",
      conceptTag: "RollingUpdate Parameters",
    },
    {
      id: "q04-9",
      question: "What happens to the old ReplicaSet when a new Deployment revision completes rollout?",
      options: [
        "It is permanently deleted from the cluster",
        "Its replica count is scaled to 0, but it is kept in the cluster to facilitate rapid rollbacks",
        "It is migrated to another namespace",
        "It is converted into a CronJob",
      ],
      correctIndex: 1,
      explanation: "Old ReplicaSets are scaled to 0 replicas and retained according to `spec.revisionHistoryLimit` for instant rollback capability.",
      difficulty: "medium",
      conceptTag: "Revisions",
    },
    {
      id: "q04-10",
      question: "If you want all existing Pods deleted before any new Pods are created, which deployment strategy should you use?",
      options: ["Recreate", "RollingUpdate", "Canary", "BlueGreen"],
      correctIndex: 0,
      explanation: "The `Recreate` strategy terminates all existing Pods before creating new ones (introduces downtime but avoids multiple versions running concurrently).",
      difficulty: "medium",
      conceptTag: "Deployment Strategies",
    },
  ],
};
