"use client"

import type React from "react"
import { usePathname } from "next/navigation"
import Footer from "@/components/footer"

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isChatThread = pathname?.startsWith("/chat/")
  const isChatList = pathname === "/chats"
  const isProductsArea = pathname?.startsWith("/products")
  const isSettings = pathname === "/settings"
  const hideFooter = isChatThread || isChatList || isProductsArea || isSettings

  return (
    <>
      <main className={isChatThread ? "flex-1 px-0 overflow-hidden" : "flex-1 px-0 sm:px-6 md:px-0"}>{children}</main>
      {!hideFooter && <Footer />}
    </>
  )
}
