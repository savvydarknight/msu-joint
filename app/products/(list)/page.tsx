"use client"

import type React from "react"

import { useState, useEffect, useCallback, useRef } from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter, useSearchParams } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Laptop, Smartphone, BookOpen, HomeIcon, ShoppingBag, Utensils, Search, SlidersHorizontal } from "lucide-react"
import type { CategoryRow, LocationRow, ProductRow } from "@/lib/db/types"
import { toViewProduct, type ViewProduct } from "@/lib/view-model"
import { ProductCardSkeleton } from "@/components/product-card-skeleton"

const categoryIconFor = (icon?: string) => {
  switch (icon) {
    case "Laptop":
      return <Laptop className="h-4 w-4" />
    case "Smartphone":
      return <Smartphone className="h-4 w-4" />
    case "BookOpen":
      return <BookOpen className="h-4 w-4" />
    case "Home":
      return <HomeIcon className="h-4 w-4" />
    case "ShoppingBag":
      return <ShoppingBag className="h-4 w-4" />
    case "Utensils":
      return <Utensils className="h-4 w-4" />
    default:
      return null
  }
}

export default function ProductsPage() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [searchTerm, setSearchTerm] = useState(searchParams.get("search") || "")
  const [category, setCategory] = useState(searchParams.get("category") || "all")
  const [sortBy, setSortBy] = useState("newest")
  const [location, setLocation] = useState("all")
  const [currentPage, setCurrentPage] = useState(Number.parseInt(searchParams.get("page") || "1", 10))
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 200000])

  const [categories, setCategories] = useState<CategoryRow[]>([])
  const [locations, setLocations] = useState<LocationRow[]>([])
  const [products, setProducts] = useState<ViewProduct[]>([])
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)

  const ITEMS_PER_PAGE = 12

  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    fetch("/api/categories").then((r) => r.json()).then((cats: CategoryRow[]) => setCategories(cats)).catch(() => {})
    fetch("/api/locations").then((r) => r.json()).then(setLocations).catch(() => {})
  }, [])

  const syncingFromUrl = useRef(false)

  useEffect(() => {
    syncingFromUrl.current = true
    setSearchTerm(searchParams.get("search") || "")
    setCategory(searchParams.get("category") || "all")
    setCurrentPage(Number.parseInt(searchParams.get("page") || "1", 10))
  }, [searchParams])

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    setLoadError(false)
    const params = new URLSearchParams()
    if (category !== "all") params.set("category", category)
    if (location !== "all") params.set("location", location)
    if (searchTerm) params.set("search", searchTerm)
    if (priceRange[0] > 0) params.set("minPrice", String(priceRange[0]))
    params.set("maxPrice", String(priceRange[1]))
    params.set("sort", sortBy === "oldest" ? "oldest" : sortBy === "price-low" ? "price-low" : sortBy === "price-high" ? "price-high" : "newest")
    params.set("page", String(currentPage))
    params.set("perPage", String(ITEMS_PER_PAGE))

    try {
      const res = await fetch(`/api/products?${params.toString()}`)
      if (!res.ok) throw new Error("Request failed")
      const data = await res.json()
      setProducts((data.products as ProductRow[]).map((p) => toViewProduct(p, categories)))
      setTotalPages(data.totalPages ?? 1)
    } catch {
      setLoadError(true)
      setProducts([])
    } finally {
      setLoading(false)
    }
  }, [category, location, searchTerm, priceRange, sortBy, currentPage, categories])

  useEffect(() => {
    fetchProducts()
  }, [fetchProducts])

  useEffect(() => {
    if (syncingFromUrl.current) return
    setCurrentPage(1)
  }, [searchTerm, category, location, sortBy, priceRange])

  useEffect(() => {
    if (syncingFromUrl.current) {
      syncingFromUrl.current = false
      return
    }
    const params = new URLSearchParams()
    if (searchTerm) params.set("search", searchTerm)
    if (category !== "all") params.set("category", category)
    if (currentPage > 1) params.set("page", currentPage.toString())
    router.push(`/products${params.toString() ? `?${params.toString()}` : ""}`, { scroll: false })
  }, [searchTerm, category, currentPage, router])

  const handleSearch = (e: React.FormEvent) => e.preventDefault()
  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }
  const formatPrice = (price: number) => `KSh ${price.toLocaleString()}`

  return (
    <div className="container py-8 md:py-12 px-6">
      <div className="flex flex-col gap-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Products</h1>
        </div>

        {/* Desktop Filters */}
        <div className="hidden md:flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row items-center">
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat.slug} value={cat.slug}>
                    <div className="flex items-center gap-2">
                      {categoryIconFor(cat.icon)}
                      <span>{cat.name}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest First</SelectItem>
                <SelectItem value="oldest">Oldest First</SelectItem>
                <SelectItem value="price-low">Price: Low to High</SelectItem>
                <SelectItem value="price-high">Price: High to Low</SelectItem>
              </SelectContent>
            </Select>

            <Select value={location} onValueChange={setLocation}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Location" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Locations</SelectItem>
                {locations.map((loc) => (
                  <SelectItem key={loc.value} value={loc.value}>
                    {loc.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <form onSubmit={handleSearch} className="relative w-full md:w-auto">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search products..."
              className="w-full pl-8 md:w-[250px]"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </form>
        </div>

        {/* Mobile Filter Button */}
        <div className="flex md:hidden justify-between items-center">
          <form onSubmit={handleSearch} className="relative flex-1 max-w-[70%]">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search products..."
              className="w-full pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </form>
          <Sheet open={isFilterOpen} onOpenChange={setIsFilterOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="ml-2">
                <SlidersHorizontal className="h-4 w-4" />
                <span className="sr-only">Filter</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[280px] sm:w-[350px]">
              <div className="flex flex-col gap-6 py-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">Filters</h3>
                  <Button variant="ghost" size="sm" onClick={() => { setCategory("all"); setSortBy("newest"); setLocation("all") }}>
                    Reset
                  </Button>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Category</label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Categories</SelectItem>
                      {categories.map((cat) => (
                        <SelectItem key={cat.slug} value={cat.slug}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Sort By</label>
                  <Select value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Sort by" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="newest">Newest First</SelectItem>
                      <SelectItem value="oldest">Oldest First</SelectItem>
                      <SelectItem value="price-low">Price: Low to High</SelectItem>
                      <SelectItem value="price-high">Price: High to Low</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Location</label>
                  <Select value={location} onValueChange={setLocation}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select location" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Locations</SelectItem>
                      {locations.map((loc) => (
                        <SelectItem key={loc.value} value={loc.value}>
                          {loc.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button className="mt-4" onClick={() => setIsFilterOpen(false)}>
                  Apply Filters
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {loading ? (
            Array.from({ length: 8 }).map((_, i) => <ProductCardSkeleton key={i} />)
          ) : loadError ? (
            <div className="col-span-full text-center py-12">
              <h2 className="text-xl font-semibold mb-2">Couldn't load products</h2>
              <p className="text-muted-foreground mb-4">Check your connection and try again.</p>
              <Button onClick={fetchProducts}>Retry</Button>
            </div>
          ) : products.length === 0 ? (
            <div className="col-span-full text-center py-12">
              <h2 className="text-xl font-semibold mb-2">No products found</h2>
              <p className="text-muted-foreground">Try adjusting your search or filter criteria</p>
            </div>
          ) : (
            products.map((product) => (
              <Link key={product.id} href={`/products/${product.id}`}>
                <Card className="h-full overflow-hidden product-card">
                  <div className="aspect-square relative overflow-hidden">
                    <Image src={product.image} alt={product.title} fill className="object-cover product-image" />
                  </div>
                  <CardContent className="p-4">
                    <div className="flex flex-col gap-2">
                      <div>
                        <h3 className="font-semibold line-clamp-1">{product.title}</h3>
                        <p className="text-lg font-bold text-primary">{product.price}</p>
                      </div>
                      <div className="flex flex-col gap-1 text-sm text-muted-foreground">
                        <p>Seller: {product.seller.name}</p>
                        <p>Location: {product.location}</p>
                        <p>Posted: {product.date}</p>
                      </div>
                      <div className="mt-1">
                        <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold">
                          {product.categoryName}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center mt-8">
            <nav className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
              >
                ‹
              </Button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum = i + 1
                if (totalPages > 5) {
                  if (currentPage <= 3) pageNum = i + 1
                  else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i
                  else pageNum = currentPage - 2 + i
                }
                return (
                  <Button
                    key={pageNum}
                    variant={currentPage === pageNum ? "default" : "outline"}
                    size="sm"
                    onClick={() => handlePageChange(pageNum)}
                  >
                    {pageNum}
                  </Button>
                )
              })}
              <Button
                variant="outline"
                size="icon"
                onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
              >
                ›
              </Button>
            </nav>
          </div>
        )}
      </div>
    </div>
  )
}
