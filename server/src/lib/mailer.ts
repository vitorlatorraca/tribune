/**
 * Minimal transactional email through Resend's HTTP API (no SDK needed).
 * Needs RESEND_API_KEY and EMAIL_FROM. Returns false when mail isn't configured.
 */
/** True when RESEND_API_KEY and EMAIL_FROM are both set. */
export function isEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export async function sendEmail(to: string, subject: string, text: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) return false;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to: [to], subject, text }),
  });
  if (!res.ok) {
    console.error("Email send failed", res.status, await res.text().catch(() => ""));
    return false;
  }
  return true;
}
