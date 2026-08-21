import process from "node:process";

const argumentsList = process.argv.slice(2);
const includeAuth = argumentsList.includes("--auth");
const suppliedUrl = argumentsList.find((value) => !value.startsWith("--"));
const baseUrl = new URL(suppliedUrl || process.env.POS_BASE_URL || "http://127.0.0.1:5173/");

await check(new URL("/", baseUrl), "frontend");
if (includeAuth) await check(new URL("/api/auth", baseUrl), "auth API");

async function check(url, label) {
  const response = await fetch(url, { signal: AbortSignal.timeout(10_000), redirect: "follow" });
  if (!response.ok) throw new Error(`${label} smoke check failed with HTTP ${response.status}`);
  console.log(`${label} smoke check passed: ${url}`);
}
