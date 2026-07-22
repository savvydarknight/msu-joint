import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { checkVerificationCode } from "@/lib/otp"

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { code } = await request.json()
    if (typeof code !== "string" || !code.trim()) {
      return NextResponse.json({ error: "Enter the code from your email." }, { status: 400 })
    }

    const result = await checkVerificationCode(user.id, "email", code)
    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 })
    }

    const admin = createAdminClient()
    const { error } = await admin.from("profiles").update({ email_verified: true }).eq("id", user.id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Failed to verify email code:", error)
    return NextResponse.json({ error: "Failed to verify code" }, { status: 500 })
  }
}
