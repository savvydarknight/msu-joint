export function isCloudflareImagesConfigured() {
  return Boolean(process.env.CF_IMAGES_ACCOUNT_ID && process.env.CF_IMAGES_API_TOKEN)
}

export async function createDirectUploadUrl() {
  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${process.env.CF_IMAGES_ACCOUNT_ID}/images/v2/direct_upload`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.CF_IMAGES_API_TOKEN}` },
    }
  )
  if (!res.ok) throw new Error("Couldn't get a Cloudflare Images upload URL")
  const data = await res.json()
  return { uploadURL: data.result.uploadURL as string, id: data.result.id as string }
}

export function cfImageUrl(id: string, variant: string = "public") {
  return `https://imagedelivery.net/${process.env.CF_IMAGES_DELIVERY_HASH}/${id}/${variant}`
}
