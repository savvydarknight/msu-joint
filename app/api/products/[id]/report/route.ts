import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { reason, note } = await request.json()
  if (typeof reason !== "string" || !reason.trim()) {
    return NextResponse.json({ error: "Reason is required" }, { status: 400 })
  }
  const trimmedNote = typeof note === "string" ? note.trim().slice(0, 1000) : ""

  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString()
  const { count: recentCount } = await supabase
    .from("product_reports")
    .select("id", { count: "exact", head: true })
    .eq("reporter_id", user.id)
    .gte("created_at", oneHourAgo)
  if ((recentCount ?? 0) >= 10) {
    return NextResponse.json({ error: "Too many reports submitted. Try again later." }, { status: 429 })
  }

  const { error } = await supabase
    .from("product_reports")
    .insert({ product_id: id, reporter_id: user.id, reason: reason.trim() })

  if (error) return NextResponse.json({ error: error.message }, { status: 400 })

  // Route the report into the reporter's support conversation so an admin
  // can follow up with them directly. This never surfaces in the reporter's
  // own chat list until an admin actually replies (see listConversations).
  try {
    const admin = createAdminClient()
    const { data: product } = await admin.from("products").select("title").eq("id", id).single()

    const { data: existing } = await admin
      .from("conversations")
      .select("id")
      .eq("buyer_id", user.id)
      .eq("is_support", true)
      .order("created_at", { ascending: true })
      .limit(1)

    let conversationId = existing?.[0]?.id as string | undefined
    if (!conversationId) {
      const { data: created } = await admin
        .from("conversations")
        .insert({ product_id: id, buyer_id: user.id, seller_id: null, is_support: true })
        .select("id")
        .single()
      conversationId = created?.id
    }

    if (conversationId) {
      const productLabel = product?.title ? `"${product.title}"` : "a product"
      const body = `Reported ${productLabel} — reason: ${reason.trim()}${trimmedNote ? `\n\n${trimmedNote}` : ""}`
      await admin.from("messages").insert({
        conversation_id: conversationId,
        sender_id: user.id,
        body,
        attachment_type: "product",
        attachment_product_id: id,
      })
    }
  } catch (err) {
    // The report itself already succeeded; don't fail the request if the
    // support-chat handoff has an issue.
    console.error("Failed to route report to support chat:", err)
  }

  return NextResponse.json({ success: true })
}
