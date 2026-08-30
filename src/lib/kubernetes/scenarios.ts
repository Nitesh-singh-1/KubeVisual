import { ClusterState } from "./types";
import { createInitialClusterState } from "./default-state";
import { reconcileCluster } from "./reconciler";

export interface ScenarioDefinition {
  id: string;
  title: string;
  description: string;
  category: "starter" | "full-stack" | "troubleshooting" | "production";
  badge: string;
  buildState: () => ClusterState;
}

export const SCENARIOS: ScenarioDefinition[] = [
  {
    id: "empty",
    title: "Empty Cluster",
    description: "Pristine cluster with 1 Control Plane, 2 Worker nodes, and core kube-system services.",
    category: "starter",
    badge: "Clean Slate",
    buildState: () => createInitialClusterState(),
  },
  {
    id: "simple-webapp",
    title: "Simple Web App",
    description: "An Nginx deployment with 3 replicas and an exposed ClusterIP service on port 80.",
    category: "starter",
    badge: "Basic",
    buildState: () => {
      const state = createInitialClusterState();
      const now = new Date().toISOString();

      state.deployments.push({
        apiVersion: "apps/v1",
        kind: "Deployment",
        metadata: {
          name: "web-app",
          namespace: "default",
          uid: "deploy-webapp",
          creationTimestamp: now,
          labels: { app: "web-app" },
        },
        spec: {
          replicas: 3,
          selector: { matchLabels: { app: "web-app" } },
          template: {
            metadata: { labels: { app: "web-app" } },
            spec: {
              containers: [{ name: "nginx", image: "nginx:1.25.0", ports: [{ containerPort: 80 }] }],
            },
          },
        },
        status: { replicas: 0, readyReplicas: 0, updatedReplicas: 0, availableReplicas: 0 },
      });

      state.services.push({
        apiVersion: "v1",
        kind: "Service",
        metadata: {
          name: "web-service",
          namespace: "default",
          uid: "svc-webapp",
          creationTimestamp: now,
          labels: { app: "web-app" },
        },
        spec: {
          type: "ClusterIP",
          selector: { app: "web-app" },
          ports: [{ name: "http", port: 80, targetPort: 80, protocol: "TCP" }],
          clusterIP: "10.96.45.110",
        },
        status: {},
      });

      reconcileCluster(state);
      return state;
    },
  },
  {
    id: "microservices-stack",
    title: "Microservices Stack",
    description: "Frontend (React), API Gateway (Go), Postgres DB, ConfigMaps, Secrets, and Ingress routing.",
    category: "full-stack",
    badge: "Multi-tier",
    buildState: () => {
      const state = createInitialClusterState();
      const now = new Date().toISOString();

      // ConfigMap
      state.configMaps.push({
        apiVersion: "v1",
        kind: "ConfigMap",
        metadata: { name: "app-config", namespace: "default", uid: "cm-app", creationTimestamp: now },
        data: { APP_ENV: "production", LOG_LEVEL: "info", API_TIMEOUT: "30s" },
      });

      // Secret
      state.secrets.push({
        apiVersion: "v1",
        kind: "Secret",
        metadata: { name: "db-credentials", namespace: "default", uid: "sec-db", creationTimestamp: now },
        type: "Opaque",
        data: {
          username: typeof btoa !== "undefined" ? btoa("postgres_admin") : "cG9zdGdyZXNfYWRtaW4=",
          password: typeof btoa !== "undefined" ? btoa("super_secret_k8s_pw") : "c3VwZXJfc2VjcmV0X2s4c19wdw==",
        },
      });

      // Deployments: frontend, api, db
      state.deployments.push(
        {
          apiVersion: "apps/v1",
          kind: "Deployment",
          metadata: { name: "frontend", namespace: "default", uid: "dep-fe", creationTimestamp: now, labels: { app: "frontend" } },
          spec: {
            replicas: 2,
            selector: { matchLabels: { app: "frontend" } },
            template: {
              metadata: { labels: { app: "frontend" } },
              spec: { containers: [{ name: "frontend", image: "webapp/frontend:v2.1", ports: [{ containerPort: 3000 }] }] },
            },
          },
          status: { replicas: 0, readyReplicas: 0, updatedReplicas: 0, availableReplicas: 0 },
        },
        {
          apiVersion: "apps/v1",
          kind: "Deployment",
          metadata: { name: "api-service", namespace: "default", uid: "dep-api", creationTimestamp: now, labels: { app: "api-service" } },
          spec: {
            replicas: 2,
            selector: { matchLabels: { app: "api-service" } },
            template: {
              metadata: { labels: { app: "api-service" } },
              spec: { containers: [{ name: "api", image: "backend/api:v1.4", ports: [{ containerPort: 8080 }] }] },
            },
          },
          status: { replicas: 0, readyReplicas: 0, updatedReplicas: 0, availableReplicas: 0 },
        },
        {
          apiVersion: "apps/v1",
          kind: "Deployment",
          metadata: { name: "database", namespace: "default", uid: "dep-db", creationTimestamp: now, labels: { app: "database" } },
          spec: {
            replicas: 1,
            selector: { matchLabels: { app: "database" } },
            template: {
              metadata: { labels: { app: "database" } },
              spec: { containers: [{ name: "postgres", image: "postgres:15-alpine", ports: [{ containerPort: 5432 }] }] },
            },
          },
          status: { replicas: 0, readyReplicas: 0, updatedReplicas: 0, availableReplicas: 0 },
        }
      );

      // Services
      state.services.push(
        {
          apiVersion: "v1",
          kind: "Service",
          metadata: { name: "frontend-svc", namespace: "default", uid: "svc-fe", creationTimestamp: now },
          spec: { type: "ClusterIP", selector: { app: "frontend" }, ports: [{ port: 80, targetPort: 3000 }] },
          status: {},
        },
        {
          apiVersion: "v1",
          kind: "Service",
          metadata: { name: "api-svc", namespace: "default", uid: "svc-api", creationTimestamp: now },
          spec: { type: "ClusterIP", selector: { app: "api-service" }, ports: [{ port: 8080, targetPort: 8080 }] },
          status: {},
        },
        {
          apiVersion: "v1",
          kind: "Service",
          metadata: { name: "db-svc", namespace: "default", uid: "svc-db", creationTimestamp: now },
          spec: { type: "ClusterIP", selector: { app: "database" }, ports: [{ port: 5432, targetPort: 5432 }] },
          status: {},
        }
      );

      // Ingress
      state.ingress.push({
        apiVersion: "networking.k8s.io/v1",
        kind: "Ingress",
        metadata: { name: "main-ingress", namespace: "default", uid: "ing-main", creationTimestamp: now },
        spec: {
          rules: [
            {
              host: "demo.k8svisual.local",
              http: {
                paths: [
                  { path: "/api", pathType: "Prefix", backend: { service: { name: "api-svc", port: { number: 8080 } } } },
                  { path: "/", pathType: "Prefix", backend: { service: { name: "frontend-svc", port: { number: 80 } } } },
                ],
              },
            },
          ],
        },
        status: { loadBalancer: { ingress: [{ ip: "34.102.20.10" }] } },
      });

      reconcileCluster(state);
      return state;
    },
  },
  {
    id: "broken-image",
    title: "Broken Image (ImagePullBackOff)",
    description: "Troubleshooting scenario: Pods fail to start because image tag is misspelled or nonexistent.",
    category: "troubleshooting",
    badge: "Debug Mission",
    buildState: () => {
      const state = createInitialClusterState();
      const now = new Date().toISOString();

      state.deployments.push({
        apiVersion: "apps/v1",
        kind: "Deployment",
        metadata: { name: "auth-service", namespace: "default", uid: "dep-broken-img", creationTimestamp: now, labels: { app: "auth" } },
        spec: {
          replicas: 2,
          selector: { matchLabels: { app: "auth" } },
          template: {
            metadata: { labels: { app: "auth" } },
            spec: { containers: [{ name: "auth", image: "auth-service:nonexistent-tag-v99", ports: [{ containerPort: 8080 }] }] },
          },
        },
        status: { replicas: 0, readyReplicas: 0, updatedReplicas: 0, availableReplicas: 0 },
      });

      reconcileCluster(state);
      return state;
    },
  },
  {
    id: "broken-selector",
    title: "Broken Selector (No Endpoints)",
    description: "Troubleshooting scenario: Service selector does not match Pod labels, causing traffic blackhole.",
    category: "troubleshooting",
    badge: "Debug Mission",
    buildState: () => {
      const state = createInitialClusterState();
      const now = new Date().toISOString();

      state.deployments.push({
        apiVersion: "apps/v1",
        kind: "Deployment",
        metadata: { name: "payment-api", namespace: "default", uid: "dep-pay", creationTimestamp: now, labels: { app: "payment-backend" } },
        spec: {
          replicas: 2,
          selector: { matchLabels: { app: "payment-backend" } },
          template: {
            metadata: { labels: { app: "payment-backend" } },
            spec: { containers: [{ name: "payment", image: "payment:v1.0", ports: [{ containerPort: 8080 }] }] },
          },
        },
        status: { replicas: 0, readyReplicas: 0, updatedReplicas: 0, availableReplicas: 0 },
      });

      // Mismatched Service selector (looking for app: payment-frontend instead of payment-backend)
      state.services.push({
        apiVersion: "v1",
        kind: "Service",
        metadata: { name: "payment-svc", namespace: "default", uid: "svc-pay", creationTimestamp: now },
        spec: {
          type: "ClusterIP",
          selector: { app: "payment-frontend" }, // Intentional bug
          ports: [{ port: 8080, targetPort: 8080 }],
        },
        status: {},
      });

      reconcileCluster(state);
      return state;
    },
  },
];
