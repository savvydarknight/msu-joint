"use client"

import { useEffect, useState, useCallback } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth/auth-context"
import { listConversations, deleteConversationForUser, subscribeToUserConversations } from "@/lib/chat/api"
import { subscribeToOnlineUsers } from "@/lib/chat/presence"
import type { ConversationListItem } from "@/lib/chat/types"
import { formatRelativeTime } from "@/utils/date-utils"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { MessageSquare, Trash2, Loader2 } from "lucide-react"

function getInitials(name: string) {
  if (!name) return "U"
  const parts = name.trim().split(" ")
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase()
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase()
}

export default function ChatsPage() {
  const router = useRouter()
  const { user, loading } = useAuth()
  const [conversations, setConversations] = useState<ConversationListItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [deleteTarget, setDeleteTarget] = useState<ConversationListItem | null>(null)
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set())

  useEffect(() => {
    const unsubscribe = subscribeToOnlineUsers(setOnlineUsers)
    return unsubscribe
  }, [])
  const [isDeleting, setIsDeleting] = useState(false)

  const refresh = useCallback(async () => {
    if (!user) return
    const data = await listConversations(user.id)
    setConversations(data)
    setIsLoading(false)
  }, [user])

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login")
    }
  }, [loading, user, router])

  useEffect(() => {
    if (user) refresh()
  }, [user, refresh])

  useEffect(() => {
    if (!user) return
    const unsubscribe = subscribeToUserConversations(user.id, refresh)
    return unsubscribe
  }, [user, refresh])

  const handleDelete = async () => {
    if (!deleteTarget || !user) return
    setIsDeleting(true)
    await deleteConversationForUser(deleteTarget.id, user.id, true)
    setConversations((prev) => prev.filter((c) => c.id !== deleteTarget.id))
    setIsDeleting(false)
    setDeleteTarget(null)
  }

  if (loading || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="container max-w-2xl py-8 px-6">
      <h1 className="text-3xl font-bold tracking-tight mb-6">Chats</h1>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 p-3">
              <Skeleton className="h-12 w-12 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : conversations.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <MessageSquare className="h-10 w-10 text-muted-foreground mb-3" />
          <p className="text-muted-foreground">No conversations yet</p>
          <p className="text-sm text-muted-foreground mt-1">
            Message a seller from a product page to start chatting
          </p>
        </div>
      ) : (
        <div className="divide-y">
          {conversations.map((conversation) => (
            <div
              key={conversation.id}
              className="group flex items-center gap-3 py-3 transition-colors hover:bg-accent/50 rounded-md px-2 -mx-2"
            >
              <Link href={`/chat/${conversation.id}`} className="flex items-center gap-3 flex-1 min-w-0">
                <div className="relative shrink-0">
                  <Avatar className="h-12 w-12">
                    <AvatarImage
                      src={conversation.otherParticipant?.avatar_url}
                      alt={conversation.otherParticipant?.name}
                    />
                    <AvatarFallback>{getInitials(conversation.otherParticipant?.name || "")}</AvatarFallback>
                  </Avatar>
                  {conversation.otherParticipant && onlineUsers.has(conversation.otherParticipant.id) && (
                    <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-green-500 ring-2 ring-background" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className={`truncate ${conversation.unread ? "font-semibold" : "font-medium"}`}>
                      {conversation.otherParticipant?.name || "User"}
                    </p>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {formatRelativeTime(conversation.lastMessageAt)}
                    </span>
                  </div>
                  {conversation.product && (
                    <p className="text-xs text-muted-foreground truncate">Re: {conversation.product.title}</p>
                  )}
                  <p
                    className={`text-sm truncate ${conversation.unread ? "text-foreground font-medium" : "text-muted-foreground"}`}
                  >
                    {conversation.lastMessagePreview}
                  </p>
                </div>
                {conversation.unread && <span className="h-2 w-2 rounded-full bg-primary shrink-0" />}
              </Link>
              <Button
                variant="ghost"
                size="icon"
                className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                onClick={() => setDeleteTarget(conversation)}
                aria-label="Delete conversation"
              >
                <Trash2 className="h-4 w-4 text-muted-foreground" />
              </Button>
            </div>
          ))}
        </div>
      )}

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete conversation?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the chat with {deleteTarget?.otherParticipant?.name} from your list. This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
