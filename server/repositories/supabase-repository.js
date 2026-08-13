function notConfiguredError() {
  const error = new Error("Supabase backend has not been configured yet.");
  error.code = "SERVER_NOT_CONFIGURED";
  error.statusCode = 503;
  return error;
}

// Phase 1 contract placeholder. Database access is intentionally disabled until
// the reviewed schema, RLS policies, importer, and repository contract tests are
// in place. This prevents DATA_BACKEND=supabase from silently writing partial data.
export const supabaseRepository = Object.freeze({
  name: "supabase",
  supportsLegacyAuth: false,
  execute() {
    throw notConfiguredError();
  },
});
