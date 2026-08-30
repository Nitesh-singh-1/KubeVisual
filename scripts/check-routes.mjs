import http from "http";

const routes = ["/", "/playground", "/curriculum", "/missions", "/cheat-sheet"];

async function check(path) {
  return new Promise((resolve) => {
    http.get("http://localhost:3001" + path, (res) => {
      console.log(`${path} -> HTTP ${res.statusCode}`);
      resolve(res.statusCode);
    }).on("error", (e) => {
      console.error(`${path} -> Error: ${e.message}`);
      resolve(0);
    });
  });
}

for (const r of routes) {
  await check(r);
}
process.exit(0);
