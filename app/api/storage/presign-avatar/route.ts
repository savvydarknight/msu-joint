import { NextResponse } from "next/server"
import { PutObjectCommand } from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"
import { createClient } from "@/lib/supabase/server"
import { createR2Client, R2_BUCKET, R2_PUBLIC_URL } from "@/lib/storage/r2"
import { isCloudflareImagesConfigured, createDirectUploadUrl, cfImageUrl } from "@/lib/storage/cf-images"

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"]
const MAX_FILE_BYTES = 5 * 1024 * 1024

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { error: rateLimitError } = await supabase.rpc("enforce_presign_rate_limit", { p_user_id: user.id })
  if (rateLimitError) return NextResponse.json({ error: rateLimitError.message }, { status: 429 })

  const { fileName, contentType, fileSize } = await request.json()
  if (!ALLOWED_TYPES.includes(contentType)) {
    return NextResponse.json({ error: "Unsupported image type" }, { status: 400 })
  }
  if (typeof fileSize === "number" && fileSize > MAX_FILE_BYTES) {
    return NextResponse.json({ error: "File is over 5MB" }, { status: 400 })
  }

  if (isCloudflareImagesConfigured()) {
    const { uploadURL, id } = await createDirectUploadUrl()
    return NextResponse.json({ mode: "cf-images", uploadUrl: uploadURL, publicUrl: cfImageUrl(id, "avatar") })
  }

  const ext = (fileName?.split(".").pop() || "jpg").toLowerCase()
  const key = `avatars/${user.id}/${crypto.randomUUID()}.${ext}`

  const client = createR2Client()
  const command = new PutObjectCommand({ Bucket: R2_BUCKET, Key: key, ContentType: contentType })
  const uploadUrl = await getSignedUrl(client, command, { expiresIn: 300 })

  return NextResponse.json({ mode: "r2", uploadUrl, publicUrl: `${R2_PUBLIC_URL}/${key}` })
}
