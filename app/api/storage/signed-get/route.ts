import { NextResponse } from "next/server"
import { GetObjectCommand } from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"
import { createClient } from "@/lib/supabase/server"
import { createR2Client, R2_PRIVATE_BUCKET } from "@/lib/storage/r2"

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { error: rateLimitError } = await supabase.rpc("enforce_presign_rate_limit", { p_user_id: user.id })
  if (rateLimitError) return NextResponse.json({ error: rateLimitError.message }, { status: 429 })

  const { key } = await request.json()
  if (typeof key !== "string" || !key.startsWith("chat-attachments/")) {
    return NextResponse.json({ error: "Invalid key" }, { status: 400 })
  }

  const conversationId = key.split("/")[1]
  const { data: conversation } = await supabase
    .from("conversations")
    .select("id")
    .eq("id", conversationId)
    .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
    .maybeSingle()
  if (!conversation) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const client = createR2Client()
  const command = new GetObjectCommand({ Bucket: R2_PRIVATE_BUCKET, Key: key })
  const url = await getSignedUrl(client, command, { expiresIn: 600 })

  return NextResponse.json({ url })
}
