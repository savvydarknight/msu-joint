import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { searchParams } = new URL(request.url)
  const sellerId = searchParams.get("sellerId")
  const limit = Number(searchParams.get("limit") ?? "8")

  if (!sellerId) return NextResponse.json([])

  const supabase = await createClient()
  const { data, error } = await supabase
    .from("products")
    .select("*, seller:seller_id(id, name, username, avatar_url)")
    .eq("status", "active")
    .eq("hidden", false)
    .eq("seller_id", sellerId)
    .neq("id", id)
    .order("created_at", { ascending: false })
    .limit(limit)

  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json(data ?? [])
}
