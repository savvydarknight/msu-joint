"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

export default function TwitterRedirectPage() {
  const router = useRouter()

  useEffect(() => {
    // Redirect to Twitter page
    window.location.href = "https://twitter.com/msujoint"
  }, [])

  return (
    <div className="container py-20 flex flex-col items-center justify-center">
      <h1 className="text-2xl font-bold mb-4">Redirecting to Twitter...</h1>
      <p className="text-muted-foreground mb-8">
        You are being redirected to our Twitter page. If you are not redirected automatically, please click the button
        below.
      </p>
      <a
        href="https://twitter.com/msujoint"
        className="bg-primary text-primary-foreground hover:bg-primary/90 px-4 py-2 rounded transition-colors duration-300"
        target="_blank"
        rel="noopener noreferrer"
      >
        Go to Twitter
      </a>
    </div>
  )
}

