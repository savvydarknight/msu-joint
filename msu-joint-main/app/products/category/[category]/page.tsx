"use client"

import type React from "react"
import { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Laptop, Smartphone, BookOpen, Home, ShoppingBag, Utensils, Search, ArrowLeft } from "lucide-react"
import { notFound, useParams } from "next/navigation"
import type { CategoryRow, LocationRow, ProductRow } from "@/lib/db/types"
import { toViewProduct, type ViewProduct } from "@/lib/view-model"
import { ProductCardSkeleton } from "@/components/product-card-skeleton"

const getIconComponent = (iconName?: string) => {
  switch (iconName) {
    case "Laptop":
      return <Laptop className="h-5 w-5" />
    case "Smartphone":
      return <Smartphone className="h-5 w-5" />
    case "BookOpen":
      return <BookOpen className="h-5 w-5" />
    case "Home":
      return <Home className="h-5 w-5" />
    case "ShoppingBag":
      return <ShoppingBag className="h-5 w-5" />
    case "Utensils":
      return <Utensils className="h-5 w-5" />
    default:
      return null
  }
}

export default function CategoryPage() {
  const params = useParams<{ category: string }>()
  const router = useRouter()
  const [searchTerm, setSearchTerm] = useState("")
  const [sortBy, setSortBy] = useState("newest")
  const [locationFilter, setLocationFilter] = useState("all")
  const [currentPage, setCurrentPage] = useState(1)

  const [category, setCategory] = useState<CategoryRow | null>(null)
  const [categories, setCategories] = useState<CategoryRow[]>([])
  const [locations, setLocations] = useState<LocationRow[]>([])
  const [products, setProducts] = useState<ViewProduct[]>([])
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [notFoundFlag, setNotFoundFlag] = useState(false)

  const ITEMS_PER_PAGE = 12

  useEffect(() => {
    fetch("/api/categories").then((r) => r.json()).then((cats: CategoryRow[]) => {
      setCategories(cats)
      const found = cats.find((c) => c.slug === params.category)
      if (!found) {
        setNotFoundFlag(true)
      } else {
        setCategory(found)
      }
    })
    fetch("/api/locations").then((r) => r.json()).then(setLocations)
  }, [params.category])

  const fetchProducts = useCallback(async () => {
    if (!category) return
    setLoading(true)
    const qs = new URLSearchParams()
    qs.set("category", category.slug)
    if (locationFilter !== "all") qs.set("location", locationFilter)
    if (searchTerm) qs.set("search", searchTerm)
    qs.set("sort", sortBy)
    qs.set("page", String(currentPage))
    qs.set("perPage", String(ITEMS_PER_PAGE))

    const res = await fetch(`/api/products?${qs.toString()}`)
    const data = await res.json()
    setProducts((data.products as ProductRow[]).map((p) => toViewProduct(p, categories)))
    setTotalPages(data.totalPages ?? 1)
    setLoading(false)
  }, [category, locationFilter, searchTerm, sortBy, currentPage, categories])

  useEffect(() => {
    fetchProducts()
  }, [fetchProducts])

  useEffect(() => {
    setCurrentPage(1)
  }, [searchTerm, locationFilter, sortBy])

  if (notFoundFlag) notFound()
  if (!category) {
    return <div className="container py-12 text-center text-muted-foreground">Loading...</div>
  }

  const handleSearch = (e: React.FormEvent) => e.preventDefault()
  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  return (
    <div className="container py-8 md:py-12 px-6">
      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-2">
          <Button
            variant="ghost"
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground w-fit p-0"
            onClick={() => router.back()}
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </Button>
          <div className="flex items-center gap-3">
            {getIconComponent(category.icon)}
            <h1 className="text-3xl font-bold tracking-tight">{category.name}</h1>
          </div>
        </div>

        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row items-center">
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
            <Select value={locationFilter} onValueChange={setLocationFilter}>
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
              placeholder={`Search ${category.name.toLowerCase()}...`}
              className="w-full pl-8 md:w-[250px]"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </form>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-12">
            <h2 className="text-xl font-semibold mb-2">No products found</h2>
            <p className="text-muted-foreground">
              There are currently no {category.name.toLowerCase()} listed in this category with the selected filters.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {products.map((product) => (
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
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex justify-center mt-8">
            <nav className="flex items-center gap-1">
              <Button variant="outline" size="icon" onClick={() => handlePageChange(Math.max(1, currentPage - 1))} disabled={currentPage === 1}>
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
                  <Button key={pageNum} variant={currentPage === pageNum ? "default" : "outline"} size="sm" onClick={() => handlePageChange(pageNum)}>
                    {pageNum}
                  </Button>
                )
              })}
              <Button variant="outline" size="icon" onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))} disabled={currentPage === totalPages}>
                ›
              </Button>
            </nav>
          </div>
        )}
      </div>
    </div>
  )
}
