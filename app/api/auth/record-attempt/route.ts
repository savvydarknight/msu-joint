import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"

export async function POST(request: Request) {
  try {
    const { email, success } = await request.json()
    if (typeof email !== "string" || !email) {
      return NextResponse.json({ success: false })
    }

    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null
    const admin = createAdminClient()
    await admin.from("login_attempts").insert({
      identifier: email.trim().toLowerCase(),
      ip,
      success: !!success,
    })

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ success: false })
  }
}
