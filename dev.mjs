import { execFile } from "node:child_process";
import { createReadStream, existsSync, readFileSync, statSync, watch } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const run = promisify(execFile);
const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const HOST = "127.0.0.1";
const DEFAULT_PORT = 8127;
const WATCHED_DIRECTORIES = ["src", "assets"];
const REBUILD_DEBOUNCE_MS = 120;
const RELOAD_ENDPOINT = "/__reload";
// Browsers allow about six connections per host, and each open stream uses one. Only a visible tab keeps its stream, so many tabs cannot starve page loads.
const RELOAD_SNIPPET = `<script>(() => {
  let stream = null;
  let seenVersion = null;
  const refreshThenReload = () => Promise.all([...document.querySelectorAll("link[rel=stylesheet],script[src]")].map((element) => fetch(element.href || element.src, { cache: "reload" }))).finally(() => location.reload());
  const connect = () => {
    stream = new EventSource("${RELOAD_ENDPOINT}");
    stream.onmessage = ({ data }) => {
      if (seenVersion !== null && seenVersion !== data) refreshThenReload();
      seenVersion = data;
    };
  };
  const disconnect = () => { stream?.close(); stream = null; };
  document.addEventListener("visibilitychange", () => (document.hidden ? disconnect() : connect()));
  if (!document.hidden) connect();
})();</script>`;

const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".mp4": "video/mp4",
};
const FALLBACK_CONTENT_TYPE = "application/octet-stream";

export function contentTypeFor(file) {
  return CONTENT_TYPES[extname(file).toLowerCase()] ?? FALLBACK_CONTENT_TYPE;
}

export function resolveRequestFile(root, urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath.split("?")[0].split("#")[0]);
  } catch {
    return null;
  }
  const segments = normalize(decoded.replace(/^\/+/, "")).split(sep).filter((segment) => segment && segment !== ".");
  if (segments.some((segment) => segment === ".." || segment.startsWith("."))) return null;

  const file = join(root, ...segments);
  if (decoded.endsWith("/") || segments.length === 0) return join(file, "index.html");
  if (existsSync(file) && statSync(file).isDirectory()) return join(file, "index.html");
  return file;
}

export function parseRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header ?? "");
  if (!match || (match[1] === "" && match[2] === "")) return null;

  const suffixLength = match[1] === "" ? Number(match[2]) : null;
  const start = suffixLength === null ? Number(match[1]) : Math.max(size - suffixLength, 0);
  const end = suffixLength !== null || match[2] === "" ? size - 1 : Math.min(Number(match[2]), size - 1);
  return start <= end && start < size ? { start, end } : null;
}

// Pages are always refetched; other files are cached by their modified time, as a real host serves them,
// because refetching every stylesheet on each navigation makes the browser skip page transitions.
export function cacheHeadersFor(file) {
  return extname(file) === ".html" ? { "Cache-Control": "no-cache" } : { "Last-Modified": statSync(file).mtime.toUTCString() };
}

export function injectReloadScript(html) {
  return html.includes("</body>") ? html.replace("</body>", `${RELOAD_SNIPPET}\n</body>`) : html + RELOAD_SNIPPET;
}

async function rebuild() {
  try {
    const { stdout } = await run(process.execPath, [join(REPO_ROOT, "build.mjs")]);
    console.log(stdout.split("\n")[0]);
    return true;
  } catch (error) {
    console.error(`Build failed:\n${error.stderr || error.message}`);
    return false;
  }
}

function startWatching(onChange) {
  let timer;
  for (const directory of WATCHED_DIRECTORIES) {
    watch(join(REPO_ROOT, directory), { recursive: true }, () => {
      clearTimeout(timer);
      timer = setTimeout(onChange, REBUILD_DEBOUNCE_MS);
    });
  }
}

function startServer(port) {
  const listeners = new Set();
  let version = 0;

  const server = createServer((request, response) => {
    if (request.url === RELOAD_ENDPOINT) {
      response.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store", Connection: "keep-alive" });
      response.write(`retry: 500\ndata: ${version}\n\n`);
      listeners.add(response);
      request.on("close", () => listeners.delete(response));
      return;
    }

    const file = resolveRequestFile(REPO_ROOT, request.url);
    const found = file && existsSync(file) && statSync(file).isFile();
    const headers = { "Content-Type": contentTypeFor(found ? file : "404.html"), ...cacheHeadersFor(found ? file : join(REPO_ROOT, "404.html")) };

    if (!found) {
      const notFoundPage = join(REPO_ROOT, "404.html");
      response.writeHead(404, headers);
      response.end(existsSync(notFoundPage) ? injectReloadScript(readFileSync(notFoundPage, "utf8")) : "Not found");
      return;
    }

    if (extname(file) === ".html") {
      response.writeHead(200, headers);
      response.end(injectReloadScript(readFileSync(file, "utf8")));
      return;
    }

    const size = statSync(file).size;
    const requested = request.headers.range;
    const range = parseRange(requested, size);
    if (requested && !range) {
      response.writeHead(416, { ...headers, "Content-Range": `bytes */${size}` });
      response.end();
      return;
    }

    const bounds = range ?? { start: 0, end: size - 1 };
    response.writeHead(range ? 206 : 200, {
      ...headers,
      "Accept-Ranges": "bytes",
      "Content-Length": bounds.end - bounds.start + 1,
      ...(range && { "Content-Range": `bytes ${bounds.start}-${bounds.end}/${size}` }),
    });
    createReadStream(file, bounds).pipe(response);
  });

  server.listen(port, HOST, () => console.log(`Serving http://${HOST}:${port} (rebuilds and reloads on changes to ${WATCHED_DIRECTORIES.join(", ")})`));
  return () => {
    version += 1;
    listeners.forEach((response) => response.write(`data: ${version}\n\n`));
  };
}

if (process.argv[1] && join(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const notifyBrowsers = startServer(Number(process.env.PORT) || DEFAULT_PORT);
  const rebuildAndReload = async () => {
    if (await rebuild()) notifyBrowsers();
  };
  await rebuildAndReload();
  startWatching(rebuildAndReload);
}
