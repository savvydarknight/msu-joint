"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { ChevronLeft, ChevronRight, X, Maximize } from "lucide-react"
import { useMediaQuery } from "@/hooks/use-media-query"

interface ProductImageGalleryProps {
  images: string[]
  title: string
}

export default function ProductImageGallery({ images, title }: ProductImageGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isZoomed, setIsZoomed] = useState(false)
  const [zoomPosition, setZoomPosition] = useState({ x: 50, y: 50 })
  const [zoomScale, setZoomScale] = useState(2)
  const [touchStart, setTouchStart] = useState<{ x: number; y: number } | null>(null)
  const [touchEnd, setTouchEnd] = useState<{ x: number; y: number } | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [initialDistance, setInitialDistance] = useState<number | null>(null)
  const [currentDistance, setCurrentDistance] = useState<number | null>(null)
  const [initialZoomScale, setInitialZoomScale] = useState<number>(1)
  const [isAnimating, setIsAnimating] = useState(false)

  const imageRef = useRef<HTMLDivElement>(null)
  const isMobile = useMediaQuery("(max-width: 768px)")

  // Reset zoom when selected image changes
  useEffect(() => {
    setIsZoomed(false)
    setZoomScale(1)
    setZoomPosition({ x: 50, y: 50 })
  }, [selectedIndex])

  // Handle thumbnail click
  const handleThumbnailClick = (index: number) => {
    setSelectedIndex(index)
  }

  // Handle fullscreen toggle
  const handleFullscreenToggle = () => {
    setIsFullscreen(!isFullscreen)
    setIsZoomed(false)
    setZoomScale(1)
  }

  // Handle navigation
  const handlePrevious = () => {
    if (isAnimating) return
    setIsAnimating(true)
    setSelectedIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1))
    setTimeout(() => setIsAnimating(false), 300)
  }

  const handleNext = () => {
    if (isAnimating) return
    setIsAnimating(true)
    setSelectedIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1))
    setTimeout(() => setIsAnimating(false), 300)
  }

  // Calculate distance between two touch points
  const getDistance = (touches: React.TouchList): number => {
    if (touches.length < 2) return 0
    const dx = touches[0].clientX - touches[1].clientX
    const dy = touches[0].clientY - touches[1].clientY
    return Math.sqrt(dx * dx + dy * dy)
  }

  // Handle pinch to zoom
  const handlePinchStart = (e: React.TouchEvent) => {
    if (e.touches.length < 2) return

    const distance = getDistance(e.touches)
    setInitialDistance(distance)
    setInitialZoomScale(zoomScale)
    setIsZoomed(true)
  }

  const handlePinchMove = (e: React.TouchEvent) => {
    if (e.touches.length < 2 || !initialDistance) return

    const distance = getDistance(e.touches)
    setCurrentDistance(distance)

    // Calculate new zoom scale based on pinch gesture
    const scaleFactor = distance / initialDistance
    const newZoomScale = Math.max(1, Math.min(4, initialZoomScale * scaleFactor))

    // Determine max zoom based on image quality (simplified)
    // In a real app, you'd check the actual image dimensions
    const maxZoom = 3
    const limitedZoomScale = Math.min(newZoomScale, maxZoom)

    setZoomScale(limitedZoomScale)
  }

  const handlePinchEnd = () => {
    setInitialDistance(null)
    setCurrentDistance(null)

    // If zoomed out completely, reset zoom state
    if (zoomScale <= 1.05) {
      setIsZoomed(false)
      setZoomScale(1)
    }
  }

  // Touch handlers for swipe and pan
  const handleTouchStart = (e: React.TouchEvent) => {
    // Handle pinch gesture
    if (e.touches.length === 2) {
      handlePinchStart(e)
      return
    }

    // Handle single touch (swipe or pan)
    const touch = e.touches[0]
    setTouchStart({ x: touch.clientX, y: touch.clientY })

    if (isZoomed) {
      setIsDragging(true)
    }
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    // Handle pinch gesture
    if (e.touches.length === 2) {
      handlePinchMove(e)
      return
    }

    // Handle single touch (swipe or pan)
    const touch = e.touches[0]
    setTouchEnd({ x: touch.clientX, y: touch.clientY })

    if (isZoomed && isDragging && imageRef.current) {
      e.preventDefault() // Prevent page scrolling when panning

      // Pan the image when zoomed
      const rect = imageRef.current.getBoundingClientRect()
      const x = Math.max(0, Math.min(100, ((touch.clientX - rect.left) / rect.width) * 100))
      const y = Math.max(0, Math.min(100, ((touch.clientY - rect.top) / rect.height) * 100))
      setZoomPosition({ x, y })
    }
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    // Handle pinch gesture end
    if (e.touches.length === 0 && initialDistance !== null) {
      handlePinchEnd()
    }

    // Reset dragging state
    setIsDragging(false)

    // Handle swipe if not zoomed
    if (!isZoomed && touchStart && touchEnd) {
      const deltaX = touchStart.x - touchEnd.x
      const deltaY = touchStart.y - touchEnd.y

      // Only handle horizontal swipes (not vertical)
      if (Math.abs(deltaX) > Math.abs(deltaY) * 2) {
        if (Math.abs(deltaX) > 50) {
          // Minimum swipe distance
          if (deltaX > 0) {
            handleNext()
          } else {
            handlePrevious()
          }
        }
      }
    }

    setTouchStart(null)
    setTouchEnd(null)
  }

  // Keyboard navigation for fullscreen mode
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isFullscreen) return

      if (e.key === "ArrowLeft") {
        handlePrevious()
      } else if (e.key === "ArrowRight") {
        handleNext()
      } else if (e.key === "Escape") {
        setIsFullscreen(false)
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isFullscreen])

  // Add mobile-specific styles
  useEffect(() => {
    const style = document.createElement("style")
    style.textContent = `
      @media (max-width: 768px) {
        .gallery-fullscreen-controls {
          opacity: 1 !important;
          visibility: visible !important;
        }
        .gallery-nav-buttons {
          display: flex !important;
        }
        .gallery-dots {
          bottom: 20px !important;
        }
      }
    `
    document.head.appendChild(style)

    return () => {
      document.head.removeChild(style)
    }
  }, [])

  return (
    <div className="flex flex-col gap-4">
      {/* Main Image */}
      <div
        ref={imageRef}
        className="aspect-square relative rounded-lg overflow-hidden border cursor-pointer group"
        onClick={handleFullscreenToggle}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <Image
          src={images[selectedIndex] || "/placeholder.svg"}
          alt={`${title} - Image ${selectedIndex + 1}`}
          fill
          className={`object-cover transition-all duration-300 ${isZoomed ? "opacity-0" : "opacity-100"}`}
          priority
        />

        {isZoomed && (
          <div className="absolute inset-0 bg-black/5 overflow-hidden">
            <div
              className="absolute inset-0 transition-transform duration-200 ease-out"
              style={{
                backgroundImage: `url(${images[selectedIndex] || "/placeholder.svg"})`,
                backgroundSize: `${zoomScale * 100}%`,
                backgroundPosition: `${zoomPosition.x}% ${zoomPosition.y}%`,
                backgroundRepeat: "no-repeat",
              }}
            />
            <Button
              variant="secondary"
              size="icon"
              className="absolute top-4 right-4 rounded-full bg-white/80 hover:bg-white z-10"
              onClick={(e) => {
                e.stopPropagation()
                setIsZoomed(false)
              }}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        )}

        <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button
            variant="secondary"
            size="icon"
            className="rounded-full bg-white/80 hover:bg-white"
            onClick={(e) => {
              e.stopPropagation()
              handleFullscreenToggle()
            }}
          >
            <Maximize className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Thumbnails */}
      {images.length > 1 && (
        <div className="grid grid-cols-4 gap-2">
          {images.map((image, index) => (
            <div
              key={index}
              className={`aspect-square relative rounded-lg overflow-hidden border cursor-pointer transition-all duration-300 ${
                selectedIndex === index ? "ring-2 ring-primary ring-offset-2" : "opacity-70 hover:opacity-100"
              }`}
              onClick={() => handleThumbnailClick(index)}
            >
              <Image
                src={image || "/placeholder.svg"}
                alt={`${title} - Thumbnail ${index + 1}`}
                fill
                className="object-cover"
              />
            </div>
          ))}
        </div>
      )}

      {/* Fullscreen Dialog */}
      <Dialog open={isFullscreen} onOpenChange={setIsFullscreen}>
        <DialogContent
          className="max-w-screen-lg w-screen h-screen max-h-screen p-0 border-none bg-background/95 backdrop-blur-sm"
          onClick={() => setIsFullscreen(false)} // Close on click outside
        >
          <div className="relative w-full h-full flex flex-col items-center justify-center">
            {/* Close button - always visible on mobile */}
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-4 right-4 z-[100] rounded-full bg-background/50 hover:bg-background/80 gallery-fullscreen-controls"
              onClick={(e) => {
                e.stopPropagation() // Prevent closing when clicking the button itself
                setIsFullscreen(false)
              }}
            >
              <X className="h-6 w-6" />
            </Button>

            <div
              className="relative w-full h-full flex items-center justify-center"
              onClick={(e) => e.stopPropagation()} // Prevent closing when clicking the image
            >
              <div
                className="w-full h-full relative"
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
              >
                <Image
                  src={images[selectedIndex] || "/placeholder.svg"}
                  alt={`${title} - Image ${selectedIndex + 1}`}
                  fill
                  className="object-contain"
                  priority
                />

                {isZoomed && (
                  <div
                    className="absolute inset-0 transition-transform duration-200 ease-out"
                    style={{
                      backgroundImage: `url(${images[selectedIndex] || "/placeholder.svg"})`,
                      backgroundSize: `${zoomScale * 100}%`,
                      backgroundPosition: `${zoomPosition.x}% ${zoomPosition.y}%`,
                      backgroundRepeat: "no-repeat",
                    }}
                  />
                )}
              </div>

              {/* Image navigation dots - always visible on mobile */}
              <div className="absolute inset-x-0 bottom-8 flex justify-center gap-2 z-[100] gallery-fullscreen-controls gallery-dots">
                {images.length > 1 &&
                  images.map((_, index) => (
                    <button
                      key={index}
                      className={`w-3 h-3 rounded-full transition-all ${
                        index === selectedIndex ? "bg-primary scale-125" : "bg-primary/50"
                      }`}
                      onClick={(e) => {
                        e.stopPropagation() // Prevent closing when clicking dots
                        setSelectedIndex(index)
                      }}
                      aria-label={`Go to image ${index + 1}`}
                    />
                  ))}
              </div>

              {/* Navigation buttons - always visible on mobile */}
              {images.length > 1 && (
                <>
                  <Button
                    variant="outline"
                    size="icon"
                    className="absolute left-4 top-1/2 transform -translate-y-1/2 rounded-full bg-background/50 hover:bg-background/80 z-[100] gallery-fullscreen-controls gallery-nav-buttons"
                    onClick={(e) => {
                      e.stopPropagation() // Prevent closing when clicking buttons
                      handlePrevious()
                    }}
                  >
                    <ChevronLeft className="h-6 w-6" />
                    <span className="sr-only">Previous image</span>
                  </Button>

                  <Button
                    variant="outline"
                    size="icon"
                    className="absolute right-4 top-1/2 transform -translate-y-1/2 rounded-full bg-background/50 hover:bg-background/80 z-[100] gallery-fullscreen-controls gallery-nav-buttons"
                    onClick={(e) => {
                      e.stopPropagation() // Prevent closing when clicking buttons
                      handleNext()
                    }}
                  >
                    <ChevronRight className="h-6 w-6" />
                    <span className="sr-only">Next image</span>
                  </Button>
                </>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

