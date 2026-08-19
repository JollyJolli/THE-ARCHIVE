import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const useDist = process.argv.includes("--dist");
const servedRoot = useDist ? join(projectRoot, "dist", "client") : projectRoot;
const requestedPort = Number.parseInt(process.env.ARCHIVE_PORT || "4173", 10);

if (useDist && !existsSync(join(servedRoot, "index.html"))) {
  throw new Error("No existe dist/client/index.html. Ejecuta npm run build primero.");
}

const mimeTypes = new Map([
  [".css", "text/css; charset=utf-8"],
  [".html", "text/html; charset=utf-8"],
  [".ico", "image/x-icon"],
  [".jpeg", "image/jpeg"],
  [".jpg", "image/jpeg"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".png", "image/png"],
  [".svg", "image/svg+xml"],
  [".webp", "image/webp"]
]);

function resolveRequestPath(pathname) {
  const decoded = decodeURIComponent(pathname);
  const relative = normalize(decoded === "/" ? "index.html" : decoded.replace(/^\/+/, ""));
  const candidate = resolve(servedRoot, relative);
  const safePrefix = `${servedRoot}${sep}`;

  if (candidate !== servedRoot && !candidate.startsWith(safePrefix)) {
    return null;
  }

  return candidate;
}

const server = createServer((request, response) => {
  const url = new URL(request.url || "/", "http://archive.local");
  const filePath = resolveRequestPath(url.pathname);

  if (!filePath || !existsSync(filePath) || !statSync(filePath).isFile()) {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("ARCHIVE ITEM NOT FOUND");
    return;
  }

  response.writeHead(200, {
    "Cache-Control": "no-store",
    "Content-Type": mimeTypes.get(extname(filePath).toLowerCase()) || "application/octet-stream"
  });
  createReadStream(filePath).pipe(response);
});

server.listen(requestedPort, "127.0.0.1", () => {
  console.log(`THE ARCHIVE / ${useDist ? "BUILD" : "SOURCE"}`);
  console.log(`Local: http://127.0.0.1:${requestedPort}/`);
});
