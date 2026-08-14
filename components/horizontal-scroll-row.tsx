"use client"

import { useRef } from "react"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight } from "lucide-react"

export default function HorizontalScrollRow({ children }: { children: React.ReactNode }) {
  const scrollRef = useRef<HTMLDivElement>(null)

  const scrollBy = (dir: 1 | -1) => {
    const el = scrollRef.current
    if (!el) return
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" })
  }

  return (
    <div className="relative group/scrollrow">
      <div
        ref={scrollRef}
        className="flex overflow-x-auto gap-4 pb-2 snap-x snap-mandatory scroll-px-4 -mx-4 px-4 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
      >
        {children}
      </div>
      <Button
        variant="secondary"
        size="icon"
        className="hidden sm:flex absolute left-0 top-1/2 -translate-y-1/2 rounded-full shadow-md opacity-0 group-hover/scrollrow:opacity-100 transition-opacity"
        onClick={() => scrollBy(-1)}
      >
        <ChevronLeft className="h-5 w-5" />
        <span className="sr-only">Scroll left</span>
      </Button>
      <Button
        variant="secondary"
        size="icon"
        className="hidden sm:flex absolute right-0 top-1/2 -translate-y-1/2 rounded-full shadow-md opacity-0 group-hover/scrollrow:opacity-100 transition-opacity"
        onClick={() => scrollBy(1)}
      >
        <ChevronRight className="h-5 w-5" />
        <span className="sr-only">Scroll right</span>
      </Button>
    </div>
  )
}
