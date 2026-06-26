import { createClient } from "@/lib/supabase/client"

const BUCKET = "avatars"

export async function uploadAvatar(file: File, userId: string): Promise<string> {
  const supabase = createClient()
  const ext = file.name.split(".").pop() ?? "jpg"
  const path = `${userId}/${crypto.randomUUID()}.${ext}`

  const { data: uploadData, error } = await supabase.storage.from(BUCKET).upload(path, file, {
    contentType: file.type || "image/jpeg",
  })
  if (error) throw new Error(`Avatar upload failed: ${error.message}`)
  if (!uploadData?.path) throw new Error("Avatar upload failed: no path returned")

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(uploadData.path)
  return data.publicUrl
}
