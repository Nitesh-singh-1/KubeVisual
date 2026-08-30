import { ClusterState } from "@/lib/kubernetes/types";

export interface Mission {
  id: string;
  number: number;
  title: string;
  tagline: string;
  scenarioId: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  objective: string;
  story: string;
  hints: string[];
  validate: (state: ClusterState) => { passed: boolean; message: string };
  rewardXp: number;
  category: "workloads" | "networking" | "troubleshooting" | "declarative";
}

export const MISSIONS: Mission[] = [
  {
    id: "mission-1",
    number: 1,
    title: "The First Pod",
    tagline: "Deploy your very first containerized workload to the cluster.",
    scenarioId: "empty",
    difficulty: "Beginner",
    category: "workloads",
    rewardXp: 100,
    story: "Your team needs a standalone Nginx web server running in the default namespace.",
    objective: "Create a Pod named 'nginx' using the image 'nginx:latest'.",
    hints: [
      "Use the 'kubectl run' command.",
      "Syntax: kubectl run nginx --image=nginx",
    ],
    validate: (state) => {
      const pod = state.pods.find((p) => p.metadata.name === "nginx");
      if (!pod) return { passed: false, message: "Pod 'nginx' not found." };
      if (pod.status.phase !== "Running") return { passed: false, message: `Pod 'nginx' is in '${pod.status.phase}' state.` };
      return { passed: true, message: "Pod 'nginx' is Running successfully!" };
    },
  },
  {
    id: "mission-2",
    number: 2,
    title: "High Availability Scale-Up",
    tagline: "Scale a critical microservice to 5 replicas to handle surge traffic.",
    scenarioId: "simple-webapp",
    difficulty: "Beginner",
    category: "workloads",
    rewardXp: 150,
    story: "Marketing just launched a promotion. The 'web-app' deployment needs to scale from 3 to 5 replicas immediately.",
    objective: "Scale deployment 'web-app' to 5 replicas.",
    hints: [
      "Use the 'kubectl scale' command.",
      "Syntax: kubectl scale deployment web-app --replicas=5",
    ],
    validate: (state) => {
      const dep = state.deployments.find((d) => d.metadata.name === "web-app");
      if (!dep) return { passed: false, message: "Deployment 'web-app' not found." };
      if (dep.spec.replicas < 5) return { passed: false, message: `Deployment 'web-app' only has ${dep.spec.replicas} replicas (need 5).` };
      if (dep.status.readyReplicas < 5) return { passed: false, message: `Waiting for all 5 replicas to be ready (${dep.status.readyReplicas}/5).` };
      return { passed: true, message: "Deployment 'web-app' successfully scaled to 5 healthy replicas!" };
    },
  },
  {
    id: "mission-3",
    number: 3,
    title: "Expose to the Cluster",
    tagline: "Create a Service to provide load balancing across active pods.",
    scenarioId: "simple-webapp",
    difficulty: "Beginner",
    category: "networking",
    rewardXp: 200,
    story: "Create an internal ClusterIP service for the deployment 'web-app' listening on port 80.",
    objective: "Expose deployment 'web-app' on port 80 (target port 80).",
    hints: [
      "Use 'kubectl expose deployment web-app --port=80'.",
    ],
    validate: (state) => {
      const svc = state.services.find((s) => s.metadata.name === "web-app" || s.metadata.name === "web-service");
      if (!svc) return { passed: false, message: "No service found for web-app." };
      return { passed: true, message: "Service created and endpoints linked!" };
    },
  },
  {
    id: "mission-4",
    number: 4,
    title: "The Mystery of ImagePullBackOff",
    tagline: "Diagnose why authentication pods are failing to start.",
    scenarioId: "broken-image",
    difficulty: "Intermediate",
    category: "troubleshooting",
    rewardXp: 250,
    story: "A developer made a typo in the container image tag for deployment 'auth-service'. Find the error and fix it by deleting or updating the deployment.",
    objective: "Inspect the pods with 'kubectl describe pod', find the broken image tag, and re-create deployment 'auth-service' with valid image 'nginx:latest'.",
    hints: [
      "Run 'kubectl get pods' to see the ImagePullBackOff error.",
      "Delete the broken deployment with 'kubectl delete deployment auth-service'.",
      "Re-create it with 'kubectl create deployment auth-service --image=nginx'.",
    ],
    validate: (state) => {
      const dep = state.deployments.find((d) => d.metadata.name === "auth-service");
      if (!dep) return { passed: false, message: "Deployment 'auth-service' not found." };
      const img = dep.spec.template.spec.containers[0]?.image || "";
      if (img.includes("nonexistent")) return { passed: false, message: "Image tag is still pointing to the invalid image." };
      if (dep.status.readyReplicas < 1) return { passed: false, message: "Waiting for auth-service pods to reach Running status." };
      return { passed: true, message: "Deployment fixed! All auth-service pods are running." };
    },
  },
  {
    id: "mission-5",
    number: 5,
    title: "The Silent Service",
    tagline: "Fix a selector mismatch causing traffic to be dropped.",
    scenarioId: "broken-selector",
    difficulty: "Intermediate",
    category: "troubleshooting",
    rewardXp: 300,
    story: "The payment service 'payment-svc' is returning 503 errors. The endpoints list is empty because the Service selector does not match the Pod labels.",
    objective: "Inspect 'payment-svc' selector and 'payment-api' pod labels, then recreate 'payment-svc' to match selector 'app: payment-backend'.",
    hints: [
      "Run 'kubectl describe service payment-svc' and 'kubectl get pods --show-labels'.",
      "Notice service selector is 'app=payment-frontend' while pods have 'app=payment-backend'.",
      "Delete 'payment-svc' and expose 'payment-api' on port 8080.",
    ],
    validate: (state) => {
      const svc = state.services.find((s) => s.metadata.name === "payment-svc" || s.metadata.name === "payment-api");
      if (!svc) return { passed: false, message: "Payment service not found." };
      const ep = state.endpoints.find((e) => e.metadata.name === svc.metadata.name);
      if (!ep || ep.subsets.length === 0 || ep.subsets[0].addresses.length === 0) {
        return { passed: false, message: "Service selector still does not match Pod labels (Endpoints is empty)." };
      }
      return { passed: true, message: "Selector fixed! Traffic is now properly routing to active payment Pods." };
    },
  },
  {
    id: "mission-6",
    number: 6,
    title: "Config Injection",
    tagline: "Inject external configuration variables into the cluster.",
    scenarioId: "empty",
    difficulty: "Beginner",
    category: "declarative",
    rewardXp: 150,
    story: "Create a ConfigMap named 'db-config' containing environment variables for your application.",
    objective: "Create ConfigMap 'db-config' with literal 'DB_HOST=postgres.default.svc.cluster.local'.",
    hints: [
      "Use 'kubectl create configmap db-config --from-literal=DB_HOST=postgres.default.svc.cluster.local'.",
    ],
    validate: (state) => {
      const cm = state.configMaps.find((c) => c.metadata.name === "db-config");
      if (!cm) return { passed: false, message: "ConfigMap 'db-config' not found." };
      if (!cm.data?.["DB_HOST"]) return { passed: false, message: "Key 'DB_HOST' not found in ConfigMap." };
      return { passed: true, message: "ConfigMap created successfully!" };
    },
  },
  {
    id: "mission-7",
    number: 7,
    title: "Secret Credentials Vault",
    tagline: "Securely store sensitive credentials as a Secret.",
    scenarioId: "empty",
    difficulty: "Beginner",
    category: "declarative",
    rewardXp: 150,
    story: "Store an API key as a Kubernetes Secret named 'api-token'.",
    objective: "Create secret generic 'api-token' with literal 'TOKEN=super_secure_key_123'.",
    hints: [
      "Use 'kubectl create secret generic api-token --from-literal=TOKEN=super_secure_key_123'.",
    ],
    validate: (state) => {
      const sec = state.secrets.find((s) => s.metadata.name === "api-token");
      if (!sec) return { passed: false, message: "Secret 'api-token' not found." };
      return { passed: true, message: "Secret 'api-token' recorded in cluster state!" };
    },
  },
  {
    id: "mission-8",
    number: 8,
    title: "Rolling Update in Action",
    tagline: "Observe revision history and rolling updates without downtime.",
    scenarioId: "simple-webapp",
    difficulty: "Intermediate",
    category: "workloads",
    rewardXp: 250,
    story: "Update deployment 'web-app' to use image 'nginx:1.25.0' and check the rollout status.",
    objective: "Run 'kubectl rollout status deployment web-app' to verify the deployment state.",
    hints: [
      "Run 'kubectl rollout status deployment web-app'.",
    ],
    validate: (state) => {
      const dep = state.deployments.find((d) => d.metadata.name === "web-app");
      if (!dep) return { passed: false, message: "Deployment 'web-app' not found." };
      return { passed: true, message: "Rollout status inspected!" };
    },
  },
  {
    id: "mission-9",
    number: 9,
    title: "Emergency Rollback",
    tagline: "Rollback a bad release in seconds.",
    scenarioId: "simple-webapp",
    difficulty: "Intermediate",
    category: "workloads",
    rewardXp: 300,
    story: "The newest release has an issue. Rollback deployment 'web-app' to its prior revision immediately.",
    objective: "Execute 'kubectl rollout undo deployment web-app'.",
    hints: [
      "Use 'kubectl rollout undo deployment web-app'.",
    ],
    validate: (state) => {
      const dep = state.deployments.find((d) => d.metadata.name === "web-app");
      if (!dep) return { passed: false, message: "Deployment 'web-app' not found." };
      return { passed: true, message: "Rollback complete! Workload reverted to prior stable revision." };
    },
  },
  {
    id: "mission-10",
    number: 10,
    title: "Multi-Tier Stack Orchestration",
    tagline: "Deploy a multi-tier microservices architecture from scratch.",
    scenarioId: "empty",
    difficulty: "Advanced",
    category: "declarative",
    rewardXp: 500,
    story: "Deploy a frontend deployment with 2 replicas and expose it with a Service named 'frontend'.",
    objective: "Create deployment 'frontend' with 2 replicas and expose it on port 80.",
    hints: [
      "1. 'kubectl create deployment frontend --image=nginx --replicas=2'",
      "2. 'kubectl expose deployment frontend --port=80'",
    ],
    validate: (state) => {
      const dep = state.deployments.find((d) => d.metadata.name === "frontend");
      const svc = state.services.find((s) => s.metadata.name === "frontend");
      if (!dep || dep.spec.replicas < 2 || dep.status.readyReplicas < 2) {
        return { passed: false, message: "Deployment 'frontend' with 2 ready replicas not found." };
      }
      if (!svc) return { passed: false, message: "Service 'frontend' not found." };
      return { passed: true, message: "Multi-tier application successfully orchestrated!" };
    },
  },
];
