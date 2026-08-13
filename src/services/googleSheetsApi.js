// Compatibility bridge for older imports. New code must import from posApi.
export * from "./posApi.js";
export { isBackendConfigured as isGoogleSheetsConfigured } from "./posApi.js";
