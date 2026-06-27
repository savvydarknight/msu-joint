"use client"

import type React from "react"
import { useEffect, useRef, useState, useCallback } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { useAuth } from "@/lib/auth/auth-context"
import {
  getConversation,
  getMessages,
  sendMessage,
  markMessagesRead,
  subscribeToConversationMessages,
} from "@/lib/chat/api"
import { uploadChatAttachment } from "@/lib/chat/attachments"
import type { ConversationRow, MessageRow } from "@/lib/chat/types"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/use-toast"
import { ArrowLeft, Paperclip, Loader2, FileText, X, Check, CheckCheck, Plus, Image as ImageIcon, ArrowUp, ChevronDown } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

function getInitials(name: string) {
  if (!name) return "U"
  const parts = name.trim().split(" ")
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase()
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase()
}

function formatTime(date: string) {
  return new Date(date).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
}

const TRUNCATE_LENGTH = 280
const MAX_MESSAGE_LENGTH = 2000

function MessageBody({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false)
  const isLong = text.length > TRUNCATE_LENGTH

  if (!isLong || expanded) {
    return (
      <p className="text-sm whitespace-pre-wrap break-words">
        {text}
        {isLong && (
          <button
            type="button"
            onClick={() => setExpanded(false)}
            className="ml-1 text-xs underline opacity-80 hover:opacity-100"
          >
            see less
          </button>
        )}
      </p>
    )
  }

  return (
    <p className="text-sm whitespace-pre-wrap break-words">
      {text.slice(0, TRUNCATE_LENGTH).trimEnd()}…{" "}
      <button
        type="button"
        onClick={() => setExpanded(true)}
        className="text-xs underline opacity-80 hover:opacity-100"
      >
        see more
      </button>
    </p>
  )
}

export default function SellerChatThreadPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const { user, loading } = useAuth()

  const [conversation, setConversation] = useState<ConversationRow | null>(null)
  const [messages, setMessages] = useState<MessageRow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [notFoundOrDenied, setNotFoundOrDenied] = useState(false)
  const [draft, setDraft] = useState("")
  const [isSending, setIsSending] = useState(false)
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [pendingPreview, setPendingPreview] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const photoInputRef = useRef<HTMLInputElement>(null)
  const [attachMenuOpen, setAttachMenuOpen] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    let active = true
    async function load() {
      if (!user) return
      const { data: convo, error } = await getConversation(params.id)
      if (!active) return
      if (error || !convo || (convo.buyer_id !== user.id && convo.seller_id !== user.id)) {
        setNotFoundOrDenied(true)
        setIsLoading(false)
        return
      }
      setConversation(convo)

      const { data: msgs } = await getMessages(params.id)
      if (!active) return
      setMessages(msgs)
      setIsLoading(false)
      markMessagesRead(params.id, user.id)
    }
    load()
    return () => {
      active = false
    }
  }, [params.id, user])

  useEffect(() => {
    const unsubscribe = subscribeToConversationMessages(params.id, (message) => {
      setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]))
      if (user && message.sender_id !== user.id) {
        markMessagesRead(params.id, user.id)
      }
    })
    return unsubscribe
  }, [params.id, user])

  const isInitialScrollRef = useRef(true)
  const [showScrollToBottom, setShowScrollToBottom] = useState(false)

  useEffect(() => {
    const container = scrollRef.current
    if (!container) return

    const handleScroll = () => {
      const distanceFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight
      setShowScrollToBottom(distanceFromBottom > 200)
    }

    container.addEventListener("scroll", handleScroll)
    handleScroll()
    return () => container.removeEventListener("scroll", handleScroll)
  }, [isLoading])

  const scrollToBottomSmooth = () => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" })
  }

  useEffect(() => {
    const container = scrollRef.current
    if (!container) return

    const scrollToBottom = () => {
      container.scrollTop = container.scrollHeight
    }

    if (isInitialScrollRef.current) {
      // Snap to bottom instantly on first load, after layout has settled.
      requestAnimationFrame(() => {
        requestAnimationFrame(scrollToBottom)
      })
      if (messages.length > 0) isInitialScrollRef.current = false
      return
    }

    // After the initial load, only auto-scroll if the user is already
    // near the bottom. If they've scrolled up to read history, leave
    // their scroll position alone.
    const distanceFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight
    if (distanceFromBottom < 150) {
      container.scrollTo({ top: container.scrollHeight, behavior: "smooth" })
    }
  }, [messages, pendingPreview])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 25 * 1024 * 1024) {
      toast({ title: "File too large", description: "Max attachment size is 25MB.", variant: "destructive" })
      return
    }
    setPendingFile(file)
    if (file.type.startsWith("image/")) {
      const reader = new FileReader()
      reader.onloadend = () => setPendingPreview(reader.result as string)
      reader.readAsDataURL(file)
    } else {
      setPendingPreview(null)
    }
  }

  const clearPendingFile = () => {
    setPendingFile(null)
    setPendingPreview(null)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const handleSend = useCallback(async () => {
    if (!user || !conversation) return
    if (!draft.trim() && !pendingFile) return
    if (draft.length > MAX_MESSAGE_LENGTH) return

    setIsSending(true)
    try {
      let attachment: { url: string; type: "image" | "video" | "file"; name: string } | undefined

      if (pendingFile) {
        attachment = await uploadChatAttachment(pendingFile, conversation.id, user.id)
      }

      const { error } = await sendMessage({
        conversationId: conversation.id,
        senderId: user.id,
        body: draft.trim() || undefined,
        attachmentUrl: attachment?.url,
        attachmentType: attachment?.type,
        attachmentName: attachment?.name,
      })

      if (error) throw new Error(error.message)

      setDraft("")
      clearPendingFile()
    } catch (err) {
      toast({
        title: "Couldn't send message",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSending(false)
    }
  }, [user, conversation, draft, pendingFile])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  if (loading || !user || isLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (notFoundOrDenied || !conversation) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-3 text-center px-6">
        <p className="text-lg font-medium">Conversation not found</p>
        <p className="text-sm text-muted-foreground">It may have been deleted, or you don't have access to it.</p>
        <Button asChild variant="outline" className="mt-2">
          <Link href="/dashboard/chats">Back to Chats</Link>
        </Button>
      </div>
    )
  }

  const isBuyer = conversation.buyer_id === user.id
  const other = isBuyer ? conversation.seller : conversation.buyer

  return (
    <div className="flex flex-col h-[calc(100dvh-4.5rem)] md:h-screen">
      <div className="flex items-center gap-3 border-b px-4 py-3 shrink-0">
        <Button variant="ghost" size="icon" onClick={() => router.push("/dashboard/chats")} aria-label="Back">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <Avatar className="h-9 w-9">
          <AvatarImage src={other?.avatar_url} alt={other?.name} />
          <AvatarFallback>{getInitials(other?.name || "")}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="font-medium truncate">{other?.name || "Buyer"}</p>
          {conversation.product && (
            <p className="text-xs text-muted-foreground truncate">Re: {conversation.product.title}</p>
          )}
        </div>
      </div>

      <div className="relative flex-1 overflow-hidden">
        <div ref={scrollRef} className="h-full overflow-y-auto px-4 py-4 space-y-3">
          {messages.length === 0 && (
            <p className="text-center text-sm text-muted-foreground py-10">
              No messages yet. Replies show up here as buyers write in.
            </p>
          )}

          {messages.map((message) => {
            const isMine = message.sender_id === user.id
            return (
              <div key={message.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[75%] rounded-2xl px-3 py-2 ${
                    isMine ? "bg-primary/15 text-foreground" : "bg-muted/60 text-foreground"
                  }`}
                >
                  {message.attachment_url && message.attachment_type === "image" && (
                    <a href={message.attachment_url} target="_blank" rel="noopener noreferrer">
                      <Image
                        src={message.attachment_url}
                        alt={message.attachment_name || "Image"}
                        width={240}
                        height={240}
                        className="rounded-lg mb-1 object-cover max-h-60 w-auto"
                      />
                    </a>
                  )}
                  {message.attachment_url && message.attachment_type === "video" && (
                    <video src={message.attachment_url} controls className="rounded-lg mb-1 max-h-60 max-w-full" />
                  )}
                  {message.attachment_url && message.attachment_type === "file" && (
                    <a
                      href={message.attachment_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 rounded-lg p-2 mb-1 bg-background/60"
                    >
                      <FileText className="h-4 w-4 shrink-0" />
                      <span className="text-sm truncate">{message.attachment_name || "File"}</span>
                    </a>
                  )}
                  {message.body && <MessageBody text={message.body} />}
                  <div
                    className={`flex items-center gap-1 mt-1 text-[10px] text-muted-foreground ${
                      isMine ? "justify-end" : ""
                    }`}
                  >
                    <span>{formatTime(message.created_at)}</span>
                    {isMine && (message.read_at ? <CheckCheck className="h-3 w-3" /> : <Check className="h-3 w-3" />)}
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {showScrollToBottom && (
          <Button
            size="icon"
            variant="secondary"
            onClick={scrollToBottomSmooth}
            className="absolute bottom-4 left-1/2 -translate-x-1/2 h-9 w-9 rounded-full shadow-md border"
            aria-label="Scroll to latest messages"
          >
            <ChevronDown className="h-4 w-4" />
          </Button>
        )}
      </div>

      <div className="p-3 shrink-0">
        {pendingFile && (
          <div className="flex items-center gap-2 mb-2 rounded-lg border bg-muted/50 p-2 max-w-2xl mx-auto">
            {pendingPreview ? (
              <Image src={pendingPreview} alt="Preview" width={40} height={40} className="rounded object-cover h-10 w-10" />
            ) : (
              <FileText className="h-5 w-5 text-muted-foreground shrink-0" />
            )}
            <span className="text-sm truncate flex-1">{pendingFile.name}</span>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={clearPendingFile}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        )}

        <div className="flex flex-col gap-2 max-w-2xl mx-auto rounded-3xl border bg-muted/40 px-3 py-2.5 focus-within:border-ring transition-colors">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*,.pdf,.doc,.docx"
            className="hidden"
            onChange={handleFileSelect}
          />
          <input ref={photoInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileSelect} />

          <Textarea
            ref={textareaRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value.slice(0, MAX_MESSAGE_LENGTH))}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            rows={1}
            maxLength={MAX_MESSAGE_LENGTH}
            className="resize-none min-h-[36px] max-h-32 bg-transparent px-1 py-1.5 focus-visible:ring-0 focus-visible:ring-offset-0"
            style={{ border: "none", outline: "none", boxShadow: "none" }}
          />
          {draft.length > MAX_MESSAGE_LENGTH - 200 && (
            <p className="px-1 text-xs text-muted-foreground text-right">
              {draft.length}/{MAX_MESSAGE_LENGTH}
            </p>
          )}

          <div className="flex items-center justify-between">
            <Popover open={attachMenuOpen} onOpenChange={setAttachMenuOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="shrink-0 h-9 w-9 rounded-full"
                  aria-label="Add attachment"
                >
                  <Plus className="h-5 w-5" />
                </Button>
              </PopoverTrigger>
              <PopoverContent side="top" align="start" className="w-48 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setAttachMenuOpen(false)
                    fileInputRef.current?.click()
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-sm hover:bg-accent hover:text-accent-foreground transition-colors"
                >
                  <Paperclip className="h-4 w-4" />
                  Attach files
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAttachMenuOpen(false)
                    photoInputRef.current?.click()
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-sm hover:bg-accent hover:text-accent-foreground transition-colors"
                >
                  <ImageIcon className="h-4 w-4" />
                  Photos
                </button>
              </PopoverContent>
            </Popover>

            <Button
              size="icon"
              className="shrink-0 h-9 w-9 rounded-full"
              onClick={handleSend}
              disabled={isSending || (!draft.trim() && !pendingFile)}
              aria-label="Send message"
            >
              {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
