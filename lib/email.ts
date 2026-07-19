const BREVO_API_URL = "https://api.brevo.com/v3/smtp/email"

/**
 * Sends a transactional email via Brevo. Requires BREVO_API_KEY and a
 * sender address that's been verified in the Brevo dashboard (Senders,
 * Domains & Dedicated IPs > Senders) — Brevo will reject sends from an
 * unverified "from" address.
 */
export async function sendEmail({ to, subject, html }: { to: string; subject: string; html: string }): Promise<void> {
  const apiKey = process.env.BREVO_API_KEY
  if (!apiKey) throw new Error("Email is not configured (BREVO_API_KEY missing).")

  const senderEmail = process.env.BREVO_SENDER_EMAIL
  if (!senderEmail) throw new Error("Email is not configured (BREVO_SENDER_EMAIL missing).")

  const res = await fetch(BREVO_API_URL, {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      sender: { name: process.env.BREVO_SENDER_NAME || "MSU Joint", email: senderEmail },
      to: [{ email: to }],
      subject,
      htmlContent: html,
    }),
  })

  if (!res.ok) {
    const body = await res.json().catch(() => null)
    throw new Error(body?.message || `Brevo request failed (${res.status}).`)
  }
}
