import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { searchParams } = new URL(request.url)
  const category = searchParams.get("category")
  const sellerId = searchParams.get("sellerId")
  const limit = Number(searchParams.get("limit") ?? "8")

  if (!category) return NextResponse.json([])

  const supabase = await createClient()
  const sellerSlots = sellerId ? Math.min(3, Math.max(1, Math.round(limit / 4))) : 0

  let sellerRows: any[] = []
  if (sellerId) {
    const { data } = await supabase
      .from("products")
      .select("*, seller:seller_id(id, name, username, avatar_url)")
      .eq("status", "active")
      .eq("hidden", false)
      .eq("category", category)
      .eq("seller_id", sellerId)
      .neq("id", id)
      .order("created_at", { ascending: false })
      .limit(sellerSlots)
    sellerRows = data ?? []
  }

  const { data: generalRows, error } = await supabase
    .from("products")
    .select("*, seller:seller_id(id, name, username, avatar_url)")
    .eq("status", "active")
    .eq("hidden", false)
    .eq("category", category)
    .neq("id", id)
    .order("created_at", { ascending: false })
    .limit(limit)

  if (error) return NextResponse.json({ error: error.message }, { status: 400 })

  const seenIds = new Set(sellerRows.map((r) => r.id))
  const combined = [...sellerRows, ...(generalRows ?? []).filter((r) => !seenIds.has(r.id))].slice(0, limit)

  return NextResponse.json(combined)
}
