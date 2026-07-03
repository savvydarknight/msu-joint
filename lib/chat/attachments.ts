import { createClient } from "@/lib/supabase/client"

const BUCKET = "chat-attachments"
const MAX_SIZE = 25 * 1024 * 1024 // 25MB

export type AttachmentType = "image" | "video" | "file"

export function getAttachmentType(file: File): AttachmentType {
  if (file.type.startsWith("image/")) return "image"
  if (file.type.startsWith("video/")) return "video"
  return "file"
}

export async function uploadChatAttachment(
  file: File,
  conversationId: string,
  senderId: string
): Promise<{ url: string; type: AttachmentType; name: string; size: number }> {
  if (file.size > MAX_SIZE) {
    throw new Error("File is too large. Max size is 25MB.")
  }

  const supabase = createClient()
  const ext = file.name.split(".").pop() ?? "bin"
  const path = `${conversationId}/${senderId}-${crypto.randomUUID()}.${ext}`

  const { data, error } = await supabase.storage.from(BUCKET).upload(path, file, {
    contentType: file.type || "application/octet-stream",
  })
  if (error) throw new Error(`Upload failed: ${error.message}`)
  if (!data?.path) throw new Error("Upload failed: no path returned")

  const { data: urlData } = supabase.storage.from(BUCKET).getPublicUrl(data.path)

  return { url: urlData.publicUrl, type: getAttachmentType(file), name: file.name, size: file.size }
}
