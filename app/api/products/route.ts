import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const category = searchParams.get("category")
  const location = searchParams.get("location")
  const search = searchParams.get("search")
  const sort = searchParams.get("sort") ?? "newest"
  const minPrice = searchParams.get("minPrice")
  const maxPrice = searchParams.get("maxPrice")
  const page = Number(searchParams.get("page") ?? "1")
  const perPage = Number(searchParams.get("perPage") ?? "12")

  const supabase = await createClient()

  const isFiltered = !!(category && category !== "all") || !!search

  let query = supabase
    .from("products")
    .select("*, seller:seller_id(id, name, username, avatar_url, whatsapp, phone)", { count: "exact" })
    .eq("status", "active")

  if (category && category !== "all") query = query.eq("category", category)
  if (!isFiltered) {
    query = query.eq("hidden", false)
    const { data: hiddenCats } = await supabase.from("categories").select("slug").eq("hidden", true)
    const hiddenSlugs = (hiddenCats ?? []).map((c) => c.slug)
    if (hiddenSlugs.length > 0) query = query.not("category", "in", `(${hiddenSlugs.join(",")})`)
  }
  if (location && location !== "all") query = query.eq("location", location)
  if (search) query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%`)
  if (minPrice) query = query.gte("price_amount", Number(minPrice))
  if (maxPrice) query = query.lte("price_amount", Number(maxPrice))

  switch (sort) {
    case "oldest":
      query = query.order("created_at", { ascending: true })
      break
    case "price-low":
      query = query.order("price_amount", { ascending: true })
      break
    case "price-high":
      query = query.order("price_amount", { ascending: false })
      break
    default:
      query = query.order("created_at", { ascending: false })
  }

  const from = (page - 1) * perPage
  const to = from + perPage - 1
  query = query.range(from, to)

  const { data, error, count } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })

  return NextResponse.json({
    products: data ?? [],
    total: count ?? 0,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil((count ?? 0) / perPage)),
  })
}
