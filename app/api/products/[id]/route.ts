import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: product, error } = await supabase
    .from("products")
    .select("*, seller:seller_id(id, name, username, avatar_url, whatsapp, phone, bio, created_at)")
    .eq("id", id)
    .single()

  if (error || !product) return NextResponse.json({ error: "Product not found" }, { status: 404 })

  // Fire-and-forget view increment; security-definer RPC bypasses RLS safely.
  supabase.rpc("increment_product_views", { product_id: id }).then(() => {})

  return NextResponse.json(product)
}
