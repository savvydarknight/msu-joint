import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"

export async function POST(request: Request) {
  try {
    const { email } = await request.json()
    if (typeof email !== "string" || !email) {
      return NextResponse.json({ locked: false })
    }

    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null
    const admin = createAdminClient()
    const { data, error } = await admin.rpc("is_login_locked_out", {
      p_identifier: email.trim().toLowerCase(),
      p_ip: ip,
    })

    if (error || !data?.[0]) return NextResponse.json({ locked: false })
    return NextResponse.json({ locked: data[0].locked, retryAfterSeconds: data[0].retry_after_seconds })
  } catch {
    return NextResponse.json({ locked: false })
  }
}
