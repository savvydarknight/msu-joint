import type React from "react"
import { Suspense } from "react"
import type { Metadata, Viewport } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import Header from "@/components/header"
import { AppShell } from "@/components/app-shell"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/toaster"
import { ProgressBar } from "@/components/progress-bar"
import { AuthProvider } from "@/lib/auth/auth-context"
import { UnreadChatsProvider } from "@/lib/chat/unread-context"
import "@/styles/nprogress-custom.css"
// Add the gallery CSS import
import "@/styles/gallery.css"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "MSU Joint - Connect with Maseno University Comrades",
  description: "Buy and sell items directly with fellow Maseno University students",
    generator: 'v0.dev'
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  interactiveWidget: "resizes-content",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <AuthProvider>
          <UnreadChatsProvider>
          <Suspense fallback={null}>
            <ProgressBar />
          </Suspense>
          <div className="flex min-h-screen flex-col">
            <Header />
            <AppShell>{children}</AppShell>
          </div>
          <Toaster />
          </UnreadChatsProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}



import './globals.css'