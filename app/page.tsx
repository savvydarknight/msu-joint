import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Laptop, Smartphone, BookOpen, Home, ShoppingBag, Utensils, ArrowRight } from "lucide-react"
import { products, categories, processProduct } from "@/data"
import ProductSlider from "@/components/product-slider"

export default function HomePage() {
  const categoryIcons = {
    Electronics: <Laptop className="h-6 w-6" />,
    Phones: <Smartphone className="h-6 w-6" />,
    Books: <BookOpen className="h-6 w-6" />,
    Accommodation: <Home className="h-6 w-6" />,
    Clothing: <ShoppingBag className="h-6 w-6" />,
    Food: <Utensils className="h-6 w-6" />,
  }

  // Process all products to ensure seller information is available
  const processedProducts = products.map(processProduct)

  // Featured products for the slider (IDs 1, 2, 5, 6, 9, 10, 13, 15)
  const sliderProducts = processedProducts.filter((product) =>
    ["1", "2", "5", "6", "9", "10", "13", "15"].includes(product.id.toString()),
  )

  // Other featured products
  const featuredProducts = processedProducts.slice(0, 8)

  // Helper function to safely get seller name
  const getSellerName = (seller: any): string => {
    if (typeof seller === "string") return seller
    if (seller && typeof seller === "object" && "name" in seller) return seller.name
    return "Unknown Seller"
  }

  return (
    <div className="flex flex-col gap-12 py-8 md:py-10 transition-all duration-300">
      {/* Hero Section */}
      <section className="container">
        <div className="grid gap-6 lg:grid-cols-2 lg:gap-12 items-center">
          <div className="flex flex-col justify-center space-y-4">
            <div className="space-y-2">
              <h1 className="text-3xl font-bold tracking-tighter sm:text-5xl xl:text-6xl/none">
                Connect with Maseno Comrades
              </h1>
              <p className="max-w-[600px] text-muted-foreground md:text-xl">
                Buy and sell items directly with fellow Maseno University students. No middlemen, no fees.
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
              <ProductSlider products={sliderProducts} />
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
            {categories
              .filter((cat) => cat.slug !== "all")
              .map((category) => (
                <Link key={category.name} href={`/products/category/${category.slug}`}>
                  <Card className="h-full category-card">
                    <CardContent className="flex flex-col items-center justify-center p-6 text-center">
                      {categoryIcons[category.name as keyof typeof categoryIcons]}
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
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {featuredProducts.slice(0, 6).map((product) => (
              <Link key={product.id} href={`/products/${product.id}`} className="block sm:hidden">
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
                    <p className="text-sm text-muted-foreground">Seller: {getSellerName(product.seller)}</p>
                  </CardContent>
                </Card>
              </Link>
            ))}
            {featuredProducts.map((product) => (
              <Link key={product.id} href={`/products/${product.id}`} className="hidden sm:block">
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
                    <p className="text-sm text-muted-foreground">Seller: {getSellerName(product.seller)}</p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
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

