import type React from "react"
import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Laptop, Smartphone, BookOpen, Home, ShoppingBag, Utensils, ArrowRight } from "lucide-react"
import ProductSlider from "@/components/product-slider"
import { createClient } from "@/lib/supabase/server"
import { toViewProduct } from "@/lib/view-model"
import type { CategoryRow, ProductRow } from "@/lib/db/types"

const categoryIcons: Record<string, React.ReactNode> = {
  Electronics: <Laptop className="h-6 w-6" />,
  Phones: <Smartphone className="h-6 w-6" />,
  Books: <BookOpen className="h-6 w-6" />,
  Accommodation: <Home className="h-6 w-6" />,
  Clothing: <ShoppingBag className="h-6 w-6" />,
  Food: <Utensils className="h-6 w-6" />,
}

export default async function HomePage() {
  const supabase = await createClient()

  const [{ data: categoriesData }, { data: productsData }, { data: featuredData }] = await Promise.all([
    supabase.from("categories").select("*").order("sort_order", { ascending: true, nullsFirst: false }),
    supabase
      .from("products")
      .select("*, seller:seller_id(id, name, username, avatar_url, whatsapp, phone)")
      .eq("status", "active")
      .neq("category", "gas")
      .order("created_at", { ascending: false })
      .limit(16),
    supabase
      .from("products")
      .select("*, seller:seller_id(id, name, username, avatar_url, whatsapp, phone)")
      .eq("status", "active")
      .eq("is_featured", true)
      .order("featured_order", { ascending: true, nullsFirst: false })
      .limit(8),
  ])

  const categories: CategoryRow[] = (categoriesData ?? []).filter((c) => c.slug !== "gas")
  const products = ((productsData ?? []) as ProductRow[]).map((p) => toViewProduct(p, categories))
  const featuredRows = ((featuredData ?? []) as ProductRow[]).map((p) => toViewProduct(p, categories))
  const sliderProducts = featuredRows.length > 0 ? featuredRows : products.slice(0, 8)
  const featuredProducts = products.slice(0, 8)

  return (
    <div className="flex flex-col gap-12 py-8 md:py-10 transition-all duration-300">
      {/* Hero Section */}
      <section className="container">
        <div className="grid gap-6 lg:grid-cols-2 lg:gap-12 items-center">
          <div className="flex flex-col justify-center space-y-4">
            <div className="space-y-2">
              <p className="max-w-[600px] text-muted-foreground md:text-xl">
                Buy and sell items directly. No middlemen, no fees.
              </p>
            </div>
            <div className="flex flex-col gap-2 min-[400px]:flex-row">
              <Link href="/products">
                <Button size="lg" className="transition-all duration-300 hover:scale-105">
                  Browse Products
                </Button>
              </Link>
            </div>
          </div>
          <div className="flex justify-center">
            <div className="w-full max-w-[500px] h-[300px] md:h-[350px]">
              {sliderProducts.length > 0 ? (
                <ProductSlider products={sliderProducts as any} />
              ) : (
                <div className="flex h-full items-center justify-center text-muted-foreground">
                  No products yet
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="container">
        <div className="flex flex-col gap-4">
          <div className="space-y-2">
            <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Categories</h2>
            <p className="text-muted-foreground">Browse products by category</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
            {categories.map((category) => (
              <Link key={category.slug} href={`/products/category/${category.slug}`}>
                <Card className="h-full category-card">
                  <CardContent className="flex flex-col items-center justify-center p-6 text-center">
                    {categoryIcons[category.name] ?? <ShoppingBag className="h-6 w-6" />}
                    <h3 className="mt-3 font-medium">{category.name}</h3>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products Section */}
      <section className="container">
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Featured Products</h2>
              <p className="text-muted-foreground">Recently added items from fellow comrades</p>
            </div>
            <Link
              href="/products"
              className="hidden sm:flex items-center gap-1 text-sm font-medium text-primary transition-all duration-300 hover:translate-x-1"
            >
              View all
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {featuredProducts.length === 0 ? (
            <p className="text-center text-muted-foreground py-12">No products listed yet. Check back soon!</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {featuredProducts.map((product) => (
                <Link key={product.id} href={`/products/${product.id}`}>
                  <Card className="h-full overflow-hidden product-card">
                    <div className="aspect-square relative overflow-hidden">
                      <Image
                        src={product.image || "/placeholder.svg"}
                        alt={product.title}
                        fill
                        className="object-cover product-image"
                      />
                    </div>
                    <CardContent className="p-4">
                      <h3 className="font-semibold line-clamp-1">{product.title}</h3>
                      <p className="text-lg font-bold text-primary">{product.price}</p>
                      <p className="text-sm text-muted-foreground">Seller: {product.seller.name}</p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
          <Link
            href="/products"
            className="flex sm:hidden items-center justify-center gap-1 text-sm font-medium text-primary mt-2 transition-all duration-300 hover:translate-x-1"
          >
            View all products
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="bg-muted py-12 md:py-16 transition-all duration-300">
        <div className="container">
          <div className="flex flex-col gap-4 text-center">
            <h2 className="text-2xl font-bold tracking-tight md:text-3xl">How MSU Joint Works</h2>
            <p className="mx-auto max-w-[700px] text-muted-foreground md:text-lg">
              Connect with fellow Maseno University comrades to buy and sell items directly
            </p>
          </div>
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="flex flex-col items-center text-center transition-all duration-300 hover:transform hover:scale-105">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
                1
              </div>
              <h3 className="mt-4 text-xl font-semibold">Browse Products</h3>
              <p className="mt-2 text-muted-foreground">
                Find what you need from a wide range of products offered by fellow comrades
              </p>
            </div>
            <div className="flex flex-col items-center text-center transition-all duration-300 hover:transform hover:scale-105">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
                2
              </div>
              <h3 className="mt-4 text-xl font-semibold">Contact Seller</h3>
              <p className="mt-2 text-muted-foreground">Connect directly with the seller via WhatsApp or phone call</p>
            </div>
            <div className="flex flex-col items-center text-center transition-all duration-300 hover:transform hover:scale-105">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
                3
              </div>
              <h3 className="mt-4 text-xl font-semibold">Meet & Exchange</h3>
              <p className="mt-2 text-muted-foreground">Meet on campus to complete the transaction safely</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container py-8 md:py-12">
        <div className="flex flex-col items-center justify-center gap-4 text-center">
          <div className="space-y-2">
            <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Wanna Sell?</h2>
            <p className="mx-auto max-w-[600px] text-muted-foreground md:text-lg">
              Join MSU Joint today and connect with fellow Maseno University comrades
            </p>
          </div>
          <div className="flex flex-col gap-2 min-[400px]:flex-row">
            <Link href="https://seller.msujoint.com">
              <Button size="lg" className="transition-all duration-300 hover:scale-105">
                Become a seller
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
