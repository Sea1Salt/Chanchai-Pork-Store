import { googleSheetsRepository } from "./google-sheets-repository.js";
import { assertDataAction } from "./contract.js";

export function getDataRepository() {
  return googleSheetsRepository;
}

export function executeDataAction(action, payload = {}) {
  return getDataRepository().execute(assertDataAction(action), payload);
}

export function dataBackendSupportsLegacyAuth() {
  return googleSheetsRepository.supportsLegacyAuth;
}
