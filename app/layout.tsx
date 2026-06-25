import type React from "react"
import { Suspense } from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import Header from "@/components/header"
import Footer from "@/components/footer"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/toaster"
import { ProgressBar } from "@/components/progress-bar"
import { AuthProvider } from "@/lib/auth/auth-context"
import "@/styles/nprogress-custom.css"
// Add the gallery CSS import
import "@/styles/gallery.css"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "MSU Joint - Connect with Maseno University Comrades",
  description: "Buy and sell items directly with fellow Maseno University students",
    generator: 'v0.dev'
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
          <AuthProvider>
          <Suspense fallback={null}>
            <ProgressBar />
          </Suspense>
          <div className="flex min-h-screen flex-col">
            <Header />
            <main className="flex-1 px-0 sm:px-6 md:px-0">{children}</main>
            <Footer />
          </div>
          <Toaster />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}



import './globals.css'