import { NextResponse } from "next/server"
import { DeleteObjectsCommand } from "@aws-sdk/client-s3"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { createR2Client, R2_PRIVATE_BUCKET } from "@/lib/storage/r2"

function roleLabel(senderId: string, buyerId: string) {
  return senderId === buyerId ? "Buyer" : "Seller"
}

function formatLine(message: {
  sender_id: string
  body: string | null
  attachment_type: string | null
  attachment_name: string | null
  created_at: string
}, buyerId: string) {
  const stamp = new Date(message.created_at).toISOString().slice(0, 16).replace("T", " ")
  const who = roleLabel(message.sender_id, buyerId)
  const parts: string[] = []
  if (message.body) parts.push(message.body)
  if (message.attachment_type === "product") parts.push("[shared a product]")
  else if (message.attachment_type) parts.push(`[file: ${message.attachment_name || message.attachment_type}]`)
  return `[${stamp}] ${who}: ${parts.join(" ") || "(empty)"}`
}

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { conversationId } = await request.json()
  if (!conversationId) return NextResponse.json({ error: "conversationId is required" }, { status: 400 })

  const admin = createAdminClient()

  const { data: conversation } = await admin
    .from("conversations")
    .select("id, buyer_id, seller_id, product_id, created_at, buyer_deleted_at, seller_deleted_at")
    .eq("id", conversationId)
    .single()

  if (!conversation) return NextResponse.json({ success: true })
  if (user.id !== conversation.buyer_id && user.id !== conversation.seller_id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }
  if (!conversation.buyer_deleted_at || !conversation.seller_deleted_at) {
    return NextResponse.json({ error: "Both participants must delete first" }, { status: 400 })
  }

  const { data: messages } = await admin
    .from("messages")
    .select("sender_id, body, attachment_url, attachment_type, attachment_name, created_at")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true })

  const transcript = (messages ?? [])
    .map((m) => formatLine(m, conversation.buyer_id))
    .join("\n")

  const keys = (messages ?? [])
    .map((m) => m.attachment_url)
    .filter((url): url is string => !!url && !url.startsWith("http"))

  if (keys.length > 0) {
    const r2 = createR2Client()
    await r2.send(
      new DeleteObjectsCommand({
        Bucket: R2_PRIVATE_BUCKET,
        Delete: { Objects: keys.map((Key) => ({ Key })) },
      })
    )
  }

  await admin.from("conversation_archives").insert({
    id: conversation.id,
    buyer_id: conversation.buyer_id,
    seller_id: conversation.seller_id,
    product_id: conversation.product_id,
    started_at: conversation.created_at,
    transcript: transcript || "(no messages)",
  })

  await admin.from("conversations").delete().eq("id", conversationId)

  return NextResponse.json({ success: true })
}
