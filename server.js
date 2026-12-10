const http = require("http");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "public");
const port = process.env.PORT || 3000;

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".bmp": "image/bmp",
  ".svg": "image/svg+xml",
  ".wasm": "application/wasm",
  ".task": "application/octet-stream",
  ".tgz": "application/gzip"
};

const photoExtensions = new Set([".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp"]);
const christmasTreeDir = path.join(root, "works", "christmas-tree");

function scanChristmasTreePhotos() {
  const out = [];
  let names = [];
  try {
    names = fs.readdirSync(christmasTreeDir);
  } catch (e) {
    return out;
  }
  for (const name of names) {
    if (name.toLowerCase() === "preview.png") continue;
    const ext = path.extname(name).toLowerCase();
    if (!photoExtensions.has(ext)) continue;
    const abs = path.join(christmasTreeDir, name);
    try {
      const st = fs.statSync(abs);
      if (!st.isFile()) continue;
      const base = name.replace(/\.[^.]+$/, "");
      const title = /^[0-9a-f]{16,}$/i.test(base) ? "" : base;
      out.push({
        name: title,
        url: "./" + encodeURIComponent(name),
        mtime: st.mtimeMs
      });
    } catch (e) {
      // ignore unreadable entries
    }
  }
  out.sort((a, b) => a.mtime - b.mtime);
  return out;
}

const server = http.createServer((req, res) => {
  let urlPath;
  try {
    urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
  } catch (e) {
    urlPath = (req.url || "/").split("?")[0];
  }

  if (urlPath === "/works/christmas-tree/api/photos") {
    res.writeHead(200, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    });
    res.end(JSON.stringify({ photos: scanChristmasTreePhotos() }));
    return;
  }

  const safePath = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, "");
  const requestedPath =
    urlPath === "/" || safePath === "/" || safePath === "\\"
      ? "index.html"
      : safePath.replace(/^[/\\]/, "");
  let filePath = path.resolve(root, requestedPath);

  if (filePath !== root && !filePath.startsWith(root + path.sep)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  try {
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      if (!urlPath.endsWith("/")) {
        res.writeHead(302, { Location: urlPath + "/" });
        res.end();
        return;
      }
      filePath = path.join(filePath, "index.html");
    }
  } catch (e) {
    // fall through to readFile
  }

  fs.readFile(filePath, (error, content) => {
    if (error) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      "Content-Type": mimeTypes[ext] || "application/octet-stream",
      "Cache-Control": "no-store"
    });
    res.end(content);
  });
});

server.listen(port, () => {
  console.log(`Online web demo is running at http://localhost:${port}`);
});
