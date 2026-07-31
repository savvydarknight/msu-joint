"use client"

import Image from "next/image"
import Link from "next/link"
import useEmblaCarousel from "embla-carousel-react"
import Autoplay from "embla-carousel-autoplay"
import { useCallback, useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight } from "lucide-react"
import type { Product } from "@/data"

interface ProductSliderProps {
  products: Product[]
  title?: string
}

export default function ProductSlider({ products, title }: ProductSliderProps) {
  const autoplay = useRef(Autoplay({ delay: 5000, stopOnInteraction: false, stopOnMouseEnter: true }))
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true, align: "start" }, [autoplay.current])
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [canScrollPrev, setCanScrollPrev] = useState(false)
  const [canScrollNext, setCanScrollNext] = useState(false)

  const onSelect = useCallback(() => {
    if (!emblaApi) return
    setSelectedIndex(emblaApi.selectedScrollSnap())
    setCanScrollPrev(emblaApi.canScrollPrev())
    setCanScrollNext(emblaApi.canScrollNext())
  }, [emblaApi])

  useEffect(() => {
    if (!emblaApi) return
    onSelect()
    emblaApi.on("select", onSelect)
    emblaApi.on("reInit", onSelect)
    return () => {
      emblaApi.off("select", onSelect)
      emblaApi.off("reInit", onSelect)
    }
  }, [emblaApi, onSelect])

  if (products.length === 0) return null

  return (
    <div className="product-slider relative w-full h-full rounded-lg">
      {title && <h2 className="text-2xl font-bold mb-4">{title}</h2>}

      <div className="overflow-hidden rounded-lg" ref={emblaRef}>
        <div className="flex">
          {products.map((product, index) => (
            <div key={product.id} className="relative min-w-0 flex-[0_0_100%]">
              <Link href={`/products/${product.id}`} className="block w-full h-full">
                <div className="relative w-full aspect-[4/3] md:aspect-[16/9]">
                  <Image
                    src={typeof product.image === "string" ? product.image : "/placeholder.svg"}
                    alt={product.title || "Product"}
                    fill
                    className="object-cover"
                    priority={index === 0}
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
          ))}
        </div>
      </div>

      <div className="slider-dots absolute bottom-2 left-0 right-0 flex justify-center gap-1 z-20">
        {products.map((_, index) => (
          <button
            key={index}
            className={`w-2 h-2 rounded-full transition-all ${
              index === selectedIndex ? "bg-white scale-125" : "bg-white/50"
            }`}
            onClick={() => emblaApi?.scrollTo(index)}
            aria-label={`Go to slide ${index + 1}`}
          />
        ))}
      </div>

      <div className="hidden sm:block">
        <Button
          onClick={() => emblaApi?.scrollPrev()}
          variant="outline"
          size="icon"
          className="slider-control absolute top-1/2 left-2 transform -translate-y-1/2 z-20 bg-background/80 hover:bg-background rounded-full"
          disabled={!canScrollPrev}
          aria-label="Previous slide"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button
          onClick={() => emblaApi?.scrollNext()}
          variant="outline"
          size="icon"
          className="slider-control absolute top-1/2 right-2 transform -translate-y-1/2 z-20 bg-background/80 hover:bg-background rounded-full"
          disabled={!canScrollNext}
          aria-label="Next slide"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
