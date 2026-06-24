"use client"

import { useEffect } from "react"
import { usePathname, useSearchParams } from "next/navigation"
import NProgress from "nprogress"

export function ProgressBar() {
  const pathname = usePathname()
  const searchParams = useSearchParams()

  useEffect(() => {
    // Configure NProgress
    NProgress.configure({
      showSpinner: false,
      minimum: 0.1,
      easing: "ease",
      speed: 400,
      trickleSpeed: 100,
      parent: "body",
    })
  }, [])

  useEffect(() => {
    // Start progress bar when navigation starts
    const startProgress = () => {
      NProgress.start()

      // Create overlay to prevent interaction during loading
      const overlay = document.createElement("div")
      overlay.id = "loading-overlay"
      overlay.style.position = "fixed"
      overlay.style.top = "0"
      overlay.style.left = "0"
      overlay.style.right = "0"
      overlay.style.bottom = "0"
      overlay.style.backgroundColor = "rgba(255, 255, 255, 0.01)"
      overlay.style.zIndex = "9998"
      overlay.style.pointerEvents = "all"
      document.body.appendChild(overlay)

      // Make page interactive at 80% load
      const makeInteractive = () => {
        if (NProgress.status >= 0.8 && overlay && overlay.parentNode) {
          overlay.parentNode.removeChild(overlay)
        }
      }

      // Set up interval to check progress
      const interval = setInterval(makeInteractive, 100)

      // Store interval ID for cleanup
      window.progressInterval = interval
    }

    const completeProgress = () => {
      NProgress.done()

      // Clean up overlay and interval
      const overlay = document.getElementById("loading-overlay")
      if (overlay && overlay.parentNode) {
        overlay.parentNode.removeChild(overlay)
      }

      if (window.progressInterval) {
        clearInterval(window.progressInterval)
      }
    }

    startProgress()

    // Complete the progress bar after a short delay
    const timer = setTimeout(() => {
      completeProgress()
    }, 500)

    return () => {
      clearTimeout(timer)
      completeProgress()
    }
  }, [pathname, searchParams])

  return null
}

