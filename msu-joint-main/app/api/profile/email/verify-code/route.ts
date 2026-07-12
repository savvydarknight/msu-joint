import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { code } = await request.json()
    if (typeof code !== "string" || !code.trim()) {
      return NextResponse.json({ error: "Enter the code from your email." }, { status: 400 })
    }

    const { data: reqRow, error: fetchError } = await supabase
      .from("email_change_requests")
      .select("*")
      .eq("user_id", user.id)
      .eq("code", code.trim())
      .is("verified_at", null)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()

    if (fetchError || !reqRow) {
      return NextResponse.json({ error: "That code is invalid or has expired." }, { status: 400 })
    }

    const admin = createAdminClient()

    const { error: authUpdateError } = await admin.auth.admin.updateUserById(user.id, {
      email: reqRow.new_email,
      email_confirm: true,
    })
    if (authUpdateError) {
      return NextResponse.json({ error: authUpdateError.message }, { status: 500 })
    }

    // profiles.email is kept in sync by a DB trigger on auth.users, but we
    // still explicitly start the cooldown here since that trigger's sync
    // path intentionally skips re-touching the lock.
    await admin.rpc("touch_profile_field_lock", { p_user_id: user.id, p_field_name: "email" })

    await supabase
      .from("email_change_requests")
      .update({ verified_at: new Date().toISOString() })
      .eq("id", reqRow.id)

    return NextResponse.json({ success: true, email: reqRow.new_email })
  } catch (error) {
    console.error("Failed to verify email change:", error)
    return NextResponse.json({ error: "Failed to verify code" }, { status: 500 })
  }
}
