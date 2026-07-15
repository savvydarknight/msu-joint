"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight } from "lucide-react"
import type { Product } from "@/data"
import Link from "next/link"

interface ProductSliderProps {
  products: Product[]
  title?: string
}

export default function ProductSlider({ products, title }: ProductSliderProps) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [touchStart, setTouchStart] = useState<number | null>(null)
  const [touchEnd, setTouchEnd] = useState<number | null>(null)
  const [isMobile, setIsMobile] = useState(false)
  const [isAnimating, setIsAnimating] = useState(false)
  const sliderRef = useRef<HTMLDivElement>(null)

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

  const totalSlides = products.length

  const nextSlide = () => {
    if (isAnimating) return

    setIsAnimating(true)
    setCurrentIndex((prevIndex) => (prevIndex + 1) % totalSlides)

    setTimeout(() => {
      setIsAnimating(false)
    }, 500) // Match this with the CSS transition duration
  }

  const prevSlide = () => {
    if (isAnimating) return

    setIsAnimating(true)
    setCurrentIndex((prevIndex) => (prevIndex - 1 + totalSlides) % totalSlides)

    setTimeout(() => {
      setIsAnimating(false)
    }, 500) // Match this with the CSS transition duration
  }

  // Auto-advance slider
  useEffect(() => {
    const interval = setInterval(() => {
      if (!touchStart && !isAnimating) {
        // Don't auto-advance while user is touching or during animation
        nextSlide()
      }
    }, 5000)

    return () => clearInterval(interval)
  }, [touchStart, isAnimating, totalSlides])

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

    if (isLeftSwipe) {
      nextSlide()
    } else if (isRightSwipe) {
      prevSlide()
    }

    setTouchStart(null)
    setTouchEnd(null)
  }

  // Helper function to safely get seller name
  const getSellerName = (seller: any): string => {
    if (typeof seller === "string") return seller
    if (seller && typeof seller === "object" && "name" in seller) return seller.name
    return "Unknown Seller"
  }

  if (products.length === 0) {
    return null
  }

  return (
    <div className="product-slider relative w-full h-full overflow-hidden rounded-lg">
      {title && <h2 className="text-2xl font-bold mb-4">{title}</h2>}

      <div
        ref={sliderRef}
        className="slider-container relative w-full h-full"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {products.map((product, index) => {
          const isCurrent = index === currentIndex
          const isNext = index === (currentIndex + 1) % totalSlides
          const isPrev = index === (currentIndex - 1 + totalSlides) % totalSlides
          const positionClass = isCurrent
            ? "translate-x-0 z-10"
            : isNext
              ? "translate-x-full z-0"
              : isPrev
                ? "-translate-x-full z-0"
                : "translate-x-full z-0"
          const transitionClass = isCurrent || isNext || isPrev ? "transition-transform duration-500 ease-out" : "transition-none"

          return (
            <div
              key={product.id}
              className={`slider-item absolute top-0 left-0 w-full h-full ${transitionClass} ${positionClass}`}
            >
              <Link href={`/products/${product.id}`} className="block w-full h-full">
                <div className="relative w-full h-full aspect-[4/3] md:aspect-[16/9]">
                  <Image
                    src={typeof product.image === "string" ? product.image : "/placeholder.svg"}
                    alt={product.title || "Product"}
                    fill
                    className="object-cover"
                    priority={isCurrent}
                  />
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-4 text-white">
                    <h3 className="font-semibold text-lg md:text-xl line-clamp-1">
                      {product.title || "Untitled Product"}
                    </h3>
                    {product.condition && (
                      <p className="text-sm md:text-base opacity-90">
                        {typeof product.condition === "string" ? product.condition : ""}
                      </p>
                    )}
                  </div>
                </div>
              </Link>
            </div>
          )
        })}
      </div>

      <div className="slider-dots absolute bottom-2 left-0 right-0 flex justify-center gap-1 z-20">
        {products.map((_, index) => (
          <button
            key={index}
            className={`w-2 h-2 rounded-full transition-all ${
              index === currentIndex ? "bg-white scale-125" : "bg-white/50"
            }`}
            onClick={() => {
              if (!isAnimating) {
                setIsAnimating(true)
                setCurrentIndex(index)
                setTimeout(() => setIsAnimating(false), 500)
              }
            }}
            aria-label={`Go to slide ${index + 1}`}
          />
        ))}
      </div>

      {!isMobile && (
        <>
          <Button
            onClick={prevSlide}
            variant="outline"
            size="icon"
            className="slider-control absolute top-1/2 left-2 transform -translate-y-1/2 z-20 bg-background/80 hover:bg-background rounded-full"
            disabled={isAnimating}
            aria-label="Previous slide"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            onClick={nextSlide}
            variant="outline"
            size="icon"
            className="slider-control absolute top-1/2 right-2 transform -translate-y-1/2 z-20 bg-background/80 hover:bg-background rounded-full"
            disabled={isAnimating}
            aria-label="Next slide"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </>
      )}
    </div>
  )
}

