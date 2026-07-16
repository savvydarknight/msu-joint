import { createClient } from "@/lib/supabase/server"
import { toViewProduct } from "@/lib/view-model"
import { ProductCard } from "@/components/product-card"
import type { CategoryRow, ProductRow } from "@/lib/db/types"

export default async function GasRefillsPage() {
  const supabase = await createClient()

  const [{ data: categoriesData }, { data: productsData }] = await Promise.all([
    supabase.from("categories").select("*"),
    supabase
      .from("products")
      .select("*, seller:seller_id(id, name, username, avatar_url, whatsapp, phone)")
      .eq("status", "active")
      .eq("category", "gas")
      .order("created_at", { ascending: false }),
  ])

  const categories: CategoryRow[] = categoriesData ?? []
  const products = ((productsData ?? []) as ProductRow[]).map((p) => toViewProduct(p, categories))

  return (
    <div className="container py-8 md:py-12 px-6">
      <h1 className="text-3xl font-bold tracking-tighter mb-2">Gas Refills</h1>
      <p className="text-muted-foreground mb-8">Order a gas cylinder refill from sellers near you.</p>

      {products.length === 0 ? (
        <div className="text-center py-12">
          <h2 className="text-xl font-semibold mb-2">No gas refill listings yet</h2>
          <p className="text-muted-foreground">Check back soon.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  )
}
