import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { sendEmail } from "@/lib/email"
import { issueVerificationCode } from "@/lib/otp"

export async function POST() {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { data: profile } = await supabase.from("profiles").select("email_verified").eq("id", user.id).single()
    if (profile?.email_verified) {
      return NextResponse.json({ error: "Your email is already verified." }, { status: 400 })
    }

    const result = await issueVerificationCode(user.id, "email", user.email)
    if ("error" in result)
      return NextResponse.json(
        { error: result.error, waitSeconds: result.waitSeconds, lockedOutSeconds: result.lockedOutSeconds },
        { status: 429 }
      )

    await sendEmail({
      to: user.email,
      subject: "Confirm your email address",
      html: `<p>Your verification code is:</p><h2 style="letter-spacing:4px">${result.code}</h2><p>This code expires in 10 minutes.</p>`,
    })

    return NextResponse.json({ success: true, email: user.email })
  } catch (error) {
    console.error("Failed to send email verification code:", error)
    return NextResponse.json({ error: "Failed to send verification code" }, { status: 500 })
  }
}
