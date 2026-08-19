import { cp, mkdir, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const distRoot = join(projectRoot, "dist");
const clientRoot = join(distRoot, "client");
const serverRoot = join(distRoot, "server");

const validation = spawnSync(process.execPath, [join(projectRoot, "scripts", "validate.mjs")], {
  cwd: projectRoot,
  stdio: "inherit"
});

if (validation.status !== 0) process.exit(validation.status || 1);

await rm(distRoot, { recursive: true, force: true });
await mkdir(clientRoot, { recursive: true });
await mkdir(serverRoot, { recursive: true });

await cp(join(projectRoot, "index.html"), join(clientRoot, "index.html"));
await cp(join(projectRoot, "css"), join(clientRoot, "css"), { recursive: true });
await cp(join(projectRoot, "js"), join(clientRoot, "js"), { recursive: true });
await cp(join(projectRoot, "worker", "index.js"), join(serverRoot, "index.js"));

try {
  await cp(join(projectRoot, "assets"), join(clientRoot, "assets"), { recursive: true });
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

console.log("BUILD OK / dist/client + dist/server");
