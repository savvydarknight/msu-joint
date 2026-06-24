"use client"

import type React from "react"

import { useState, useEffect, useMemo } from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import {
  Laptop,
  Smartphone,
  BookOpen,
  Home,
  ShoppingBag,
  Utensils,
  Search,
  SlidersHorizontal,
  ArrowLeft,
} from "lucide-react"
import { notFound } from "next/navigation"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Slider } from "@/components/ui/slider"
import { categories, locations, products } from "@/data"
import { formatRelativeTime } from "@/lib/utils"
import { slugify } from "@/utils/url-utils"

export default function CategoryPage({ params }: { params: { category: string } }) {
  const [searchTerm, setSearchTerm] = useState("")
  const [sortBy, setSortBy] = useState("newest")
  const [locationFilter, setLocationFilter] = useState("all")
  const [currentPage, setCurrentPage] = useState(1)
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 100000])
  const [maxPrice, setMaxPrice] = useState(100000)
  const router = useRouter()

  const ITEMS_PER_PAGE = 12

  // Check if the category exists
  const category = categories.find((cat) => cat.slug === params.category)

  if (!category) {
    notFound()
  }

  // Get icon component based on name
  const getIconComponent = (iconName: string | null) => {
    if (!iconName) return null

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

  const categoryIcon = category.icon ? getIconComponent(category.icon) : null

  // Calculate max price from category products
  useEffect(() => {
    const categoryProducts = products.filter(
      (product) => product.category.toLowerCase() === category.name.toLowerCase(),
    )

    const prices = categoryProducts.map((product) => {
      const price = Number.parseInt(product.price.replace(/[^\d]/g, ""))
      return isNaN(price) ? 0 : price
    })

    const max = Math.max(...prices)
    setMaxPrice(max)
    setPriceRange([0, max])
  }, [category.name])

  // Filter products
  const filteredProducts = useMemo(() => {
    // Filter products by category
    let result = products.filter((product) => product.category.toLowerCase() === category.name.toLowerCase())

    // Filter by search term
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase()
      result = result.filter((product) => {
        // Search in title
        if (product.title.toLowerCase().includes(searchLower)) return true

        // Search in seller name
        if (typeof product.seller === "string") {
          if (product.seller.toLowerCase().includes(searchLower)) return true
        } else if (product.seller.name.toLowerCase().includes(searchLower)) return true

        // Search in location
        if (product.location.toLowerCase().includes(searchLower)) return true

        // Search in date
        if (product.date.toLowerCase().includes(searchLower)) return true

        // Search in price (remove non-numeric characters and compare)
        const priceStr = product.price.toLowerCase()
        if (priceStr.includes(searchLower)) return true

        // Search in condition if available
        if (product.condition && product.condition.toLowerCase().includes(searchLower)) return true

        // Search in description if available
        if (product.description && product.description.toLowerCase().includes(searchLower)) return true

        return false
      })
    }

    // Filter by price range
    result = result.filter((product) => {
      const price = Number.parseInt(product.price.replace(/[^\d]/g, ""))
      return price >= priceRange[0] && price <= priceRange[1]
    })

    // Filter by location
    if (locationFilter !== "all") {
      result = result.filter((product) => product.location.toLowerCase().replace(/\s+/g, "-") === locationFilter)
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
          const priceA = Number.parseInt(a.price.replace(/[^\d]/g, ""))
          const priceB = Number.parseInt(b.price.replace(/[^\d]/g, ""))
          return priceA - priceB
        })
        break
      case "price-high":
        result = [...result].sort((a, b) => {
          const priceA = Number.parseInt(a.price.replace(/[^\d]/g, ""))
          const priceB = Number.parseInt(b.price.replace(/[^\d]/g, ""))
          return priceB - priceA
        })
        break
      default:
        break
    }

    return result
  }, [searchTerm, sortBy, locationFilter, category.name, priceRange])

  // Get available locations based on current filtered products (before location filter)
  const availableLocations = useMemo(() => {
    const locationSet = new Set<string>()
    locationSet.add("all")

    // Get locations from products that match the current search term, category, and price range
    let productsToCheck = products.filter((product) => product.category.toLowerCase() === category.name.toLowerCase())

    if (searchTerm) {
      productsToCheck = productsToCheck.filter(
        (product) =>
          product.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (typeof product.seller === "string"
            ? product.seller.toLowerCase().includes(searchTerm.toLowerCase())
            : product.seller.name.toLowerCase().includes(searchTerm.toLowerCase())),
      )
    }

    // Filter by price range
    productsToCheck = productsToCheck.filter((product) => {
      const price = Number.parseInt(product.price.replace(/[^\d]/g, ""))
      return price >= priceRange[0] && price <= priceRange[1]
    })

    productsToCheck.forEach((product) => {
      locationSet.add(product.location.toLowerCase().replace(/\s+/g, "-"))
    })

    return Array.from(locationSet)
  }, [searchTerm, category.name, priceRange])

  // Pagination
  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE)
  const paginatedProducts = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE
    return filteredProducts.slice(startIndex, startIndex + ITEMS_PER_PAGE)
  }, [filteredProducts, currentPage])

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [searchTerm, locationFilter, sortBy, priceRange])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    // Already handled by the useEffect
  }

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const handleGoBack = () => {
    router.back()
  }

  const formatPrice = (price: number) => {
    return `KSh ${price.toLocaleString()}`
  }

  return (
    <div className="container py-8 md:py-12 px-6 transition-all duration-300">
      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-2">
          <Button
            variant="ghost"
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground w-fit p-0 transition-all duration-300 hover:-translate-x-1"
            onClick={handleGoBack}
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </Button>
          <div className="flex items-center gap-3">
            {categoryIcon}
            <h1 className="text-3xl font-bold tracking-tight">{category.name}</h1>
          </div>
        </div>

        {/* Desktop Filters */}
        <div className="hidden md:flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row items-center">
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
              <Select defaultValue="all" onValueChange={setLocationFilter} value={locationFilter}>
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
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <form onSubmit={handleSearch} className="relative w-full md:w-auto">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder={`Search ${category.name.toLowerCase()}...`}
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
              placeholder={`Search ${category.name.toLowerCase()}...`}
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
                      setSortBy("newest")
                      setLocationFilter("all")
                      setPriceRange([0, maxPrice])
                    }}
                  >
                    Reset
                  </Button>
                </div>

                <div className="space-y-4">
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
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <label className="text-sm font-medium">Price Range</label>
                        <div className="text-xs text-muted-foreground">
                          {formatPrice(priceRange[0])} - {formatPrice(priceRange[1])}
                        </div>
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
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Location</label>
                    <Select value={locationFilter} onValueChange={setLocationFilter}>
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
        {paginatedProducts.length === 0 ? (
          <div className="text-center py-12">
            <h2 className="text-xl font-semibold mb-2">No products found</h2>
            <p className="text-muted-foreground">
              There are currently no {category.name.toLowerCase()} listed in this category with the selected filters.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {paginatedProducts.map((product) => (
              <Link key={product.id} href={`/products/${slugify(product.title)}-${product.id}`}>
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
                    <div className="flex flex-col gap-2">
                      <div>
                        <h3 className="font-semibold line-clamp-1">{product.title}</h3>
                        <p className="text-lg font-bold text-primary">{product.price}</p>
                      </div>
                      <div className="flex flex-col gap-1 text-sm text-muted-foreground">
                        <p>
                          Seller:{" "}
                          {typeof product.seller === "string"
                            ? product.seller
                            : product.seller && "name" in product.seller
                              ? product.seller.name
                              : "Unknown"}
                        </p>
                        <p>Location: {product.location}</p>
                        <p>Posted: {formatRelativeTime(product.postedAt)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}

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

