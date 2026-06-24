"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import Image from "next/image"
import Link from "next/link"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight } from "lucide-react"
import type { Product } from "@/data"
import { slugify } from "@/utils/url-utils"

interface ProductCarouselProps {
  products: Product[]
  title?: string
}

export default function ProductCarousel({ products, title }: ProductCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [touchStart, setTouchStart] = useState<number | null>(null)
  const [touchEnd, setTouchEnd] = useState<number | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [isMobile, setIsMobile] = useState(false)

  // Check if we're on mobile
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 640)
    }

    checkMobile()
    window.addEventListener("resize", checkMobile)

    return () => {
      window.removeEventListener("resize", checkMobile)
    }
  }, [])

  // Number of items to show based on screen size
  const getItemsToShow = () => {
    if (typeof window === "undefined") return 1
    if (window.innerWidth < 640) return 1
    if (window.innerWidth < 768) return 2
    if (window.innerWidth < 1024) return 3
    return 4
  }

  const [itemsToShow, setItemsToShow] = useState(1)

  useEffect(() => {
    const handleResize = () => {
      setItemsToShow(getItemsToShow())
    }

    handleResize()
    window.addEventListener("resize", handleResize)

    return () => {
      window.removeEventListener("resize", handleResize)
    }
  }, [])

  const totalSlides = Math.max(0, products.length - itemsToShow + 1)

  const nextSlide = () => {
    setCurrentIndex((prevIndex) => (prevIndex + 1) % totalSlides)
  }

  const prevSlide = () => {
    setCurrentIndex((prevIndex) => (prevIndex - 1 + totalSlides) % totalSlides)
  }

  // Auto-advance carousel
  useEffect(() => {
    const interval = setInterval(() => {
      if (!touchStart) {
        // Don't auto-advance while user is touching
        nextSlide()
      }
    }, 5000)

    return () => clearInterval(interval)
  }, [touchStart, totalSlides])

  // Touch handlers for mobile swipe
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.targetTouches[0].clientX)
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX)
  }

  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) return

    const distance = touchStart - touchEnd
    const isLeftSwipe = distance > 50
    const isRightSwipe = distance < -50

    if (isLeftSwipe && currentIndex < totalSlides - 1) {
      nextSlide()
    } else if (isRightSwipe && currentIndex > 0) {
      prevSlide()
    }

    setTouchStart(null)
    setTouchEnd(null)
  }

  return (
    <div className="carousel">
      {title && <h2 className="text-2xl font-bold mb-4">{title}</h2>}

      <div
        ref={containerRef}
        className="carousel-container"
        style={{ transform: `translateX(-${currentIndex * (100 / itemsToShow)}%)` }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {products.map((product) => (
          <div key={product.id} className="carousel-item" style={{ width: `${100 / itemsToShow}%` }}>
            <Link href={`/products/${slugify(product.title)}-${product.id}`}>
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
                  <div className="flex flex-col gap-1">
                    <h3 className="font-semibold line-clamp-1">{product.title}</h3>
                    <p className="text-lg font-bold text-primary">{product.price}</p>
                    <p className="text-sm text-muted-foreground line-clamp-1">
                      Seller: {typeof product.seller === "string" ? product.seller : product.seller.name}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          </div>
        ))}
      </div>

      {!isMobile && (
        <div className="carousel-controls">
          <Button
            onClick={prevSlide}
            variant="outline"
            size="icon"
            className="carousel-control"
            disabled={currentIndex === 0}
          >
            <ChevronLeft className="h-4 w-4" />
            <span className="sr-only">Previous</span>
          </Button>
          <Button
            onClick={nextSlide}
            variant="outline"
            size="icon"
            className="carousel-control"
            disabled={currentIndex === totalSlides - 1}
          >
            <ChevronRight className="h-4 w-4" />
            <span className="sr-only">Next</span>
          </Button>
        </div>
      )}
    </div>
  )
}

