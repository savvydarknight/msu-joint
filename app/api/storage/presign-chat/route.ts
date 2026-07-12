import { NextResponse } from "next/server"
import { PutObjectCommand } from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"
import { createClient } from "@/lib/supabase/server"
import { createR2Client, R2_PRIVATE_BUCKET } from "@/lib/storage/r2"

const MAX_SIZE = 25 * 1024 * 1024

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { error: rateLimitError } = await supabase.rpc("enforce_presign_rate_limit", { p_user_id: user.id })
  if (rateLimitError) return NextResponse.json({ error: rateLimitError.message }, { status: 429 })

  const { fileName, contentType, fileSize, conversationId } = await request.json()
  if (!conversationId) return NextResponse.json({ error: "conversationId is required" }, { status: 400 })
  if (typeof fileSize === "number" && fileSize > MAX_SIZE) {
    return NextResponse.json({ error: "File is too large. Max size is 25MB." }, { status: 400 })
  }

  const { data: conversation } = await supabase
    .from("conversations")
    .select("id")
    .eq("id", conversationId)
    .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
    .maybeSingle()
  if (!conversation) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const ext = (fileName?.split(".").pop() || "bin").toLowerCase()
  const key = `chat-attachments/${conversationId}/${user.id}-${crypto.randomUUID()}.${ext}`

  const client = createR2Client()
  const command = new PutObjectCommand({
    Bucket: R2_PRIVATE_BUCKET,
    Key: key,
    ContentType: contentType || "application/octet-stream",
  })
  const uploadUrl = await getSignedUrl(client, command, { expiresIn: 300 })

  return NextResponse.json({ uploadUrl, key })
}
