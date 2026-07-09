"use client"

import { useEffect, useRef } from "react"
import { usePathname, useSearchParams } from "next/navigation"
import NProgress from "nprogress"

export function ProgressBar() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const hasLoadedRef = useRef(false)

  useEffect(() => {
    NProgress.configure({
      showSpinner: false,
      minimum: 0.15,
      easing: "ease",
      speed: 400,
      trickleSpeed: 100,
      parent: "body",
    })
  }, [])

  useEffect(() => {
    const overlay = document.createElement("div")
    overlay.id = "loading-overlay"
    overlay.style.position = "fixed"
    overlay.style.inset = "0"
    overlay.style.zIndex = "9998"
    overlay.style.background = "transparent"
    overlay.style.cursor = "wait"
    document.body.appendChild(overlay)

    const removeOverlay = () => {
      const el = document.getElementById("loading-overlay")
      if (el?.parentNode) el.parentNode.removeChild(el)
    }

    const hardTimeout = setTimeout(removeOverlay, 6000)

    if (!hasLoadedRef.current) {
      hasLoadedRef.current = true
      if (document.readyState === "complete") {
        removeOverlay()
        clearTimeout(hardTimeout)
      } else {
        window.addEventListener(
          "load",
          () => {
            removeOverlay()
            clearTimeout(hardTimeout)
          },
          { once: true }
        )
      }
      return () => clearTimeout(hardTimeout)
    }

    NProgress.start()
    intervalRef.current = setInterval(() => {
      if (NProgress.status !== null && NProgress.status >= 0.8) removeOverlay()
    }, 100)

    const settleTimer = setTimeout(() => {
      NProgress.done()
      removeOverlay()
      if (intervalRef.current) clearInterval(intervalRef.current)
    }, 500)

    return () => {
      clearTimeout(hardTimeout)
      clearTimeout(settleTimer)
      if (intervalRef.current) clearInterval(intervalRef.current)
      removeOverlay()
    }
  }, [pathname, searchParams])

  return null
}
