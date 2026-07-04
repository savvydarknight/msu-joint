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

const SWIPE_THRESHOLD = 60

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
  const [dragX, setDragX] = useState(0)
  const [isSliding, setIsSliding] = useState(false)
  const [loadedThumbs, setLoadedThumbs] = useState<Set<number>>(new Set())
  const [pendingDirection, setPendingDirection] = useState<1 | -1 | null>(null)

  const imageRef = useRef<HTMLDivElement>(null)
  const trackWidthRef = useRef(0)
  const isMobile = useMediaQuery("(max-width: 768px)")

  useEffect(() => {
    setIsZoomed(false)
    setZoomScale(1)
    setZoomPosition({ x: 50, y: 50 })
  }, [selectedIndex])

  const handleThumbnailClick = (index: number) => {
    setSelectedIndex(index)
  }

  const handleFullscreenToggle = () => {
    setIsFullscreen(!isFullscreen)
    setIsZoomed(false)
    setZoomScale(1)
  }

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

  const getDistance = (touches: React.TouchList): number => {
    if (touches.length < 2) return 0
    const dx = touches[0].clientX - touches[1].clientX
    const dy = touches[0].clientY - touches[1].clientY
    return Math.sqrt(dx * dx + dy * dy)
  }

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
    const scaleFactor = distance / initialDistance
    const newZoomScale = Math.max(1, Math.min(4, initialZoomScale * scaleFactor))
    const maxZoom = 3
    setZoomScale(Math.min(newZoomScale, maxZoom))
  }

  const handlePinchEnd = () => {
    setInitialDistance(null)
    setCurrentDistance(null)
    if (zoomScale <= 1.05) {
      setIsZoomed(false)
      setZoomScale(1)
    }
  }

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      handlePinchStart(e)
      return
    }
    const target = e.currentTarget as HTMLElement
    trackWidthRef.current = target.getBoundingClientRect().width || window.innerWidth

    const touch = e.touches[0]
    setTouchStart({ x: touch.clientX, y: touch.clientY })

    if (isZoomed) setIsDragging(true)
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      handlePinchMove(e)
      return
    }
    const touch = e.touches[0]
    setTouchEnd({ x: touch.clientX, y: touch.clientY })

    if (isZoomed && isDragging && imageRef.current) {
      e.preventDefault()
      const rect = imageRef.current.getBoundingClientRect()
      const x = Math.max(0, Math.min(100, ((touch.clientX - rect.left) / rect.width) * 100))
      const y = Math.max(0, Math.min(100, ((touch.clientY - rect.top) / rect.height) * 100))
      setZoomPosition({ x, y })
      return
    }

    if (!isZoomed && touchStart) {
      const deltaY = Math.abs(touch.clientY - touchStart.y)
      const deltaX = touch.clientX - touchStart.x
      if (Math.abs(deltaX) > deltaY) {
        const atStart = selectedIndex === 0 && deltaX > 0
        const atEnd = selectedIndex === images.length - 1 && deltaX < 0
        setDragX(atStart || atEnd ? deltaX * 0.35 : deltaX)
      }
    }
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (e.touches.length === 0 && initialDistance !== null) {
      handlePinchEnd()
    }
    setIsDragging(false)

    if (!isZoomed && touchStart && touchEnd) {
      const deltaX = touchEnd.x - touchStart.x
      const deltaY = touchStart.y - touchEnd.y

      if (Math.abs(deltaX) > Math.abs(deltaY) * 2 && Math.abs(deltaX) > SWIPE_THRESHOLD && images.length > 1) {
        const goingNext = deltaX < 0
        const canMove = goingNext ? selectedIndex < images.length - 1 : selectedIndex > 0
        if (canMove) {
          setIsSliding(true)
          setPendingDirection(goingNext ? 1 : -1)
          setDragX(goingNext ? -trackWidthRef.current : trackWidthRef.current)
        } else {
          setIsSliding(true)
          setDragX(0)
        }
      } else {
        setIsSliding(true)
        setDragX(0)
      }
    } else {
      setIsSliding(true)
      setDragX(0)
    }

    setTouchStart(null)
    setTouchEnd(null)
  }

  const handleSlideTransitionEnd = () => {
    if (pendingDirection !== null) {
      setSelectedIndex((prev) => prev + pendingDirection)
      setPendingDirection(null)
    }
    setIsSliding(false)
    setDragX(0)
  }

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isFullscreen) return
      if (e.key === "ArrowLeft") handlePrevious()
      else if (e.key === "ArrowRight") handleNext()
      else if (e.key === "Escape") setIsFullscreen(false)
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isFullscreen])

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

  const currentImage = images[selectedIndex] || "/placeholder.svg"

  const swipeHandlers = {
    onTouchStart: handleTouchStart,
    onTouchMove: handleTouchMove,
    onTouchEnd: handleTouchEnd,
  }

  return (
    <div className="flex flex-col gap-4">
      <div
        ref={imageRef}
        className="aspect-square relative rounded-lg overflow-hidden border cursor-pointer group"
        onClick={handleFullscreenToggle}
        {...swipeHandlers}
      >
        <div
          className="absolute inset-0"
          style={{
            transform: `translateX(${dragX}px)`,
            transition: isSliding ? "transform 250ms ease-out" : "none",
          }}
          onTransitionEnd={handleSlideTransitionEnd}
        >
          <Image
            src={currentImage}
            alt={`${title} - Image ${selectedIndex + 1}`}
            fill
            className={`object-cover transition-opacity duration-200 ${isZoomed ? "opacity-0" : "opacity-100"}`}
            priority
          />
        </div>

        {isZoomed && (
          <div className="absolute inset-0 bg-black/5 overflow-hidden">
            <div
              className="absolute inset-0 transition-transform duration-200 ease-out"
              style={{
                backgroundImage: `url(${currentImage})`,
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

      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          {images.map((image, index) => (
            <div
              key={index}
              className={`relative shrink-0 w-[54px] h-[54px] rounded-lg overflow-hidden border cursor-pointer transition-all duration-300 ${
                selectedIndex === index ? "ring-2 ring-primary ring-offset-1" : "opacity-70 hover:opacity-100"
              }`}
              onClick={() => handleThumbnailClick(index)}
            >
              {!loadedThumbs.has(index) && <div className="absolute inset-0 bg-muted animate-pulse" />}
              <Image
                src={image || "/placeholder.svg"}
                alt={`${title} - Thumbnail ${index + 1}`}
                fill
                className="object-cover"
                onLoad={() => setLoadedThumbs((prev) => new Set(prev).add(index))}
              />
            </div>
          ))}
        </div>
      )}

      <Dialog open={isFullscreen} onOpenChange={setIsFullscreen}>
        <DialogContent
          className="max-w-screen-lg w-screen h-screen max-h-screen p-0 border-none bg-background/95 backdrop-blur-sm"
          onClick={() => setIsFullscreen(false)}
        >
          <div className="relative w-full h-full flex flex-col items-center justify-center">
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-4 right-4 z-[100] rounded-full bg-background/50 hover:bg-background/80 gallery-fullscreen-controls"
              onClick={(e) => {
                e.stopPropagation()
                setIsFullscreen(false)
              }}
            >
              <X className="h-6 w-6" />
            </Button>

            <div
              className="relative w-full h-full flex items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-full h-full relative overflow-hidden" {...swipeHandlers}>
                <div
                  className="w-full h-full relative"
                  style={{
                    transform: `translateX(${dragX}px)`,
                    transition: isSliding ? "transform 250ms ease-out" : "none",
                  }}
                  onTransitionEnd={handleSlideTransitionEnd}
                >
                  <Image
                    src={currentImage}
                    alt={`${title} - Image ${selectedIndex + 1}`}
                    fill
                    className="object-contain"
                    priority
                  />

                  {isZoomed && (
                    <div
                      className="absolute inset-0 transition-transform duration-200 ease-out"
                      style={{
                        backgroundImage: `url(${currentImage})`,
                        backgroundSize: `${zoomScale * 100}%`,
                        backgroundPosition: `${zoomPosition.x}% ${zoomPosition.y}%`,
                        backgroundRepeat: "no-repeat",
                      }}
                    />
                  )}
                </div>
              </div>

              <div className="absolute inset-x-0 bottom-8 flex justify-center gap-2 z-[100] gallery-fullscreen-controls gallery-dots">
                {images.length > 1 &&
                  images.map((_, index) => (
                    <button
                      key={index}
                      className={`w-3 h-3 rounded-full transition-all ${
                        index === selectedIndex ? "bg-primary scale-125" : "bg-primary/50"
                      }`}
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedIndex(index)
                      }}
                      aria-label={`Go to image ${index + 1}`}
                    />
                  ))}
              </div>

              {images.length > 1 && (
                <>
                  <Button
                    variant="outline"
                    size="icon"
                    className="absolute left-4 top-1/2 transform -translate-y-1/2 rounded-full bg-background/50 hover:bg-background/80 z-[100] gallery-fullscreen-controls gallery-nav-buttons"
                    onClick={(e) => {
                      e.stopPropagation()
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
                      e.stopPropagation()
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
