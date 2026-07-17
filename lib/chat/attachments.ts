import { compressImage } from "@/lib/image-compress"

const MAX_SIZE = 25 * 1024 * 1024

export type AttachmentType = "image" | "video" | "file"

export function getAttachmentType(file: File): AttachmentType {
  if (file.type.startsWith("image/")) return "image"
  if (file.type.startsWith("video/")) return "video"
  return "file"
}

async function getImageDimensions(file: File): Promise<{ width: number; height: number } | null> {
  try {
    const bitmap = await createImageBitmap(file)
    const dims = { width: bitmap.width, height: bitmap.height }
    bitmap.close()
    return dims
  } catch {
    return null
  }
}

function getVideoDimensions(file: File): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const video = document.createElement("video")
    video.preload = "metadata"
    video.onloadedmetadata = () => {
      resolve({ width: video.videoWidth, height: video.videoHeight })
      URL.revokeObjectURL(video.src)
    }
    video.onerror = () => {
      resolve(null)
      URL.revokeObjectURL(video.src)
    }
    video.src = URL.createObjectURL(file)
  })
}

export async function uploadChatAttachment(
  file: File,
  conversationId: string,
  senderId: string
): Promise<{ url: string; type: AttachmentType; name: string; size: number; width?: number; height?: number }> {
  if (file.size > MAX_SIZE) {
    throw new Error("File is too large. Max size is 25MB.")
  }

  const type = getAttachmentType(file)
  const uploadFile = type === "image" ? await compressImage(file) : file
  const dimensions =
    type === "image" ? await getImageDimensions(uploadFile) : type === "video" ? await getVideoDimensions(file) : null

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

  return {
    url: key,
    type,
    name: file.name,
    size: uploadFile.size,
    width: dimensions?.width,
    height: dimensions?.height,
  }
}
