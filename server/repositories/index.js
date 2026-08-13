import { googleSheetsRepository } from "./google-sheets-repository.js";
import { supabaseRepository } from "./supabase-repository.js";
import { assertDataAction } from "./contract.js";

const REPOSITORIES = Object.freeze({
  google: googleSheetsRepository,
  supabase: supabaseRepository,
});

export function normalizeDataBackend(value = process.env.DATA_BACKEND) {
  return String(value || "google").trim().toLowerCase();
}

export function getDataRepository(value = process.env.DATA_BACKEND) {
  const backend = normalizeDataBackend(value);
  const repository = REPOSITORIES[backend];
  if (repository) return repository;

  const error = new Error("Configured data backend is not supported.");
  error.code = "SERVER_NOT_CONFIGURED";
  error.statusCode = 503;
  throw error;
}

export function executeDataAction(action, payload = {}) {
  return getDataRepository().execute(assertDataAction(action), payload);
}

export function dataBackendSupportsLegacyAuth() {
  return getDataRepository().supportsLegacyAuth;
}
