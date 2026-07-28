import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  if (!body?.context || !body?.message) {
    return NextResponse.json({ error: "context and message are required" }, { status: 400 })
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const admin = createAdminClient()
  await admin.from("client_error_logs").insert({
    app: "buyer",
    user_id: user?.id ?? null,
    context: body.context,
    message: body.message,
    stack: body.stack ?? null,
    url: body.url ?? null,
    user_agent: body.userAgent ?? null,
    extra: body.extra ?? null,
  })

  return NextResponse.json({ success: true })
}
