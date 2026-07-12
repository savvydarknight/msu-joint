"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

export default function InstagramRedirectPage() {
  const router = useRouter()

  useEffect(() => {
    // Redirect to Instagram page
    window.location.href = "https://instagram.com/msujoint"
  }, [])

  return (
    <div className="container py-20 flex flex-col items-center justify-center">
      <h1 className="text-2xl font-bold mb-4">Redirecting to Instagram...</h1>
      <p className="text-muted-foreground mb-8">
        You are being redirected to our Instagram page. If you are not redirected automatically, please click the button
        below.
      </p>
      <a
        href="https://instagram.com/msujoint"
        className="bg-primary text-primary-foreground hover:bg-primary/90 px-4 py-2 rounded transition-colors duration-300"
        target="_blank"
        rel="noopener noreferrer"
      >
        Go to Instagram
      </a>
    </div>
  )
}

