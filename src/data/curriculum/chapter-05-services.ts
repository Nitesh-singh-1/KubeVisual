import { Chapter } from "./types";

export const chapter05Services: Chapter = {
  id: "chapter-05-services",
  number: 5,
  title: "Services & Networking",
  shortDescription: "Solve the ephemeral Pod IP problem: master ClusterIP, NodePort, LoadBalancer, Service discovery, and selector matching.",
  estimatedMinutes: 25,
  badge: "Networking",
  objectives: [
    "Understand why Pod IPs are ephemeral and why Services are required for reliable communication",
    "Compare Service types: ClusterIP, NodePort, and LoadBalancer",
    "Understand how Service Selectors dynamically match Pod labels to populate Endpoints",
    "Diagnose and fix service selector mismatches (empty endpoints problem)",
  ],
  sections: [
    {
      title: "The Ephemeral Pod IP Problem",
      content: `In Kubernetes, Pods are ephemeral. When a Pod restarts or scales up/down, it gets assigned a **brand new internal IP address**.

If a frontend application attempted to talk directly to a backend Pod's IP (\`10.244.1.25\`), the frontend would immediately break as soon as that backend Pod was rescheduled or replaced.

A **Service** provides:
1. A single, permanent virtual IP address (\`ClusterIP\`) that never changes for the lifetime of the Service.
2. An automatic internal DNS name (e.g. \`http://backend-service:8080\`).
3. Automatic layer-4 load balancing across all healthy Pods that match the Service's **label selector**.`,
      diagram: `
                    +-----------------------+
                    |    Frontend Client    |
                    +-----------+-----------+
                                |
                                v (DNS: backend-svc)
                    +-----------------------+
                    |  SERVICE: backend-svc |
                    |  (ClusterIP: 10.96.1) |
                    |  Selector: app=api    |
                    +-----------+-----------+
                                |
                +---------------+---------------+
                |               |               |
                v (Load Balance)v               v
         +--------------+ +--------------+ +--------------+
         | Pod: api-1   | | Pod: api-2   | | Pod: api-3   |
         | IP: 10.244.1 | | IP: 10.244.2 | | IP: 10.244.3 |
         +--------------+ +--------------+ +--------------+
`,
    },
    {
      title: "Service Types Comparison",
      content: `Kubernetes offers four Service types:

• **ClusterIP** (Default): Exposes the Service on an internal IP within the cluster. Reachable only from inside the cluster. Ideal for internal databases, microservice APIs, and caches.
• **NodePort**: Exposes the Service on each Node's IP at a static port (typically in the range \`30000-32767\`). Allows external clients to reach the service by contacting \`<NodeIP>:<NodePort>\`.
• **LoadBalancer**: Provisions a cloud provider's external load balancer (e.g. AWS NLB, GCP Load Balancer) and assigns a dedicated public external IP.
• **ExternalName**: Maps the Service to a DNS name (e.g. \`db.external.com\`) without proxying.`,
    },
    {
      title: "Endpoints & Selectors",
      content: `How does a Service know which Pods to route traffic to?

The Service Controller looks at \`spec.selector\`. It searches for all running Pods whose \`metadata.labels\` match all selector key-values.

It automatically writes matching Pod IPs and ports to an **Endpoints** object:
\`\`\`bash
kubectl get endpoints
kubectl describe service <service-name>
\`\`\`

If a Service has \`Endpoints: <none>\`, it means no running Pods currently match the Service selector!`,
    },
  ],
  commands: [
    {
      command: "kubectl expose deployment web --port=80 --target-port=80",
      description: "Exposes deployment 'web' as a ClusterIP service on port 80.",
      sampleOutput: `service/web exposed`,
    },
    {
      command: "kubectl get services",
      description: "Lists all services, their ClusterIPs, External IPs, and exposed ports.",
      sampleOutput: `NAME         TYPE        CLUSTER-IP     EXTERNAL-IP   PORT(S)   AGE
kubernetes   ClusterIP   10.96.0.1      <none>        443/TCP   3d
web          ClusterIP   10.96.42.18    <none>        80/TCP    12s`,
    },
    {
      command: "kubectl get endpoints",
      description: "Lists active Pod backend IP targets assigned to each Service.",
    },
  ],
  exercise: {
    id: "ex-ch05",
    title: "Expose a Deployment as a Service",
    description: "Expose a deployment so it receives a stable virtual ClusterIP and endpoints.",
    task: "Create a deployment 'api-app' and expose it on port 80.",
    hints: [
      { hint: "First create the deployment: 'kubectl create deployment api-app --image=nginx'." },
      { hint: "Then expose it: 'kubectl expose deployment api-app --port=80'." },
    ],
    solutionCommand: "kubectl create deployment api-app --image=nginx && kubectl expose deployment api-app --port=80",
    solutionExplanation: "The expose command inspects the deployment labels and generates a matching Service and Endpoints list.",
    validate: (state) => {
      const svc = state.services.find((s) => s.metadata.name === "api-app");
      return svc !== undefined && svc.spec.ports.some((p) => p.port === 80);
    },
    successMessage: "Great job! You exposed your deployment and created an internal ClusterIP service.",
  },
  quiz: [
    {
      id: "q05-1",
      question: "What is the default Service type in Kubernetes if none is explicitly specified?",
      options: ["NodePort", "ClusterIP", "LoadBalancer", "ExternalName"],
      correctIndex: 1,
      explanation: "ClusterIP is the default service type, providing an internal cluster-only virtual IP.",
      difficulty: "easy",
      conceptTag: "Service Types",
    },
    {
      id: "q05-2",
      question: "Why shouldn't frontend microservices connect directly to backend Pod IPs?",
      options: [
        "Pod IPs are encrypted with passwords",
        "Pod IPs are ephemeral and change whenever Pods restart, scale, or get rescheduled",
        "Pod IPs are limited to 10 HTTP requests per second",
        "Pod IPs only work on weekends",
      ],
      correctIndex: 1,
      explanation: "Pods are ephemeral. Services provide a stable IP address and DNS name that survives Pod restarts and scaling.",
      difficulty: "easy",
      conceptTag: "Networking",
    },
    {
      id: "q05-3",
      question: "What Kubernetes object automatically tracks the live IP addresses of Pods selected by a Service?",
      options: ["ConfigMap", "Endpoints", "Ingress", "KubeletStore"],
      correctIndex: 1,
      explanation: "The Endpoints (or EndpointSlices) object dynamically records the IP addresses and ports of Pods matching the Service selector.",
      difficulty: "medium",
      conceptTag: "Endpoints",
    },
    {
      id: "q05-4",
      question: "If a Service has selector 'app: payment-api' but running Pods have label 'app: payments', what happens when a client calls the Service?",
      options: [
        "Kubernetes automatically fixes the spelling",
        "The client receives a connection timeout/refused error because the Service Endpoints list is empty",
        "The cluster deletes the Pods",
        "The request routes to a random node",
      ],
      correctIndex: 1,
      explanation: "Selector matching is exact. If labels do not match, the Service has 0 endpoints and traffic cannot route.",
      difficulty: "medium",
      conceptTag: "Troubleshooting",
    },
    {
      id: "q05-5",
      question: "What is the typical port range allocated for 'NodePort' services?",
      options: ["80 - 443", "1024 - 5000", "30000 - 32767", "60000 - 65535"],
      correctIndex: 2,
      explanation: "By default, Kubernetes allocates NodePorts from the reserved range 30000-32767.",
      difficulty: "medium",
      conceptTag: "NodePort",
    },
    {
      id: "q05-6",
      question: "Which component on each worker node configures iptables/IPVS rules to load balance traffic destined for a Service ClusterIP?",
      options: ["kube-proxy", "kubelet", "CoreDNS", "containerd"],
      correctIndex: 0,
      explanation: "kube-proxy is responsible for programming routing rules on each node to forward Service traffic to backend Pods.",
      difficulty: "medium",
      conceptTag: "kube-proxy",
    },
    {
      id: "q05-7",
      question: "What is the difference between 'port' and 'targetPort' in a Service definition?",
      options: [
        "'port' is the port exposed by the Service itself, while 'targetPort' is the port the container application listens on",
        "'port' is for TCP, while 'targetPort' is for UDP",
        "They are identical and interchangeable",
        "'targetPort' is only used on Mac OS",
      ],
      correctIndex: 0,
      explanation: "`port` is the port accessible on the Service ClusterIP, while `targetPort` is the port opened on the underlying Pod container.",
      difficulty: "easy",
      conceptTag: "Ports",
    },
    {
      id: "q05-8",
      question: "How does internal DNS discovery work when Pods in the same namespace want to communicate with a Service named 'auth-service'?",
      options: [
        "They must query a public DNS provider like 8.8.8.8",
        "They can simply connect using the hostname 'http://auth-service'",
        "They must read the IP from a USB drive",
        "They must ping all nodes sequentially",
      ],
      correctIndex: 1,
      explanation: "CoreDNS automatically registers internal DNS records for every Service, resolving `<service-name>` within the same namespace.",
      difficulty: "easy",
      conceptTag: "DNS Discovery",
    },
    {
      id: "q05-9",
      question: "Which Service type is designed to integrate directly with cloud providers (AWS, GCP, Azure) to provision an external public load balancer?",
      options: ["ClusterIP", "NodePort", "LoadBalancer", "HostPort"],
      correctIndex: 2,
      explanation: "LoadBalancer service types automatically trigger cloud provider controller plugins to allocate external public load balancers.",
      difficulty: "easy",
      conceptTag: "LoadBalancer",
    },
    {
      id: "q05-10",
      question: "What command quickly displays the Endpoints associated with a Service named 'my-service'?",
      options: ["kubectl get endpoints my-service", "kubectl show targets my-service", "kubectl test my-service", "kubectl list ips my-service"],
      correctIndex: 0,
      explanation: "'kubectl get endpoints <service-name>' displays the active IP:Port targets.",
      difficulty: "easy",
      conceptTag: "CLI",
    },
  ],
};
