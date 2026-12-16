/**
 * Cloudflare Turnstile verification, dormant until TURNSTILE_SECRET_KEY is
 * set on the server (the client widget needs VITE_TURNSTILE_SITE_KEY at
 * build time). Without the secret every check passes, so deploys without
 * keys keep working exactly as before.
 */
export function isTurnstileConfigured() {
  return Boolean(process.env.TURNSTILE_SECRET_KEY);
}

export async function verifyTurnstile(
  token: string | undefined,
  remoteIp?: string,
): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;

  try {
    const body = new URLSearchParams({ secret, response: token });
    if (remoteIp) body.set("remoteip", remoteIp);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
    });
    if (!res.ok) {
      console.error(
        JSON.stringify({ level: "error", event: "turnstile_siteverify_http", status: res.status }),
      );
      return false;
    }
    const data = (await res.json()) as { success?: boolean; "error-codes"?: string[] };
    if (!data.success) {
      console.warn(
        JSON.stringify({
          level: "warn",
          event: "turnstile_rejected",
          errorCodes: data["error-codes"] ?? [],
        }),
      );
    }
    return data.success === true;
  } catch (err) {
    // Fail closed when Turnstile is configured: a bot check that cannot be
    // verified must not silently become no bot check.
    console.error(
      JSON.stringify({
        level: "error",
        event: "turnstile_siteverify_failed",
        message: err instanceof Error ? err.message : String(err),
      }),
    );
    return false;
  }
}
