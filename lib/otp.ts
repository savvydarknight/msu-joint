import crypto from "crypto"
import { createAdminClient } from "@/lib/supabase/admin"

const CODE_TTL_MINUTES = 10
const MAX_ATTEMPTS = 5
const RESEND_COOLDOWN_SECONDS = 60
const LOCKOUT_WINDOW_MINUTES = 30
const MAX_SENDS_PER_WINDOW = 4

export type OtpChannel = "phone" | "email"

function hashCode(userId: string, channel: OtpChannel, code: string) {
  const pepper = process.env.OTP_HASH_SECRET || "msu-joint-otp"
  return crypto.createHash("sha256").update(`${userId}:${channel}:${code}:${pepper}`).digest("hex")
}

export function generateCode(): string {
  return crypto.randomInt(0, 1_000_000).toString().padStart(6, "0")
}

export async function issueVerificationCode(
  userId: string,
  channel: OtpChannel,
  destination: string
): Promise<{ code: string } | { error: string; waitSeconds?: number; lockedOutSeconds?: number }> {
  const admin = createAdminClient()

  const windowStart = new Date(Date.now() - LOCKOUT_WINDOW_MINUTES * 60 * 1000).toISOString()
  const { count } = await admin
    .from("verification_codes")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("channel", channel)
    .gte("created_at", windowStart)

  if ((count ?? 0) >= MAX_SENDS_PER_WINDOW) {
    return { error: `Too many attempts. Please try again in ${LOCKOUT_WINDOW_MINUTES} minutes.`, lockedOutSeconds: LOCKOUT_WINDOW_MINUTES * 60 }
  }

  const { data: last } = await admin
    .from("verification_codes")
    .select("created_at")
    .eq("user_id", userId)
    .eq("channel", channel)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  if (last) {
    const elapsedMs = Date.now() - new Date(last.created_at).getTime()
    if (elapsedMs < RESEND_COOLDOWN_SECONDS * 1000) {
      const waitSeconds = Math.ceil((RESEND_COOLDOWN_SECONDS * 1000 - elapsedMs) / 1000)
      return { error: `Please wait ${waitSeconds}s before requesting another code.`, waitSeconds }
    }
  }

  const code = generateCode()
  const expires_at = new Date(Date.now() + CODE_TTL_MINUTES * 60 * 1000).toISOString()

  const { error } = await admin.from("verification_codes").insert({
    user_id: userId,
    channel,
    destination,
    code_hash: hashCode(userId, channel, code),
    max_attempts: MAX_ATTEMPTS,
    expires_at,
  })
  if (error) return { error: "Failed to generate verification code." }

  return { code }
}

export async function checkVerificationCode(
  userId: string,
  channel: OtpChannel,
  submittedCode: string
): Promise<{ success: true; destination: string } | { success: false; error: string }> {
  const admin = createAdminClient()

  const { data: row } = await admin
    .from("verification_codes")
    .select("*")
    .eq("user_id", userId)
    .eq("channel", channel)
    .is("consumed_at", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  if (!row) return { success: false, error: "Request a new code first." }

  if (new Date(row.expires_at).getTime() < Date.now()) {
    return { success: false, error: "That code has expired. Request a new one." }
  }

  if (row.attempts >= row.max_attempts) {
    return { success: false, error: "Too many incorrect attempts. Request a new code." }
  }

  const submittedHash = hashCode(userId, channel, submittedCode.trim())
  if (submittedHash !== row.code_hash) {
    await admin
      .from("verification_codes")
      .update({ attempts: row.attempts + 1 })
      .eq("id", row.id)
    const remaining = row.max_attempts - row.attempts - 1
    return {
      success: false,
      error: remaining > 0 ? `Incorrect code. ${remaining} attempt${remaining === 1 ? "" : "s"} left.` : "Too many incorrect attempts. Request a new code.",
    }
  }

  await admin
    .from("verification_codes")
    .update({ consumed_at: new Date().toISOString() })
    .eq("id", row.id)

  return { success: true, destination: row.destination }
}
