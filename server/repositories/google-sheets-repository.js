import { callAppsScript } from "../apps-script-client.js";

export const googleSheetsRepository = Object.freeze({
  name: "google",
  supportsLegacyAuth: true,
  execute(action, payload = {}) {
    return callAppsScript(action, payload);
  },
});
