import { SimulatedKubernetesProvider } from "../src/lib/kubernetes/simulated-provider.ts";

// Test Runner for Simulated Kubernetes Engine
console.log("=== RUNNING KUBERNETES SIMULATOR TEST SUITE ===");

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✓ ${message}`);
    passed++;
  } else {
    console.error(`  ✗ FAIL: ${message}`);
    failed++;
  }
}

async function runTests() {
  const provider = new SimulatedKubernetesProvider();

  // Test 1: Initial state
  console.log("\nTest 1: Cluster Initialization");
  const s1 = provider.getState();
  assert(s1.nodes.length === 3, "Cluster has 3 nodes (1 Control Plane + 2 Workers)");
  assert(s1.namespaces.some((n) => n.metadata.name === "default"), "Default namespace exists");
  assert(s1.services.some((s) => s.metadata.name === "kubernetes"), "Core kubernetes API service exists");

  // Test 2: kubectl run pod
  console.log("\nTest 2: Pod Lifecycle (kubectl run)");
  const r2 = await provider.executeCommand("kubectl run test-pod --image=nginx:latest");
  assert(r2.exitCode === 0, "kubectl run command succeeds");
  assert(r2.output.includes("created"), "Output indicates pod created");
  const s2 = provider.getState();
  const testPod = s2.pods.find((p) => p.metadata.name === "test-pod");
  assert(testPod !== undefined, "Pod exists in cluster state");
  assert(testPod.status.phase === "Running", "Pod transitioned to Running state");
  assert(testPod.spec.nodeName !== undefined, "Pod assigned to a worker node");
  assert(testPod.status.podIP !== undefined, "Pod allocated an IP address");

  // Test 3: kubectl create deployment & scale
  console.log("\nTest 3: Deployments & Scaling");
  const r3 = await provider.executeCommand("kubectl create deployment web-svc --image=nginx --replicas=2");
  assert(r3.exitCode === 0, "Deployment created");
  const s3 = provider.getState();
  const dep = s3.deployments.find((d) => d.metadata.name === "web-svc");
  assert(dep !== undefined, "Deployment exists in state");
  assert(dep.spec.replicas === 2, "Deployment desired replicas is 2");
  assert(dep.status.readyReplicas === 2, "Deployment ready replicas is 2");

  const matchingPods = s3.pods.filter((p) => p.metadata.labels?.app === "web-svc");
  assert(matchingPods.length === 2, "ReplicaSet controller created 2 pods matching selector");

  // Scale up to 4
  console.log("\nTest 4: Scale Deployment to 4");
  const r4 = await provider.executeCommand("kubectl scale deployment web-svc --replicas=4");
  assert(r4.exitCode === 0, "Scale command succeeds");
  const s4 = provider.getState();
  const depScaled = s4.deployments.find((d) => d.metadata.name === "web-svc");
  assert(depScaled.spec.replicas === 4, "Deployment desired replicas is now 4");
  const scaledPods = s4.pods.filter((p) => p.metadata.labels?.app === "web-svc");
  assert(scaledPods.length === 4, "ReplicaSet scaled actual Pods count from 2 to 4");

  // Test 5: kubectl expose
  console.log("\nTest 5: Expose Service & Endpoints Synchronization");
  const r5 = await provider.executeCommand("kubectl expose deployment web-svc --port=80 --target-port=80");
  assert(r5.exitCode === 0, "Expose command succeeds");
  const s5 = provider.getState();
  const svc = s5.services.find((s) => s.metadata.name === "web-svc");
  assert(svc !== undefined, "Service exists in state");
  const ep = s5.endpoints.find((e) => e.metadata.name === "web-svc");
  assert(ep !== undefined, "Endpoints object exists");
  assert(ep.subsets?.[0]?.addresses?.length === 4, "Endpoints accurately matches all 4 running Pod IPs");

  // Test 6: kubectl delete cascading
  console.log("\nTest 6: Cascading Deletion");
  const r6 = await provider.executeCommand("kubectl delete deployment web-svc");
  assert(r6.exitCode === 0, "Delete deployment succeeds");
  const s6 = provider.getState();
  assert(!s6.deployments.some((d) => d.metadata.name === "web-svc"), "Deployment removed");
  assert(!s6.pods.some((p) => p.metadata.labels?.app === "web-svc"), "Owned Pods cascade deleted");

  // Test 7: Error handling & Typos
  console.log("\nTest 7: Educational Error Handling & Suggestions");
  const r7 = await provider.executeCommand("kubectl get podz");
  assert(r7.exitCode === 1, "Invalid command returns non-zero exit code");
  assert(r7.output.includes("Did you mean"), "Provides helpful did-you-mean suggestion for typo");

  // Test 8: Troubleshooting scenario
  console.log("\nTest 8: Broken Image Scenario (ImagePullBackOff)");
  await provider.loadScenario("broken-image");
  const s8 = provider.getState();
  const brokenPod = s8.pods.find((p) => p.metadata.labels?.app === "auth");
  assert(brokenPod !== undefined, "Broken auth pod exists in scenario");
  assert(brokenPod.status.phase === "ImagePullBackOff", "Pod correctly reports ImagePullBackOff status");

  console.log(`\n========================================`);
  console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log(`========================================\n`);

  if (failed > 0) process.exit(1);
}

runTests().catch((e) => {
  console.error(e);
  process.exit(1);
});
