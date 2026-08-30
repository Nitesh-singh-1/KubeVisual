export interface CheatSheetEntry {
  category: "Cluster Info" | "Pods & Containers" | "Deployments & Scaling" | "Services & Networking" | "Config & Secrets" | "Storage" | "Troubleshooting";
  command: string;
  description: string;
  example: string;
  tags: string[];
}

export const CHEAT_SHEET: CheatSheetEntry[] = [
  // Cluster Info
  {
    category: "Cluster Info",
    command: "kubectl cluster-info",
    description: "Display addresses of the master control plane and services",
    example: "kubectl cluster-info",
    tags: ["cluster", "info", "master", "dns"],
  },
  {
    category: "Cluster Info",
    command: "kubectl get nodes",
    description: "List all nodes in the cluster with status and roles",
    example: "kubectl get nodes -o wide",
    tags: ["nodes", "worker", "control-plane", "hardware"],
  },
  {
    category: "Cluster Info",
    command: "kubectl get namespaces",
    description: "List all namespaces in the cluster",
    example: "kubectl get namespaces",
    tags: ["namespaces", "ns", "isolation"],
  },
  {
    category: "Cluster Info",
    command: "kubectl explain <resource>",
    description: "View documentation and schema specification for any Kubernetes resource or field",
    example: "kubectl explain pod.spec.containers",
    tags: ["explain", "docs", "schema", "fields"],
  },

  // Pods & Containers
  {
    category: "Pods & Containers",
    command: "kubectl run <name> --image=<image>",
    description: "Create and run a particular container image in a Pod",
    example: "kubectl run nginx --image=nginx:latest --port=80",
    tags: ["run", "pod", "create", "container"],
  },
  {
    category: "Pods & Containers",
    command: "kubectl get pods",
    description: "List all pods in current or specified namespace",
    example: "kubectl get pods -n dev -o wide",
    tags: ["get", "pods", "status", "list"],
  },
  {
    category: "Pods & Containers",
    command: "kubectl describe pod <name>",
    description: "Show detailed information, conditions, and recent events for a Pod",
    example: "kubectl describe pod my-app",
    tags: ["describe", "inspect", "events", "troubleshooting"],
  },
  {
    category: "Pods & Containers",
    command: "kubectl logs <pod-name>",
    description: "Print the logs for a container in a Pod",
    example: "kubectl logs nginx-pod -c nginx-container",
    tags: ["logs", "stdout", "stderr", "console"],
  },
  {
    category: "Pods & Containers",
    command: "kubectl exec -it <pod-name> -- <cmd>",
    description: "Execute an interactive command or shell in a container in a Pod",
    example: "kubectl exec -it my-pod -- /bin/sh",
    tags: ["exec", "shell", "sh", "bash", "debug"],
  },
  {
    category: "Pods & Containers",
    command: "kubectl delete pod <name>",
    description: "Delete a Pod gracefully",
    example: "kubectl delete pod old-pod",
    tags: ["delete", "remove", "kill"],
  },

  // Deployments & Scaling
  {
    category: "Deployments & Scaling",
    command: "kubectl create deployment <name> --image=<image>",
    description: "Create a new Deployment with desired container image",
    example: "kubectl create deployment web --image=nginx:1.25.0 --replicas=3",
    tags: ["create", "deployment", "replicas"],
  },
  {
    category: "Deployments & Scaling",
    command: "kubectl get deployments",
    description: "List deployments with ready, updated, and available replica counts",
    example: "kubectl get deployments",
    tags: ["get", "deployments", "status"],
  },
  {
    category: "Deployments & Scaling",
    command: "kubectl scale deployment <name> --replicas=<num>",
    description: "Scale replica count for a Deployment",
    example: "kubectl scale deployment web --replicas=5",
    tags: ["scale", "replicas", "high-availability"],
  },
  {
    category: "Deployments & Scaling",
    command: "kubectl rollout status deployment <name>",
    description: "Watch the status of a deployment rollout",
    example: "kubectl rollout status deployment web",
    tags: ["rollout", "status", "watch"],
  },
  {
    category: "Deployments & Scaling",
    command: "kubectl rollout undo deployment <name>",
    description: "Roll back to previous deployment revision",
    example: "kubectl rollout undo deployment web",
    tags: ["rollout", "undo", "rollback", "revert"],
  },

  // Services & Networking
  {
    category: "Services & Networking",
    command: "kubectl expose deployment <name> --port=<port>",
    description: "Expose a deployment as a new Kubernetes Service",
    example: "kubectl expose deployment web --port=80 --target-port=8080 --type=ClusterIP",
    tags: ["expose", "service", "clusterip", "loadbalance"],
  },
  {
    category: "Services & Networking",
    command: "kubectl get services",
    description: "List all Services with their ClusterIP and Port bindings",
    example: "kubectl get services",
    tags: ["get", "services", "svc", "networking"],
  },
  {
    category: "Services & Networking",
    command: "kubectl get endpoints <service-name>",
    description: "View backend Pod IPs matched by Service selector",
    example: "kubectl get endpoints web-service",
    tags: ["endpoints", "ep", "routing", "selector"],
  },

  // Config & Secrets
  {
    category: "Config & Secrets",
    command: "kubectl create configmap <name> --from-literal=k=v",
    description: "Create a ConfigMap from literal key-value pairs",
    example: "kubectl create configmap app-cfg --from-literal=ENV=prod",
    tags: ["configmap", "cm", "environment", "12factor"],
  },
  {
    category: "Config & Secrets",
    command: "kubectl create secret generic <name> --from-literal=k=v",
    description: "Create a generic Secret from literal values",
    example: "kubectl create secret generic db-pass --from-literal=password=secret123",
    tags: ["secret", "credentials", "passwords", "security"],
  },

  // Storage
  {
    category: "Storage",
    command: "kubectl get pv,pvc",
    description: "List PersistentVolumes and PersistentVolumeClaims",
    example: "kubectl get pv,pvc",
    tags: ["pv", "pvc", "storage", "volumes", "disks"],
  },

  // Troubleshooting
  {
    category: "Troubleshooting",
    command: "kubectl get events --sort-by='.metadata.creationTimestamp'",
    description: "List cluster events to diagnose scheduling, pulling, and crashing issues",
    example: "kubectl get events",
    tags: ["events", "troubleshooting", "debug", "audit"],
  },
  {
    category: "Troubleshooting",
    command: "kubectl apply -f <manifest.yaml>",
    description: "Apply a configuration to a resource by file name",
    example: "kubectl apply -f pod.yaml",
    tags: ["apply", "yaml", "declarative", "gitops"],
  },
];
