"use client"

import { createContext, useContext, useEffect, useState, useCallback } from "react"
import { usePathname } from "next/navigation"
import { useAuth } from "@/lib/auth/auth-context"
import { createClient } from "@/lib/supabase/client"
import { listConversations } from "@/lib/chat/api"

const STORAGE_KEY = "chats_last_seen_at"

const UnreadChatsContext = createContext<{ hasUnread: boolean }>({ hasUnread: false })

export function useUnreadChats() {
  return useContext(UnreadChatsContext)
}

export function UnreadChatsProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const pathname = usePathname()
  const [hasUnread, setHasUnread] = useState(false)

  const isInsideChats = pathname?.startsWith("/chats") || pathname?.startsWith("/chat/")

  const markSeen = useCallback(() => {
    localStorage.setItem(STORAGE_KEY, new Date().toISOString())
    setHasUnread(false)
  }, [])

  useEffect(() => {
    if (isInsideChats) markSeen()
  }, [pathname, isInsideChats, markSeen])

  useEffect(() => {
    if (!user) {
      setHasUnread(false)
      return
    }

    let active = true

    async function checkInitial() {
      const lastSeen = localStorage.getItem(STORAGE_KEY)
      const conversations = await listConversations(user.id)
      const hasNew = conversations.some(
        (c) =>
          c.unreadCount > 0 &&
          c.lastMessageSenderId &&
          c.lastMessageSenderId !== user.id &&
          (!lastSeen || new Date(c.lastMessageAt) > new Date(lastSeen))
      )
      if (active) setHasUnread(hasNew)
    }
    checkInitial()

    const supabase = createClient()
    const channel = supabase
      .channel("global-unread-messages")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          const message = payload.new as { sender_id: string }
          if (message.sender_id === user.id) return
          if (window.location.pathname.startsWith("/chats") || window.location.pathname.startsWith("/chat/")) {
            localStorage.setItem(STORAGE_KEY, new Date().toISOString())
            return
          }
          setHasUnread(true)
        }
      )
      .subscribe()

    return () => {
      active = false
      supabase.removeChannel(channel)
    }
  }, [user])

  return <UnreadChatsContext.Provider value={{ hasUnread }}>{children}</UnreadChatsContext.Provider>
}
