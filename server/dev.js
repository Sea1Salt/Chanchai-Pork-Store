import http from "node:http";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { createServer as createViteServer, loadEnv } from "vite";
import { LOCAL_DOTNET_API_URL, parseDotnetApiUrl, proxyDotnetApi, REMOTE_DOTNET_API_URL } from "./dotnet-proxy.js";

const rootDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const localEnv = loadEnv("development", rootDirectory, "");
const port = Number(process.env.PORT || localEnv.PORT || 5173);
const useRemoteBackend = process.argv.includes("--remote-backend") || process.argv.includes("--test-backend");
const useLocalBackend = process.argv.includes("--local-backend");
if (useRemoteBackend && useLocalBackend) throw new Error("Choose only one backend mode.");
const dotnetApiUrl = parseDotnetApiUrl(useRemoteBackend ? REMOTE_DOTNET_API_URL : useLocalBackend
  ? LOCAL_DOTNET_API_URL
  : process.env.PORK_POS_DOTNET_API_URL || localEnv.PORK_POS_DOTNET_API_URL || LOCAL_DOTNET_API_URL, port);
const env = { ...localEnv, ...process.env };

if (dotnetApiUrl.origin === REMOTE_DOTNET_API_URL) {
  try {
    const response = await fetch(new URL("/health/ready", dotnetApiUrl), {
      redirect: "manual", signal: AbortSignal.timeout(10_000),
    });
    await response.body?.cancel();
    if (response.status !== 200) throw new Error();
  } catch {
    throw new Error("Remote backend HTTPS certificate or readiness check failed; the local server was not started.");
  }
}

const vite = await createViteServer({ root: rootDirectory, server: { middlewareMode: true }, appType: "spa" });
const server = http.createServer(async (req, res) => {
  const pathname = new URL(req.url || "/", "http://127.0.0.1").pathname;
  if (pathname === "/api/auth" || pathname === "/api/pos") {
    await proxyDotnetApi(req, res, dotnetApiUrl, pathname, { env, localPort: port });
    return;
  }
  vite.middlewares(req, res, (error) => {
    if (!error) return;
    res.statusCode = 500;
    res.end("Local development server failed.");
  });
});
server.listen(port, "127.0.0.1", () => {
  console.log(`Pork POS local server: http://127.0.0.1:${port}/`);
  console.log(`Pork POS API: .NET ${dotnetApiUrl.origin === REMOTE_DOTNET_API_URL ? "remote" : "local"} backend proxy enabled.`);
});
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, async () => {
    await vite.close();
    server.close(() => process.exit(0));
  });
}
