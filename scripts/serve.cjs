"use strict";

const { spawn } = require("node:child_process");
const { readFile } = require("node:fs");
const { createServer } = require("node:http");
const path = require("node:path");

const host = "127.0.0.1";
const root = path.resolve(__dirname, "..");
const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};

const server = createServer((request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }

  let relative;
  try {
    const pathname = decodeURIComponent(new URL(request.url, `http://${host}`).pathname);
    relative = pathname === "/" ? "index.html" : pathname.slice(1);
  } catch {
    response.writeHead(400).end();
    return;
  }

  const file = path.resolve(root, relative);
  const type = contentTypes[path.extname(file)];
  if (!type || !file.startsWith(root + path.sep)) {
    response.writeHead(404).end();
    return;
  }

  readFile(file, (error, contents) => {
    if (error) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { "Content-Type": type, "Content-Length": contents.length });
    response.end(request.method === "HEAD" ? undefined : contents);
  });
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") server.listen(0, host);
  else throw error;
});

server.on("listening", () => {
  const url = `http://${host}:${server.address().port}/`;
  console.log(`AdmitSync: ${url}`);
  const opener = process.platform === "win32" ? "explorer.exe" : "open";
  const browser = spawn(opener, [url], { stdio: "ignore", detached: true });
  browser.on("error", () => console.log(`Open ${url} in your browser.`));
  browser.unref();
});

server.listen(8000, host);
