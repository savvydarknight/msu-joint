import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { getResendClient, generateVerificationCode } from "@/lib/resend"

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { new_email } = await request.json()
    if (typeof new_email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(new_email)) {
      return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 })
    }
    const normalizedEmail = new_email.trim().toLowerCase()

    const { data: editable } = await supabase.rpc("is_profile_field_editable", {
      p_user_id: user.id,
      p_field_name: "email",
    })
    if (!editable) {
      return NextResponse.json(
        { error: "Your email was changed recently and can't be updated yet." },
        { status: 423 }
      )
    }

    const admin = createAdminClient()
    const { data: existing } = await admin.auth.admin.listUsers()
    const taken = existing?.users?.some(
      (u) => u.email?.toLowerCase() === normalizedEmail && u.id !== user.id
    )
    if (taken) {
      return NextResponse.json({ error: "That email is already in use." }, { status: 409 })
    }

    const code = generateVerificationCode()
    const { error: insertError } = await supabase.from("email_change_requests").insert({
      user_id: user.id,
      new_email: normalizedEmail,
      code,
    })
    if (insertError) return NextResponse.json({ error: insertError.message }, { status: 500 })

    const resend = getResendClient()
    await resend.emails.send({
      from: "MSU Joint <onboarding@resend.dev>",
      to: normalizedEmail,
      subject: "Confirm your new email address",
      html: `<p>Your verification code is:</p><h2 style="letter-spacing:4px">${code}</h2><p>This code expires in 15 minutes. If you didn't request this, you can ignore this email.</p>`,
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Failed to send verification code:", error)
    return NextResponse.json({ error: "Failed to send verification code" }, { status: 500 })
  }
}
