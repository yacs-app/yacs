import http from "http";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

// Constants
const PORT = 1233;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function createServer(dest) {
  const DIST_DIR = path.join(__dirname, dest);
  const server = http.createServer(async (req, res) => {
    const requestedPath = path.join(DIST_DIR, req.url === "/" ? "index.html" : req.url);
    try {
      // Check if the requested file exists and serve it
      const stats = await fs.stat(requestedPath);
      if (stats.isFile()) {
        const data = await fs.readFile(requestedPath);
        res.writeHead(200, { "Content-Type": getMimeType(requestedPath) });
        res.end(data);
        return;
      }
    } catch {
      // If file doesn't exist, fallback to index.html
    }
    try {
      const indexPath = path.join(DIST_DIR, "index.html");
      const data = await fs.readFile(indexPath);
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end(data);
    } catch (err) {
      res.writeHead(500, { "Content-Type": "text/plain" });
      res.end("500 Internal Server Error");
    }
  });
  return server;
}
// Create the server

// Helper function to determine MIME type
function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const mimeTypes = {
    ".html": "text/html",
    ".js": "application/javascript",
    ".css": "text/css",
    ".json": "application/json",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".gif": "image/gif",
    ".svg": "image/svg+xml",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
    ".ttf": "font/ttf",
    ".eot": "application/vnd.ms-fontobject",
    ".otf": "font/otf",
    ".ico": "image/x-icon",
  };
  return mimeTypes[ext] || "application/octet-stream";
}

// Start the server
createServer("app/dist").listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
