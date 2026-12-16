/**
 * Classifies unexpected errors for the global handler: the client only ever
 * sees a generic message, while the structured log line names what to check
 * (which env var, or that migrations are behind) without leaking secrets,
 * connection strings, or stack traces to the response.
 */
export interface ClassifiedError {
  status: number;
  clientMessage: string;
  event: string;
  hint?: string;
  code?: string;
}

const DB_UNAVAILABLE_CODES = new Set([
  "ECONNREFUSED",
  "ENOTFOUND",
  "ETIMEDOUT",
  "ECONNRESET",
  "28P01", // invalid password
  "28000", // invalid authorization
  "3D000", // database does not exist
  "57P03", // server starting up / not accepting connections
]);

const SCHEMA_BEHIND_CODES = new Set([
  "42P01", // undefined table
  "42703", // undefined column
]);

function errorCode(err: unknown): string | undefined {
  if (typeof err !== "object" || err === null) return undefined;
  const code = (err as { code?: unknown }).code;
  if (typeof code === "string") return code;
  // Drizzle wraps driver errors; the pg code is on the cause.
  const cause = (err as { cause?: unknown }).cause;
  if (typeof cause === "object" && cause !== null) {
    const causeCode = (cause as { code?: unknown }).code;
    if (typeof causeCode === "string") return causeCode;
  }
  return undefined;
}

export function classifyError(err: unknown): ClassifiedError {
  const message = err instanceof Error ? err.message : String(err);
  const missingEnv = /Missing required environment variable ([A-Z0-9_]+)/.exec(message);
  if (missingEnv) {
    return {
      status: 503,
      clientMessage: "Service temporarily unavailable. Please try again later.",
      event: "config_missing_env",
      hint: `Set ${missingEnv[1]} in Vercel > Settings > Environment Variables (Production) and redeploy.`,
    };
  }

  const code = errorCode(err);
  if (code === "23505") {
    return { status: 409, clientMessage: "Email or handle already in use", event: "unique_violation", code };
  }
  if (code && SCHEMA_BEHIND_CODES.has(code)) {
    return {
      status: 503,
      clientMessage: "Service temporarily unavailable. Please try again later.",
      event: "db_schema_behind",
      hint: "A table/column is missing: run `npm run db:migrate` against the production DATABASE_URL, then redeploy.",
      code,
    };
  }
  if (code && DB_UNAVAILABLE_CODES.has(code)) {
    return {
      status: 503,
      clientMessage: "Service temporarily unavailable. Please try again later.",
      event: "db_unavailable",
      hint: "Check DATABASE_URL in Vercel > Settings > Environment Variables (Production) and that the Postgres instance is up.",
      code,
    };
  }
  return { status: 500, clientMessage: "Internal server error", event: "http_error", code };
}

/** Driver/ORM messages can embed queries, params, or connection strings. */
function safeMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.startsWith("Failed query:")) return "Database query failed";
  return raw
    .split(/\nparams:/i)[0]
    .replace(/[a-z][a-z0-9+.-]*:\/\/[^\s"']+/gi, "[redacted-url]")
    .slice(0, 300);
}

/** One JSON line per failure: safe to grep in Vercel logs, no secrets. */
export function logHttpError(
  classified: ClassifiedError,
  req: { method: string; path: string },
  err: unknown,
) {
  console.error(
    JSON.stringify({
      level: "error",
      event: classified.event,
      status: classified.status,
      method: req.method,
      path: req.path,
      code: classified.code,
      hint: classified.hint,
      errorName: err instanceof Error ? err.name : typeof err,
      message: safeMessage(err),
    }),
  );
}
