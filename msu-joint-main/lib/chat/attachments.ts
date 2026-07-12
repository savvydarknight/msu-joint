import { compressImage } from "@/lib/image-compress"

const MAX_SIZE = 25 * 1024 * 1024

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

  const type = getAttachmentType(file)
  const uploadFile = type === "image" ? await compressImage(file) : file

  const presignRes = await fetch("/api/storage/presign-chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fileName: uploadFile.name,
      contentType: uploadFile.type || "application/octet-stream",
      fileSize: uploadFile.size,
      conversationId,
    }),
  })
  if (!presignRes.ok) {
    const body = await presignRes.json().catch(() => ({}))
    throw new Error(body.error || "Couldn't prepare upload")
  }
  const { uploadUrl, key } = await presignRes.json()

  const putRes = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": uploadFile.type || "application/octet-stream" },
    body: uploadFile,
  })
  if (!putRes.ok) throw new Error(`Upload failed: ${file.name}`)

  return { url: key, type, name: file.name, size: uploadFile.size }
}
