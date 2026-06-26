import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { createClient } from "@/lib/supabase/server"

const VIEWED_COOKIE = "viewed_products"
const MAX_TRACKED = 300 // cap cookie size; oldest ids drop off first

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: product, error } = await supabase
    .from("products")
    .select("*, seller:seller_id(id, name, username, avatar_url, whatsapp, phone, bio, created_at)")
    .eq("id", id)
    .single()

  if (error || !product) return NextResponse.json({ error: "Product not found" }, { status: 404 })

  const { data: { user } } = await supabase.auth.getUser()
  const isOwner = user?.id === product.seller_id

  const cookieStore = await cookies()
  const viewed = cookieStore.get(VIEWED_COOKIE)?.value?.split(",").filter(Boolean) ?? []
  const alreadyViewed = viewed.includes(id)

  // Only count a view once per browser per product, and never count the
  // seller viewing their own listing.
  if (!isOwner && !alreadyViewed) {
    await supabase.rpc("increment_product_views", { product_id: id })
    const updated = [...viewed, id].slice(-MAX_TRACKED)
    cookieStore.set(VIEWED_COOKIE, updated.join(","), {
      maxAge: 60 * 60 * 24 * 30, // 30 days
      path: "/",
      httpOnly: true,
      sameSite: "lax",
    })
  }

  return NextResponse.json(product)
}
