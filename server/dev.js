import { randomBytes } from "node:crypto";
import http from "node:http";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import {
  createServer as createViteServer,
  loadEnv,
} from "vite";
import authHandler from "../api/auth.js";
import posHandler from "../api/pos.js";

const rootDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const localEnv = loadEnv("development", rootDirectory, "");
const port = Number(process.env.PORT || localEnv.PORT || 5173);

process.env.DATA_BACKEND ||= localEnv.DATA_BACKEND || "google";
process.env.GOOGLE_SCRIPT_URL ||= localEnv.GOOGLE_SCRIPT_URL || localEnv.VITE_GOOGLE_SCRIPT_URL || "";
process.env.GOOGLE_SCRIPT_TOKEN ||= localEnv.GOOGLE_SCRIPT_TOKEN || localEnv.VITE_GOOGLE_SCRIPT_TOKEN || "";
process.env.SUPABASE_URL ||= localEnv.SUPABASE_URL || "";
process.env.SUPABASE_SERVICE_ROLE_KEY ||= localEnv.SUPABASE_SERVICE_ROLE_KEY || "";
process.env.SESSION_SECRET ||= localEnv.SESSION_SECRET || randomBytes(32).toString("hex");
process.env.ALLOWED_ORIGINS ||= localEnv.ALLOWED_ORIGINS || "http://127.0.0.1:5173,http://localhost:5173";
process.env.ALLOW_LEGACY_APPS_SCRIPT = "1";

const vite = await createViteServer({
  root: rootDirectory,
  server: {
    middlewareMode: true,
  },
  appType: "spa",
});

const server = http.createServer(async (req, res) => {
  const pathname = new URL(req.url || "/", "http://127.0.0.1").pathname;
  const apiHandler = pathname === "/api/auth"
    ? authHandler
    : pathname === "/api/pos"
      ? posHandler
      : null;

  if (!apiHandler) {
    vite.middlewares(req, res, (error) => {
      if (!error) return;
      res.statusCode = 500;
      res.end("Local development server failed.");
    });
    return;
  }

  try {
    req.body = await readRequestBody(req);
    decorateResponse(res);
    await apiHandler(req, res);
  } catch (error) {
    if (res.headersSent) {
      res.end();
      return;
    }
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ ok: false, code: "LOCAL_SERVER_ERROR", error: "Request failed." }));
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Pork POS local server: http://127.0.0.1:${port}/`);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, async () => {
    await vite.close();
    server.close(() => process.exit(0));
  });
}

async function readRequestBody(req) {
  if (req.method === "GET" || req.method === "HEAD") return {};
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 250_000) throw new Error("Request body is too large.");
    chunks.push(chunk);
  }
  if (chunks.length === 0) return {};
  const text = Buffer.concat(chunks).toString("utf8");
  return JSON.parse(text);
}

function decorateResponse(res) {
  res.status = (statusCode) => {
    res.statusCode = statusCode;
    return res;
  };
  res.json = (data) => {
    res.end(JSON.stringify(data));
    return res;
  };
}
