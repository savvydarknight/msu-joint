"use client"

import { useEffect } from "react"
import NProgress from "nprogress"
import { usePathname, useSearchParams } from "next/navigation"

export function LoadingProgress() {
  const pathname = usePathname()
  const searchParams = useSearchParams()

  useEffect(() => {
    // Configure NProgress
    NProgress.configure({
      showSpinner: false,
      minimum: 0.1,
      easing: "ease",
      speed: 500,
      trickleSpeed: 200,
    })

    // Create overlay element
    const createOverlay = () => {
      const overlay = document.createElement("div")
      overlay.id = "nprogress-overlay"
      overlay.style.position = "fixed"
      overlay.style.top = "0"
      overlay.style.left = "0"
      overlay.style.right = "0"
      overlay.style.bottom = "0"
      overlay.style.backgroundColor = "rgba(255, 255, 255, 0.5)"
      overlay.style.backdropFilter = "blur(2px)"
      overlay.style.zIndex = "9998"
      overlay.style.pointerEvents = "all"
      overlay.style.opacity = "0"
      overlay.style.transition = "opacity 0.3s ease"
      document.body.appendChild(overlay)
      return overlay
    }

    let overlay: HTMLElement | null = null

    const handleStart = () => {
      NProgress.start()

      // Create and show overlay
      overlay = createOverlay()
      setTimeout(() => {
        if (overlay) overlay.style.opacity = "1"
      }, 10)
    }

    const handleDone = () => {
      NProgress.done()

      // Hide and remove overlay
      if (overlay) {
        overlay.style.opacity = "0"
        setTimeout(() => {
          if (overlay && overlay.parentNode) {
            overlay.parentNode.removeChild(overlay)
          }
          overlay = null
        }, 300)
      }
    }

    // Add event listeners
    window.addEventListener("beforeunload", handleStart)
    window.addEventListener("load", handleDone)

    // Clean up
    return () => {
      window.removeEventListener("beforeunload", handleStart)
      window.removeEventListener("load", handleDone)

      if (overlay && overlay.parentNode) {
        overlay.parentNode.removeChild(overlay)
      }
    }
  }, [])

  // This effect runs on route changes
  useEffect(() => {
    const handleStart = () => {
      NProgress.start()

      // Create and show overlay
      const overlay = document.createElement("div")
      overlay.id = "nprogress-overlay"
      overlay.style.position = "fixed"
      overlay.style.top = "0"
      overlay.style.left = "0"
      overlay.style.right = "0"
      overlay.style.bottom = "0"
      overlay.style.backgroundColor = "rgba(255, 255, 255, 0.5)"
      overlay.style.backdropFilter = "blur(2px)"
      overlay.style.zIndex = "9998"
      overlay.style.pointerEvents = "all"
      overlay.style.opacity = "0"
      overlay.style.transition = "opacity 0.3s ease"
      document.body.appendChild(overlay)

      setTimeout(() => {
        overlay.style.opacity = "1"
      }, 10)
    }

    const handleDone = () => {
      NProgress.done()

      // Hide and remove overlay
      const overlay = document.getElementById("nprogress-overlay")
      if (overlay) {
        overlay.style.opacity = "0"
        setTimeout(() => {
          if (overlay && overlay.parentNode) {
            overlay.parentNode.removeChild(overlay)
          }
        }, 300)
      }
    }

    handleStart()

    // Simulate a minimum loading time to ensure the loader is visible
    const minLoadingTime = setTimeout(() => {
      handleDone()
    }, 500)

    return () => {
      clearTimeout(minLoadingTime)
    }
  }, [pathname, searchParams])

  return null
}

