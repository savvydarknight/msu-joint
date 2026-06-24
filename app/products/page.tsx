"use client"

import type React from "react"

import { useState, useEffect, useMemo } from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter, useSearchParams } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Laptop, Smartphone, BookOpen, HomeIcon, ShoppingBag, Utensils, Search, SlidersHorizontal } from "lucide-react"
import { Slider } from "@/components/ui/slider"
import { products, locations, categories, processProduct } from "@/data"
import { formatRelativeTime } from "@/utils/date-utils"
import { slugify } from "@/utils/url-utils"

// Helper function to safely get price as number
const getPriceAsNumber = (price: any): number => {
  if (typeof price !== "string") return 0
  const numericPrice = price.replace(/[^\d]/g, "")
  const parsedPrice = Number.parseInt(numericPrice)
  return isNaN(parsedPrice) ? 0 : parsedPrice
}

// Helper function to safely check if a string includes a substring
const safeStringIncludes = (str: any, searchStr: string): boolean => {
  if (typeof str !== "string") return false
  return str.toLowerCase().includes(searchStr.toLowerCase())
}

// Helper function to safely get location slug
const getLocationSlug = (location: any): string => {
  if (typeof location !== "string") return ""
  return location.toLowerCase().replace(/\s+/g, "-")
}

// Update the getSellerName function at the top of the file
const getSellerName = (seller: any): string => {
  if (typeof seller === "string") return seller
  if (seller && typeof seller === "object" && "name" in seller) return seller.name
  if (seller && typeof seller === "object" && "sellerId" in seller) return `Seller ${seller.sellerId}`
  return "Seller" // Fallback to just "Seller" instead of "Unknown Seller"
}

// Process all products to ensure seller information is available
const processedProducts = products.map(processProduct)

export default function ProductsPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialSearchTerm = searchParams.get("search") || ""
  const initialCategory = searchParams.get("category") || "all"
  const initialPage = Number.parseInt(searchParams.get("page") || "1", 10)

  const [searchTerm, setSearchTerm] = useState(initialSearchTerm)
  const [category, setCategory] = useState(initialCategory)
  const [sortBy, setSortBy] = useState("newest")
  const [location, setLocation] = useState("all")
  const [currentPage, setCurrentPage] = useState(initialPage)
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 100000])
  const [maxPrice, setMaxPrice] = useState(100000)

  const ITEMS_PER_PAGE = 12

  // Calculate max price from all products
  useEffect(() => {
    const prices = processedProducts.map((product) => getPriceAsNumber(product.price))
    const max = Math.max(...prices)
    setMaxPrice(max)
    setPriceRange([0, max])
  }, [])

  // Filter products based on search, category, location, price range, and sort
  const filteredProducts = useMemo(() => {
    let result = [...processedProducts]

    // Filter by search term
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase()
      result = result.filter((product) => {
        // Search in title
        if (safeStringIncludes(product.title, searchLower)) return true

        // Search in seller name
        if (typeof product.seller === "string") {
          if (safeStringIncludes(product.seller, searchLower)) return true
        } else if (
          product.seller &&
          typeof product.seller === "object" &&
          "name" in product.seller &&
          typeof product.seller.name === "string"
        ) {
          if (safeStringIncludes(product.seller.name, searchLower)) return true
        }

        // Search in category
        if (safeStringIncludes(product.category, searchLower)) return true

        // Search in location
        if (safeStringIncludes(product.location, searchLower)) return true

        // Search in date
        if (safeStringIncludes(product.date, searchLower)) return true

        // Search in price
        if (safeStringIncludes(product.price, searchLower)) return true

        // Search in condition
        if (safeStringIncludes(product.condition, searchLower)) return true

        // Search in description
        if (safeStringIncludes(product.description, searchLower)) return true

        return false
      })
    }

    // Filter by category
    if (category !== "all") {
      result = result.filter((product) => {
        return typeof product.category === "string" && product.category.toLowerCase() === category
      })
    }

    // Filter by price range
    result = result.filter((product) => {
      const price = getPriceAsNumber(product.price)
      return price >= priceRange[0] && price <= priceRange[1]
    })

    // Filter by location
    if (location !== "all") {
      result = result.filter((product) => {
        return typeof product.location === "string" && getLocationSlug(product.location) === location
      })
    }

    // Sort products
    switch (sortBy) {
      case "newest":
        // No sorting needed as we assume the array is already sorted by newest
        break
      case "oldest":
        result = [...result].reverse()
        break
      case "price-low":
        result = [...result].sort((a, b) => {
          const priceA = getPriceAsNumber(a.price)
          const priceB = getPriceAsNumber(b.price)
          return priceA - priceB
        })
        break
      case "price-high":
        result = [...result].sort((a, b) => {
          const priceA = getPriceAsNumber(a.price)
          const priceB = getPriceAsNumber(b.price)
          return priceB - priceA
        })
        break
      default:
        break
    }

    return result
  }, [searchTerm, category, sortBy, location, priceRange])

  // Get available locations based on current filtered products (before location filter)
  const availableLocations = useMemo(() => {
    const locationSet = new Set<string>()
    locationSet.add("all")

    // Get locations from products that match the current search term, category, and price range
    let productsToCheck = [...processedProducts]

    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase()
      productsToCheck = productsToCheck.filter((product) => {
        // Check title
        const titleMatch = safeStringIncludes(product.title, searchLower)

        // Check seller
        let sellerMatch = false
        if (typeof product.seller === "string") {
          sellerMatch = safeStringIncludes(product.seller, searchLower)
        } else if (
          product.seller &&
          typeof product.seller === "object" &&
          "name" in product.seller &&
          typeof product.seller.name === "string"
        ) {
          sellerMatch = safeStringIncludes(product.seller.name, searchLower)
        }

        return titleMatch || sellerMatch
      })
    }

    if (category !== "all") {
      productsToCheck = productsToCheck.filter(
        (product) => typeof product.category === "string" && product.category.toLowerCase() === category,
      )
    }

    // Filter by price range
    productsToCheck = productsToCheck.filter((product) => {
      const price = getPriceAsNumber(product.price)
      return price >= priceRange[0] && price <= priceRange[1]
    })

    productsToCheck.forEach((product) => {
      if (typeof product.location === "string") {
        locationSet.add(getLocationSlug(product.location))
      }
    })

    return Array.from(locationSet)
  }, [searchTerm, category, priceRange])

  // Pagination
  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE)
  const paginatedProducts = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE
    return filteredProducts.slice(startIndex, startIndex + ITEMS_PER_PAGE)
  }, [filteredProducts, currentPage])

  // Update URL when filters change
  useEffect(() => {
    const params = new URLSearchParams()
    if (searchTerm) params.set("search", searchTerm)
    if (category !== "all") params.set("category", category)
    if (currentPage > 1) params.set("page", currentPage.toString())

    const url = `/products${params.toString() ? `?${params.toString()}` : ""}`
    router.push(url, { scroll: false })
  }, [searchTerm, category, currentPage, router])

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [searchTerm, category, location, sortBy, priceRange])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    // Already handled by the useEffect
  }

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const formatPrice = (price: number) => {
    return `KSh ${price.toLocaleString()}`
  }

  return (
    <div className="container py-8 md:py-12 px-6">
      <div className="flex flex-col gap-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Products</h1>
        </div>

        {/* Desktop Filters */}
        <div className="hidden md:flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row items-center">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Select defaultValue={category} onValueChange={setCategory} value={category}>
                <SelectTrigger className="w-full sm:w-[180px] transition-all duration-300">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.name} value={cat.slug}>
                      <div className="flex items-center gap-2">
                        {cat.icon === "Laptop" && <Laptop className="h-4 w-4" />}
                        {cat.icon === "Smartphone" && <Smartphone className="h-4 w-4" />}
                        {cat.icon === "BookOpen" && <BookOpen className="h-4 w-4" />}
                        {cat.icon === "Home" && <HomeIcon className="h-4 w-4" />}
                        {cat.icon === "ShoppingBag" && <ShoppingBag className="h-4 w-4" />}
                        {cat.icon === "Utensils" && <Utensils className="h-4 w-4" />}
                        <span>{cat.name}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Select defaultValue="newest" onValueChange={setSortBy} value={sortBy}>
                <SelectTrigger className="w-full sm:w-[180px] transition-all duration-300">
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

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Select defaultValue="all" onValueChange={setLocation} value={location}>
                <SelectTrigger className="w-full sm:w-[180px] transition-all duration-300">
                  <SelectValue placeholder="Location" />
                </SelectTrigger>
                <SelectContent>
                  {locations
                    .filter((loc) => availableLocations.includes(loc.value))
                    .map((loc) => (
                      <SelectItem key={loc.value} value={loc.value}>
                        {loc.label}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="flex flex-col gap-2">
                <span className="text-sm whitespace-nowrap">
                  Price: {formatPrice(priceRange[0])} - {formatPrice(priceRange[1])}
                </span>
                <div className="flex items-center gap-2">
                  <Slider
                    defaultValue={[0, maxPrice]}
                    min={0}
                    max={maxPrice}
                    step={1000}
                    value={priceRange}
                    onValueChange={(value) => setPriceRange(value as [number, number])}
                    className="w-[150px]"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    placeholder="Min"
                    className="w-[75px] h-8 text-xs"
                    value={priceRange[0]}
                    onChange={(e) => {
                      const value = Number.parseInt(e.target.value)
                      if (!isNaN(value) && value >= 0 && value <= priceRange[1]) {
                        setPriceRange([value, priceRange[1]])
                      }
                    }}
                  />
                  <span className="text-xs">-</span>
                  <Input
                    type="number"
                    placeholder="Max"
                    className="w-[75px] h-8 text-xs"
                    value={priceRange[1]}
                    onChange={(e) => {
                      const value = Number.parseInt(e.target.value)
                      if (!isNaN(value) && value >= priceRange[0] && value <= maxPrice) {
                        setPriceRange([priceRange[0], value])
                      }
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <form onSubmit={handleSearch} className="relative w-full md:w-auto">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search products..."
                className="w-full pl-8 md:w-[250px] transition-all duration-300"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </form>
          </div>
        </div>

        {/* Mobile Filter Button */}
        <div className="flex md:hidden justify-between items-center">
          <form onSubmit={handleSearch} className="relative flex-1 max-w-[70%]">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search products..."
              className="w-full pl-8 transition-all duration-300"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </form>
          <Sheet open={isFilterOpen} onOpenChange={setIsFilterOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="ml-2 transition-all duration-300">
                <SlidersHorizontal className="h-4 w-4" />
                <span className="sr-only">Filter</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[280px] sm:w-[350px]">
              <div className="flex flex-col gap-6 py-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">Filters</h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setCategory("all")
                      setSortBy("newest")
                      setLocation("all")
                      setPriceRange([0, maxPrice])
                    }}
                  >
                    Reset
                  </Button>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Category</label>
                    <Select value={category} onValueChange={setCategory}>
                      <SelectTrigger className="w-full transition-all duration-300">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((cat) => (
                          <SelectItem key={cat.name} value={cat.slug}>
                            <div className="flex items-center gap-2">
                              {cat.icon === "Laptop" && <Laptop className="h-4 w-4" />}
                              {cat.icon === "Smartphone" && <Smartphone className="h-4 w-4" />}
                              {cat.icon === "BookOpen" && <BookOpen className="h-4 w-4" />}
                              {cat.icon === "Home" && <HomeIcon className="h-4 w-4" />}
                              {cat.icon === "ShoppingBag" && <ShoppingBag className="h-4 w-4" />}
                              {cat.icon === "Utensils" && <Utensils className="h-4 w-4" />}
                              <span>{cat.name}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Sort By</label>
                    <Select value={sortBy} onValueChange={setSortBy}>
                      <SelectTrigger className="w-full transition-all duration-300">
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
                    <div className="flex justify-between items-center">
                      <label className="text-sm font-medium">Price Range</label>
                      <span className="text-xs text-muted-foreground">
                        {formatPrice(priceRange[0])} - {formatPrice(priceRange[1])}
                      </span>
                    </div>
                    <Slider
                      min={0}
                      max={maxPrice}
                      step={1000}
                      value={priceRange}
                      onValueChange={(value) => setPriceRange(value as [number, number])}
                      className="w-full"
                    />
                    <div className="flex items-center gap-2 mt-2">
                      <Input
                        type="number"
                        placeholder="Min"
                        className="w-full h-8 text-xs"
                        value={priceRange[0]}
                        onChange={(e) => {
                          const value = Number.parseInt(e.target.value)
                          if (!isNaN(value) && value >= 0 && value <= priceRange[1]) {
                            setPriceRange([value, priceRange[1]])
                          }
                        }}
                      />
                      <span className="text-xs">-</span>
                      <Input
                        type="number"
                        placeholder="Max"
                        className="w-full h-8 text-xs"
                        value={priceRange[1]}
                        onChange={(e) => {
                          const value = Number.parseInt(e.target.value)
                          if (!isNaN(value) && value >= priceRange[0] && value <= maxPrice) {
                            setPriceRange([priceRange[0], value])
                          }
                        }}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Location</label>
                    <Select value={location} onValueChange={setLocation}>
                      <SelectTrigger className="w-full transition-all duration-300">
                        <SelectValue placeholder="Select location" />
                      </SelectTrigger>
                      <SelectContent>
                        {locations
                          .filter((loc) => availableLocations.includes(loc.value))
                          .map((loc) => (
                            <SelectItem key={loc.value} value={loc.value}>
                              {loc.label}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <Button className="mt-4 transition-all duration-300" onClick={() => setIsFilterOpen(false)}>
                  Apply Filters
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {paginatedProducts.length === 0 ? (
            <div className="col-span-full text-center py-12">
              <h2 className="text-xl font-semibold mb-2">No products found</h2>
              <p className="text-muted-foreground">Try adjusting your search or filter criteria</p>
            </div>
          ) : (
            paginatedProducts.map((product) => (
              <Link key={product.id} href={`/products/${slugify(product.title)}-${product.id}`}>
                <Card className="h-full overflow-hidden product-card">
                  <div className="aspect-square relative overflow-hidden">
                    <Image
                      src={typeof product.image === "string" ? product.image : "/placeholder.svg"}
                      alt={typeof product.title === "string" ? product.title : "Product"}
                      fill
                      className="object-cover product-image"
                    />
                  </div>
                  <CardContent className="p-4">
                    <div className="flex flex-col gap-2">
                      <div>
                        <h3 className="font-semibold line-clamp-1">
                          {typeof product.title === "string" ? product.title : "Untitled Product"}
                        </h3>
                        <p className="text-lg font-bold text-primary">
                          {typeof product.price === "string" ? product.price : "Price unavailable"}
                        </p>
                      </div>
                      <div className="flex flex-col gap-1 text-sm text-muted-foreground">
                        <p>Seller: {getSellerName(product.seller)}</p>
                        <p>Location: {typeof product.location === "string" ? product.location : "Unknown"}</p>
                        <p>Posted: {formatRelativeTime(product.postedAt)}</p>
                      </div>
                      <div className="mt-1">
                        <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold">
                          {typeof product.category === "string" ? product.category : "Uncategorized"}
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
                className="transition-all duration-300"
              >
                <span className="sr-only">Previous</span>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                >
                  <path d="m15 18-6-6 6-6" />
                </svg>
              </Button>

              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                // Show pages around current page
                let pageNum = i + 1
                if (totalPages > 5) {
                  if (currentPage <= 3) {
                    pageNum = i + 1
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i
                  } else {
                    pageNum = currentPage - 2 + i
                  }
                }

                return (
                  <Button
                    key={pageNum}
                    variant={currentPage === pageNum ? "default" : "outline"}
                    size="sm"
                    onClick={() => handlePageChange(pageNum)}
                    className={`transition-all duration-300 ${currentPage === pageNum ? "font-medium" : ""}`}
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
                className="transition-all duration-300"
              >
                <span className="sr-only">Next</span>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                >
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </Button>
            </nav>
          </div>
        )}
      </div>
    </div>
  )
}

