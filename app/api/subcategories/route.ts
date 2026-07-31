import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const category = searchParams.get("category")

  const supabase = await createClient()
  let query = supabase
    .from("subcategories")
    .select("*")
    .order("sort_order", { ascending: true, nullsFirst: false })

  if (category) query = query.eq("category_slug", category)

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data ?? [])
}
