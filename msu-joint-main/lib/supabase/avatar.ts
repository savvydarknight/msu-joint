import { compressImage } from "@/lib/image-compress"

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"]
const MAX_FILE_BYTES = 5 * 1024 * 1024

export async function uploadAvatar(file: File): Promise<string> {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error("Use a JPG, PNG, or WEBP image.")
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("Image is over 5MB.")
  }

  const uploadFile = await compressImage(file, 512, 0.85)

  const presignRes = await fetch("/api/storage/presign-avatar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fileName: uploadFile.name, contentType: uploadFile.type, fileSize: uploadFile.size }),
  })
  if (!presignRes.ok) {
    const body = await presignRes.json().catch(() => ({}))
    throw new Error(body.error || "Couldn't prepare upload")
  }
  const { mode, uploadUrl, publicUrl } = await presignRes.json()

  if (mode === "cf-images") {
    const form = new FormData()
    form.append("file", uploadFile)
    const uploadRes = await fetch(uploadUrl, { method: "POST", body: form })
    if (!uploadRes.ok) throw new Error("Avatar upload failed")
    return publicUrl
  }

  const putRes = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": uploadFile.type },
    body: uploadFile,
  })
  if (!putRes.ok) throw new Error("Avatar upload failed")

  return publicUrl
}
