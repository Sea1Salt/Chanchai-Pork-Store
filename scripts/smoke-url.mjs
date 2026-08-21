import process from "node:process";

const target = process.argv[2] || process.env.POS_BASE_URL;
if (!target) {
  console.error("Provide a preview or production URL as the first argument or POS_BASE_URL.");
  process.exit(1);
}

const baseUrl = new URL(target);
const response = await fetch(new URL("/", baseUrl), {
  signal: AbortSignal.timeout(15_000),
  redirect: "follow",
});

if (!response.ok) {
  console.error(`Deployment smoke check failed with HTTP ${response.status}`);
  process.exit(1);
}

const body = await response.text();
if (!body.includes("<div id=\"root\"></div>")) {
  console.error("Deployment returned HTML without the expected React root.");
  process.exit(1);
}

console.log(`Deployment smoke check passed: ${baseUrl}`);
