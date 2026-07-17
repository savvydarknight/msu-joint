"use client"

import type React from "react"
import { useEffect, useRef, useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth/auth-context"
import {
  listConversations,
  deleteConversationForUser,
  reportConversation,
  blockUser,
  getBlockedUserIds,
  subscribeToUserConversations,
} from "@/lib/chat/api"
import { subscribeToOnlineUsers } from "@/lib/chat/presence"
import type { ConversationListItem } from "@/lib/chat/types"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { toast } from "@/components/ui/use-toast"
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
import { MessageSquare, Trash2, Loader2, Check, CheckCheck, Flag, X, MoreVertical, Ban } from "lucide-react"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

function getInitials(name: string) {
  if (!name) return "U"
  const parts = name.trim().split(" ")
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase()
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase()
}

function formatRelativeTime(date: string) {
  const diffMs = Date.now() - new Date(date).getTime()
  const diffSec = Math.floor(diffMs / 1000)
  const diffMin = Math.floor(diffSec / 60)
  const diffHour = Math.floor(diffMin / 60)
  const diffDay = Math.floor(diffHour / 24)

  if (diffSec < 5) return "just now"
  if (diffSec < 60) return `${diffSec} seconds ago`
  if (diffMin < 60) return `${diffMin}m ago`
  if (diffHour < 24) return `${diffHour}h ago`
  if (diffDay < 7) return `${diffDay}d ago`
  return new Date(date).toLocaleDateString()
}

const LONG_PRESS_MS = 450

export default function ChatsPage() {
  const router = useRouter()
  const { user, loading } = useAuth()
  const [conversations, setConversations] = useState<ConversationListItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set())
  const [blockedIds, setBlockedIds] = useState<Set<string>>(new Set())
  const [, setNowTick] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => setNowTick((t) => t + 1), 1000)
    return () => clearInterval(interval)
  }, [])

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const isSelecting = selectedIds.size > 0
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const longPressFiredRef = useRef(false)
  const pressStartPosRef = useRef<{ x: number; y: number } | null>(null)

  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [reportConfirmOpen, setReportConfirmOpen] = useState(false)
  const [blockConfirmOpen, setBlockConfirmOpen] = useState(false)
  const [reportReason, setReportReason] = useState("")
  const [isProcessing, setIsProcessing] = useState(false)

  useEffect(() => {
    const unsubscribe = subscribeToOnlineUsers(setOnlineUsers)
    return unsubscribe
  }, [])

  const refresh = useCallback(async () => {
    if (!user) return
    const [data, blocked] = await Promise.all([listConversations(user.id), getBlockedUserIds(user.id)])
    setConversations(data)
    setBlockedIds(blocked)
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

  const clearSelection = () => setSelectedIds(new Set())

  const toggleSelected = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handlePressStart = (e: React.PointerEvent, id: string) => {
    longPressFiredRef.current = false
    pressStartPosRef.current = { x: e.clientX, y: e.clientY }
    longPressTimerRef.current = setTimeout(() => {
      longPressFiredRef.current = true
      toggleSelected(id)
    }, LONG_PRESS_MS)
  }

  const handlePressMove = (e: React.PointerEvent) => {
    const start = pressStartPosRef.current
    if (!start || !longPressTimerRef.current) return
    const movedX = Math.abs(e.clientX - start.x)
    const movedY = Math.abs(e.clientY - start.y)
    // Treat noticeable movement as a scroll/drag, not a press-and-hold.
    if (movedX > 10 || movedY > 10) {
      clearTimeout(longPressTimerRef.current)
      longPressTimerRef.current = null
    }
  }

  const handlePressEnd = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current)
      longPressTimerRef.current = null
    }
    pressStartPosRef.current = null
  }

  const handleRowClick = (conversation: ConversationListItem) => {
    if (longPressFiredRef.current) {
      // The long press already toggled selection; suppress the resulting click/navigation.
      longPressFiredRef.current = false
      return
    }
    if (isSelecting) {
      toggleSelected(conversation.id)
    } else {
      router.push(`/chat/${conversation.id}`)
    }
  }

  const handleBulkDelete = async () => {
    if (!user || selectedIds.size === 0) return
    setIsProcessing(true)

    const targets = conversations.filter((c) => selectedIds.has(c.id))
    await Promise.all(targets.map((c) => deleteConversationForUser(c.id, user.id, c.isBuyer)))

    setConversations((prev) => prev.filter((c) => !selectedIds.has(c.id)))
    setIsProcessing(false)
    setDeleteConfirmOpen(false)
    clearSelection()
  }

  const handleBulkReport = async () => {
    if (!user || selectedIds.size === 0) return
    setIsProcessing(true)

    const ids = Array.from(selectedIds)
    const results = await Promise.all(ids.map((id) => reportConversation(id, user.id, reportReason.trim() || undefined)))
    const failed = results.filter((r) => r.error).length

    setIsProcessing(false)
    setReportConfirmOpen(false)
    setReportReason("")
    clearSelection()

    if (failed > 0) {
      toast({
        title: "Some reports couldn't be submitted",
        description: `${failed} of ${ids.length} failed. Please try again.`,
        variant: "destructive",
      })
    } else {
      toast({ title: "Report submitted", description: "Thanks — we'll review this." })
    }
  }

  const handleBulkBlock = async () => {
    if (!user || selectedIds.size === 0) return
    setIsProcessing(true)

    const targets = conversations.filter((c) => selectedIds.has(c.id) && c.otherParticipant?.id)
    const uniqueOtherIds = Array.from(new Set(targets.map((c) => c.otherParticipant.id)))

    const results = await Promise.all(uniqueOtherIds.map((id) => blockUser(user.id, id)))
    const failed = results.filter((r) => r.error).length

    setBlockedIds((prev) => {
      const next = new Set(prev)
      uniqueOtherIds.forEach((id) => next.add(id))
      return next
    })
    setIsProcessing(false)
    setBlockConfirmOpen(false)
    clearSelection()

    if (failed > 0) {
      toast({
        title: "Some users couldn't be blocked",
        description: `${failed} of ${uniqueOtherIds.length} failed. Please try again.`,
        variant: "destructive",
      })
    } else {
      toast({
        title: uniqueOtherIds.length > 1 ? "Users blocked" : "User blocked",
        description: "They can no longer message you.",
      })
    }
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
      <div className="flex items-center justify-between gap-3 mb-6 min-h-9">
        {isSelecting ? (
          <>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" className="h-9 w-9" onClick={clearSelection} aria-label="Cancel selection">
                <X className="h-5 w-5" />
              </Button>
              <span className="font-medium">{selectedIds.size} selected</span>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Selection actions">
                  <MoreVertical className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setReportConfirmOpen(true)} className="gap-2 cursor-pointer">
                  <Flag className="h-4 w-4" />
                  Report
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setBlockConfirmOpen(true)} className="gap-2 cursor-pointer">
                  <Ban className="h-4 w-4" />
                  Block
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => setDeleteConfirmOpen(true)}
                  className="gap-2 cursor-pointer text-destructive focus:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        ) : (
          <h1 className="text-3xl font-bold tracking-tight">Chats</h1>
        )}
      </div>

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
          {conversations.map((conversation) => {
            const isMine = conversation.lastMessageSenderId === user.id
            const isSelected = selectedIds.has(conversation.id)
            const isOtherOnline = !!conversation.otherParticipant && onlineUsers.has(conversation.otherParticipant.id)
            const isBlocked = !!conversation.otherParticipant && blockedIds.has(conversation.otherParticipant.id)

            return (
              <div
                key={conversation.id}
                role="button"
                tabIndex={0}
                onClick={() => handleRowClick(conversation)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault()
                    handleRowClick(conversation)
                  }
                }}
                onPointerDown={(e) => handlePressStart(e, conversation.id)}
                onPointerMove={handlePressMove}
                onPointerUp={handlePressEnd}
                onPointerLeave={handlePressEnd}
                onPointerCancel={handlePressEnd}
                onContextMenu={(e) => e.preventDefault()}
                className={`flex items-center gap-3 py-3 transition-colors rounded-md px-2 -mx-2 select-none cursor-pointer ${
                  isSelected ? "bg-primary/20 ring-1 ring-inset ring-primary/40" : "hover:bg-accent/50"
                }`}
                style={{ WebkitTouchCallout: "none" }}
              >
                <div className="relative shrink-0">
                  <Avatar className="h-12 w-12">
                    <AvatarImage
                      src={conversation.otherParticipant?.avatar_url}
                      alt={conversation.otherParticipant?.name}
                    />
                    <AvatarFallback>{getInitials(conversation.otherParticipant?.name || "")}</AvatarFallback>
                  </Avatar>
                  {isOtherOnline && (
                    <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-green-500 ring-2 ring-background" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className={`truncate ${conversation.unreadCount > 0 ? "font-semibold" : "font-medium"}`}>
                      {conversation.otherParticipant?.name || "User"}
                    </p>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {formatRelativeTime(conversation.lastMessageAt)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={`text-sm truncate ${
                        conversation.unreadCount > 0 ? "text-foreground font-medium" : "text-muted-foreground"
                      }`}
                    >
                      {isMine && <span className="text-muted-foreground">You: </span>}
                      {conversation.lastMessagePreview}
                    </p>
                    {isMine ? (
                      isBlocked ? (
                        <Check className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      ) : conversation.lastMessageReadAt ? (
                        <CheckCheck className="h-3.5 w-3.5 text-primary shrink-0" />
                      ) : isOtherOnline ? (
                        <CheckCheck className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      ) : (
                        <Check className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      )
                    ) : (
                      conversation.unreadCount > 0 && (
                        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[12px] font-medium text-primary-foreground shrink-0">
                          {conversation.unreadCount > 99 ? "99+" : conversation.unreadCount}
                        </span>
                      )
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {selectedIds.size > 1 ? `${selectedIds.size} conversations` : "conversation"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This removes {selectedIds.size > 1 ? "these conversations" : "this conversation"} from your list.
              If the other person hasn't deleted it too, they'll still see it. Once both sides delete, it's
              gone for good and any files in it are permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isProcessing}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBulkDelete}
              disabled={isProcessing}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isProcessing ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={reportConfirmOpen} onOpenChange={(open) => {
        setReportConfirmOpen(open)
        if (!open) setReportReason("")
      }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Report {selectedIds.size > 1 ? `${selectedIds.size} conversations` : "conversation"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              We'll review {selectedIds.size > 1 ? "these chats" : "this chat"} for a possible policy violation.
              This doesn't delete or hide anything for you.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <Label htmlFor="report-reason">Reason (optional)</Label>
            <Textarea
              id="report-reason"
              placeholder="What's going on?"
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              rows={3}
              maxLength={500}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isProcessing}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleBulkReport} disabled={isProcessing}>
              {isProcessing ? "Reporting..." : "Report"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={blockConfirmOpen} onOpenChange={setBlockConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Block {selectedIds.size > 1 ? `${selectedIds.size} people` : "this person"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {selectedIds.size > 1 ? "They" : "This person"} won't be able to message you again until you unblock
              from Settings.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isProcessing}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBulkBlock}
              disabled={isProcessing}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isProcessing ? "Blocking..." : "Block"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
