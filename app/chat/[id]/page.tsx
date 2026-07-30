"use client"

import type React from "react"
import { useEffect, useRef, useState, useCallback } from "react"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { useAuth } from "@/lib/auth/auth-context"
import {
  getConversation,
  getMessages,
  sendMessage,
  markMessagesRead,
  subscribeToConversationMessages,
  blockUser,
  unblockUser,
  getBlockedUserIds,
} from "@/lib/chat/api"
import { uploadChatAttachment } from "@/lib/chat/attachments"
import { subscribeToOnlineUsers } from "@/lib/chat/presence"
import type { ConversationRow, MessageRow } from "@/lib/chat/types"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/use-toast"
import { ArrowLeft, Paperclip, Loader2, FileText, X, Check, CheckCheck, Image as ImageIcon, ArrowUp, ChevronDown, Reply, Download, FileType2, PlayCircle, Ban } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Dialog, DialogContent } from "@/components/ui/dialog"

const MEDIA_BOX_MAX_WIDTH = 280
const MEDIA_BOX_MAX_HEIGHT = 256

function getMediaBoxSize(width?: number | null, height?: number | null) {
  if (!width || !height) return { width: MEDIA_BOX_MAX_WIDTH, height: MEDIA_BOX_MAX_HEIGHT }
  const scale = Math.min(MEDIA_BOX_MAX_WIDTH / width, MEDIA_BOX_MAX_HEIGHT / height, 1)
  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}

function getInitials(name: string) {
  if (!name) return "U"
  const parts = name.trim().split(" ")
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase()
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase()
}

function formatTime(date: string) {
  return new Date(date).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
}

function formatLastSeen(lastSeenAt: string | null | undefined) {
  if (!lastSeenAt) return null
  const diffMs = Date.now() - new Date(lastSeenAt).getTime()
  const diffMin = Math.floor(diffMs / 60000)

  if (diffMin < 1) return "Last seen just now"
  if (diffMin < 60) return `Last seen ${diffMin}m ago`
  const diffHour = Math.floor(diffMin / 60)
  if (diffHour < 24) return `Last seen ${diffHour}h ago`
  const diffDay = Math.floor(diffHour / 24)
  if (diffDay < 7) return `Last seen ${diffDay}d ago`
  return `Last seen ${new Date(lastSeenAt).toLocaleDateString()}`
}

const TRUNCATE_LENGTH = 280
const MAX_MESSAGE_LENGTH = 2000
const MAX_IMAGE_SIZE = 1 * 1024 * 1024 // 1MB
const MAX_IMAGES_PER_SEND = 7
const MAX_FILE_SIZE = 4 * 1024 * 1024 // 4MB
const MAX_FILES_PER_SEND = 3

function formatDaySeparator(iso: string) {
  const date = new Date(iso)
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

  if (sameDay(date, today)) return "Today"
  if (sameDay(date, yesterday)) return "Yesterday"
  return date.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })
}

const PHONE_REGEX = /\+254\d{9}\b|254\d{9}\b|0\d{9}\b|\+[1-9]\d{6,14}\b|(?:\d[-\s]){6,14}\d/g
const URL_REGEX = /(https?:\/\/[^\s]+)/g

function tokenizeMessage(text: string) {
  const tokens: { type: "text" | "phone" | "url"; value: string }[] = []
  const combined = new RegExp(`${URL_REGEX.source}|${PHONE_REGEX.source}`, "g")
  let lastIndex = 0
  let match: RegExpExecArray | null
  while ((match = combined.exec(text)) !== null) {
    if (match.index > lastIndex) tokens.push({ type: "text", value: text.slice(lastIndex, match.index) })
    const value = match[0]
    tokens.push({ type: /^https?:\/\//.test(value) ? "url" : "phone", value })
    lastIndex = match.index + value.length
  }
  if (lastIndex < text.length) tokens.push({ type: "text", value: text.slice(lastIndex) })
  return tokens
}

function RichText({
  text,
  onPhoneTap,
  onLinkTap,
}: {
  text: string
  onPhoneTap: (value: string) => void
  onLinkTap: (value: string) => void
}) {
  return (
    <>
      {tokenizeMessage(text).map((token, i) => {
        if (token.type === "phone") {
          return (
            <button
              key={i}
              type="button"
              onClick={() => onPhoneTap(token.value)}
              className="underline decoration-dotted underline-offset-2 text-left"
            >
              {token.value}
            </button>
          )
        }
        if (token.type === "url") {
          return (
            <button
              key={i}
              type="button"
              onClick={() => onLinkTap(token.value)}
              className="underline decoration-dotted underline-offset-2 break-all text-left"
            >
              {token.value}
            </button>
          )
        }
        return <span key={i}>{token.value}</span>
      })}
    </>
  )
}

function groupMessagesByDay(messages: MessageRow[]) {
  const groups: { label: string; items: MessageRow[] }[] = []
  for (const message of messages) {
    const label = formatDaySeparator(message.created_at)
    const last = groups[groups.length - 1]
    if (last && last.label === label) {
      last.items.push(message)
    } else {
      groups.push({ label, items: [message] })
    }
  }
  return groups
}

function MessageBody({
  text,
  onPhoneTap,
  onLinkTap,
}: {
  text: string
  onPhoneTap: (value: string) => void
  onLinkTap: (value: string) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const isLong = text.length > TRUNCATE_LENGTH

  if (!isLong || expanded) {
    return (
      <p className="text-sm whitespace-pre-wrap break-words">
        <RichText text={text} onPhoneTap={onPhoneTap} onLinkTap={onLinkTap} />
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
      <RichText text={text.slice(0, TRUNCATE_LENGTH).trimEnd()} onPhoneTap={onPhoneTap} onLinkTap={onLinkTap} />…{" "}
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

function normalizePhoneForWhatsApp(raw: string) {
  const digits = raw.replace(/[^\d]/g, "")
  if (raw.trim().startsWith("+")) return digits
  if (digits.startsWith("254")) return digits
  if (digits.startsWith("0")) return `254${digits.slice(1)}`
  return digits
}

function isWhatsAppLink(url: string) {
  try {
    const host = new URL(url).hostname
    return host.includes("wa.me") || host.includes("whatsapp.com")
  } catch {
    return false
  }
}

function ActionSheet({
  state,
  onClose,
}: {
  state: { type: "phone"; value: string } | { type: "link"; value: string } | null
  onClose: () => void
}) {
  const actions =
    state?.type === "phone"
      ? [
          { label: "Call", onClick: () => (window.location.href = `tel:${state.value}`) },
          {
            label: "Open in WhatsApp",
            onClick: () => (window.location.href = `https://wa.me/${normalizePhoneForWhatsApp(state.value)}`),
          },
        ]
      : state?.type === "link"
        ? [
            {
              label: "Copy link",
              onClick: async () => {
                try {
                  await navigator.clipboard.writeText(state.value)
                  toast({ title: "Link copied" })
                } catch {
                  toast({ title: "Couldn't copy link", variant: "destructive" })
                }
              },
            },
            ...(isWhatsAppLink(state.value)
              ? [{ label: "Open in WhatsApp", onClick: () => (window.location.href = state.value) }]
              : []),
            { label: "Open in browser", onClick: () => window.open(state.value, "_blank") },
          ]
        : []

  return (
    <Dialog open={!!state} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="!max-w-sm !w-[90vw] !rounded-2xl !p-0 !gap-0 overflow-hidden [&>button]:hidden">
        <div className="px-4 py-3 border-b pr-4">
          <p className="text-sm text-muted-foreground truncate">{state?.value}</p>
        </div>
        <div className="flex flex-col">
          {actions.map((action, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                action.onClick()
                onClose()
              }}
              className="px-4 py-3 text-sm text-left truncate hover:bg-accent transition-colors"
            >
              {action.label}
            </button>
          ))}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-3 text-sm text-center text-muted-foreground hover:bg-accent transition-colors border-t"
          >
            Cancel
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

const SWIPE_THRESHOLD = 60
const SWIPE_MAX = 90

type LightboxItem = {
  type: "image" | "video" | "pdf" | "unsupported"
  url: string
  name?: string | null
  originX?: number
  originY?: number
}

const LARGE_MEDIA_THRESHOLD = 1.5 * 1024 * 1024

function isLargeAttachment(size: number | null | undefined) {
  return typeof size === "number" && size > LARGE_MEDIA_THRESHOLD
}

function formatFileSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${Math.round(bytes / 1024)} KB`
}

function LargeMediaPlaceholder({ type, size }: { type: "image" | "video"; size?: number | null }) {
  return (
    <div className="flex flex-col items-center justify-center gap-1.5 w-full h-full bg-muted/50 rounded-xl">
      {type === "image" ? (
        <ImageIcon className="h-6 w-6 text-muted-foreground" />
      ) : (
        <PlayCircle className="h-6 w-6 text-muted-foreground" />
      )}
      <span className="text-xs text-muted-foreground">Tap to load{size ? ` · ${formatFileSize(size)}` : ""}</span>
    </div>
  )
}

function isPdf(name?: string | null, url?: string) {
  const target = (name || url || "").toLowerCase()
  return target.endsWith(".pdf")
}

async function downloadWithName(url: string, name: string) {
  const res = await fetch(url)
  const blob = await res.blob()
  const blobUrl = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = blobUrl
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(blobUrl)
}

function PdfFrame({ url, name }: { url: string; name?: string | null }) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    let objectUrl: string | null = null
    fetch(url)
      .then((res) => res.blob())
      .then((blob) => {
        if (!active) return
        objectUrl = URL.createObjectURL(blob)
        setBlobUrl(objectUrl)
      })
      .catch(() => active && setFailed(true))
    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [url])

  if (failed) {
    return (
      <div className="flex flex-col items-center gap-3 text-center px-6 text-foreground">
        <FileType2 className="h-10 w-10 text-muted-foreground" />
        <p className="font-medium">{name || "File"}</p>
        <p className="text-sm text-muted-foreground">Couldn't load this PDF.</p>
      </div>
    )
  }
  if (!blobUrl) return <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
  return <iframe src={blobUrl} title={name || "PDF preview"} className="w-full h-full bg-white" />
}

function MediaLightbox({ item, onClose }: { item: LightboxItem | null; onClose: () => void }) {
  const [downloading, setDownloading] = useState(false)
  const [mediaLoaded, setMediaLoaded] = useState(false)

  useEffect(() => {
    setMediaLoaded(false)
  }, [item?.url])

  const handleDownload = async () => {
    if (!item || downloading) return
    setDownloading(true)
    try {
      await downloadWithName(item.url, item.name || "download")
    } finally {
      setDownloading(false)
    }
  }

  return (
    <Dialog open={!!item} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        style={
          item?.originX !== undefined && item?.originY !== undefined
            ? ({ "--tw-transform-origin": `${item.originX}px ${item.originY}px`, transformOrigin: `${item.originX}px ${item.originY}px` } as React.CSSProperties)
            : undefined
        }
        className="!max-w-none !w-screen !h-[100dvh] sm:!h-[90vh] sm:!max-w-4xl !border-none !bg-background !p-0 !gap-0 !grid-cols-1 !grid-rows-[auto_1fr] !translate-x-0 !translate-y-0 !left-0 !top-0 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:zoom-in-90 data-[state=closed]:zoom-out-90 duration-200 [&>button]:hidden"
      >
        {item && (
          <>
            <div className="flex items-center justify-between gap-2 bg-card border-b px-3 py-2 shrink-0">
              <p className="text-sm text-foreground/80 truncate">{item.name || "Preview"}</p>
              <div className="flex items-center gap-1 shrink-0">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="rounded-full text-foreground hover:bg-accent"
                  aria-label="Download"
                  onClick={handleDownload}
                  disabled={downloading}
                >
                  {downloading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Download className="h-5 w-5" />}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={onClose}
                  className="rounded-full text-foreground hover:bg-accent"
                  aria-label="Close"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>
            </div>

            <div className="min-h-0 flex items-center justify-center overflow-hidden bg-muted/30 relative">
              {!mediaLoaded && (item.type === "image" || item.type === "video") && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              )}
              {item.type === "image" && (
                <img
                  src={item.url}
                  alt={item.name || "Image"}
                  className={`max-h-full max-w-full w-auto h-auto object-contain transition-opacity duration-300 ${
                    mediaLoaded ? "opacity-100" : "opacity-0"
                  }`}
                  onLoad={() => setMediaLoaded(true)}
                />
              )}
              {item.type === "video" && (
                <video
                  src={item.url}
                  controls
                  autoPlay
                  playsInline
                  className={`max-h-full max-w-full w-auto h-auto transition-opacity duration-300 ${
                    mediaLoaded ? "opacity-100" : "opacity-0"
                  }`}
                  onLoadedData={() => setMediaLoaded(true)}
                />
              )}
              {item.type === "pdf" && <PdfFrame url={item.url} name={item.name} />}
              {item.type === "unsupported" && (
                <div className="flex flex-col items-center gap-3 text-center px-6 text-foreground">
                  <FileType2 className="h-10 w-10 text-muted-foreground" />
                  <p className="font-medium">{item.name || "File"}</p>
                  <p className="text-sm text-muted-foreground">This file can't be previewed in the browser.</p>
                  <Button type="button" variant="secondary" className="mt-1 gap-2" onClick={handleDownload} disabled={downloading}>
                    {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                    Download
                  </Button>
                </div>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

function SwipeableMessage({
  isMine,
  onReply,
  children,
}: {
  isMine: boolean
  onReply: () => void
  children: React.ReactNode
}) {
  const [dragX, setDragX] = useState(0)
  const startXRef = useRef<number | null>(null)
  const draggingRef = useRef(false)
  const triggeredRef = useRef(false)

  const handlePointerDown = (e: React.PointerEvent) => {
    startXRef.current = e.clientX
    draggingRef.current = true
    triggeredRef.current = false
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!draggingRef.current || startXRef.current === null) return
    const delta = e.clientX - startXRef.current
    const clamped = Math.max(0, Math.min(SWIPE_MAX, delta))
    setDragX(clamped)
    if (clamped > SWIPE_THRESHOLD && !triggeredRef.current) {
      triggeredRef.current = true
      if (navigator.vibrate) navigator.vibrate(10)
    }
  }

  const endDrag = () => {
    if (triggeredRef.current) onReply()
    draggingRef.current = false
    startXRef.current = null
    triggeredRef.current = false
    setDragX(0)
  }

  return (
    <div
      className="relative flex w-full items-center touch-pan-y overflow-x-hidden"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerLeave={endDrag}
      onPointerCancel={endDrag}
      style={{ touchAction: "pan-y" }}
    >
      <div
        className="absolute left-0 flex items-center justify-center text-muted-foreground transition-opacity"
        style={{ opacity: dragX / SWIPE_THRESHOLD }}
      >
        <Reply className="h-4 w-4" />
      </div>
      <div
        className={`flex w-full ${isMine ? "justify-end" : "justify-start"}`}
        style={{
          transform: `translateX(${dragX}px)`,
          transition: dragX === 0 ? "transform 150ms ease-out" : "none",
        }}
      >
        {children}
      </div>
    </div>
  )
}

export default function ChatThreadPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { user, loading } = useAuth()

  const [conversation, setConversation] = useState<ConversationRow | null>(null)
  const [messages, setMessages] = useState<MessageRow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [notFoundOrDenied, setNotFoundOrDenied] = useState(false)
  const [isBlockedByMe, setIsBlockedByMe] = useState(false)
  const [isUnblocking, setIsUnblocking] = useState(false)
  const [draft, setDraft] = useState("")
  const [isSending, setIsSending] = useState(false)
  const [pendingFiles, setPendingFiles] = useState<File[]>([])
  const [pendingPreviews, setPendingPreviews] = useState<Record<string, string>>({})
  const [pendingProduct, setPendingProduct] = useState<{
    id: string
    title: string
    price_label: string
    image_url?: string
  } | null>(null)
  const [replyTo, setReplyTo] = useState<MessageRow | null>(null)
  const [lightboxItem, setLightboxItem] = useState<LightboxItem | null>(null)
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({})
  const [actionSheet, setActionSheet] = useState<
    { type: "phone"; value: string } | { type: "link"; value: string } | null
  >(null)
  const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const photoInputRef = useRef<HTMLInputElement>(null)
  const [attachMenuOpen, setAttachMenuOpen] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [vvHeight, setVvHeight] = useState<number | null>(null)

  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = "auto"
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`
  }, [draft])

  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return

    let lastHeight = viewport.height
    setVvHeight(viewport.height)

    const handleViewportResize = () => {
      const container = scrollRef.current
      const grew = viewport.height > lastHeight
      lastHeight = viewport.height
      setVvHeight(viewport.height)
      window.scrollTo(0, 0)
      if (!container || !grew) return

      const distanceFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight
      if (distanceFromBottom < 300) {
        requestAnimationFrame(() => {
          container.scrollTop = container.scrollHeight
        })
      }
    }

    const handleViewportScroll = () => {
      window.scrollTo(0, 0)
    }

    viewport.addEventListener("resize", handleViewportResize)
    viewport.addEventListener("scroll", handleViewportScroll)
    return () => {
      viewport.removeEventListener("resize", handleViewportResize)
      viewport.removeEventListener("scroll", handleViewportScroll)
    }
  }, [])

  useEffect(() => {
    const pending = messages
      .map((m) => m.attachment_url)
      .filter((url): url is string => !!url && !url.startsWith("http") && !(url in signedUrls))
    if (pending.length === 0) return
    pending.forEach((key) => {
      fetch("/api/storage/signed-get", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.url) setSignedUrls((prev) => ({ ...prev, [key]: data.url }))
        })
    })
  }, [messages, signedUrls])

  const resolveUrl = (raw?: string | null) => {
    if (!raw) return null
    if (raw.startsWith("http")) return raw
    return signedUrls[raw] ?? null
  }

  useEffect(() => {
    if (!loading && !user) router.push("/login")
  }, [loading, user, router])

  useEffect(() => {
    const productId = searchParams.get("share_product")
    if (!productId) return
    fetch(`/api/products/${productId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((product) => {
        if (product) {
          setPendingProduct({
            id: product.id,
            title: product.title,
            price_label: product.price_label,
            image_url: product.image_url,
          })
        }
      })
      .finally(() => {
        router.replace(`/chat/${params.id}`)
      })
  }, [searchParams, params.id, router])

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

      const otherId = convo.buyer_id === user.id ? convo.seller_id : convo.buyer_id
      const blockedIds = await getBlockedUserIds(user.id)
      if (!active) return
      setIsBlockedByMe(blockedIds.has(otherId))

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
    const unsubscribe = subscribeToConversationMessages(
      params.id,
      (message) => {
        if (message.attachment_type === "product" && message.attachment_product_id && !message.attachment_product) {
          fetch(`/api/products/${message.attachment_product_id}`)
            .then((res) => (res.ok ? res.json() : null))
            .then((product) => {
              const hydrated = product
                ? {
                    ...message,
                    attachment_product: {
                      id: product.id,
                      title: product.title,
                      price_label: product.price_label,
                      image_url: product.image_url,
                    },
                  }
                : message
              setMessages((prev) => (prev.some((m) => m.id === hydrated.id) ? prev : [...prev, hydrated]))
            })
            .catch(() => {
              setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]))
            })
        } else {
          setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]))
        }
        if (user && message.sender_id !== user.id) {
          markMessagesRead(params.id, user.id)
        }
      },
      (updatedMessage) => {
        setMessages((prev) => prev.map((m) => (m.id === updatedMessage.id ? updatedMessage : m)))
      }
    )
    return unsubscribe
  }, [params.id, user])

  const isInitialScrollRef = useRef(true)
  const [showScrollToBottom, setShowScrollToBottom] = useState(false)
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set())

  useEffect(() => {
    const unsubscribe = subscribeToOnlineUsers(setOnlineUsers)
    return unsubscribe
  }, [])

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

  const scrollToMessage = (messageId: string) => {
    const el = document.getElementById(`message-${messageId}`)
    if (!el) return
    el.scrollIntoView({ behavior: "smooth", block: "center" })
    setHighlightedMessageId(messageId)
    setTimeout(() => setHighlightedMessageId((current) => (current === messageId ? null : current)), 1500)
  }

  useEffect(() => {
    const container = scrollRef.current
    if (!container) return

    const scrollToBottom = () => {
      container.scrollTop = container.scrollHeight
    }

    if (isInitialScrollRef.current) {
      requestAnimationFrame(() => {
        requestAnimationFrame(scrollToBottom)
      })
      if (messages.length > 0) isInitialScrollRef.current = false
      return
    }

    const distanceFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight
    if (distanceFromBottom < 150) {
      container.scrollTo({ top: container.scrollHeight, behavior: "smooth" })
    }
  }, [messages, pendingFiles])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    if (files.length === 0) return

    const existingImages = pendingFiles.filter((f) => f.type.startsWith("image/")).length
    const existingOther = pendingFiles.length - existingImages

    const accepted: File[] = []
    let imageCount = existingImages
    let otherCount = existingOther
    let rejectedForSize = false
    let rejectedForCount = false

    for (const file of files) {
      const isImage = file.type.startsWith("image/")
      if (isImage) {
        if (file.size > MAX_IMAGE_SIZE) {
          rejectedForSize = true
          continue
        }
        if (imageCount >= MAX_IMAGES_PER_SEND) {
          rejectedForCount = true
          continue
        }
        imageCount++
      } else {
        if (file.size > MAX_FILE_SIZE) {
          rejectedForSize = true
          continue
        }
        if (otherCount >= MAX_FILES_PER_SEND) {
          rejectedForCount = true
          continue
        }
        otherCount++
      }
      accepted.push(file)
    }

    if (rejectedForSize) {
      toast({
        title: "Some files were too large",
        description: `Photos are capped at 1MB each, other files at 4MB each.`,
        variant: "destructive",
      })
    }
    if (rejectedForCount) {
      toast({
        title: "Attachment limit reached",
        description: `You can send up to ${MAX_IMAGES_PER_SEND} photos or ${MAX_FILES_PER_SEND} other files per message.`,
        variant: "destructive",
      })
    }

    if (accepted.length === 0) return

    setPendingFiles((prev) => [...prev, ...accepted])

    accepted.forEach((file) => {
      if (file.type.startsWith("image/")) {
        const reader = new FileReader()
        reader.onloadend = () => {
          setPendingPreviews((prev) => ({ ...prev, [file.name + file.size]: reader.result as string }))
        }
        reader.readAsDataURL(file)
      }
    })
  }

  const removePendingFile = (file: File) => {
    setPendingFiles((prev) => prev.filter((f) => f !== file))
    setPendingPreviews((prev) => {
      const next = { ...prev }
      delete next[file.name + file.size]
      return next
    })
  }

  const clearPendingFiles = () => {
    setPendingFiles([])
    setPendingPreviews({})
    if (fileInputRef.current) fileInputRef.current.value = ""
    if (photoInputRef.current) photoInputRef.current.value = ""
  }

  const handleSend = useCallback(async () => {
    if (!user || !conversation) return
    if (isBlockedByMe) return
    if (!draft.trim() && pendingFiles.length === 0 && !pendingProduct) return
    if (draft.length > MAX_MESSAGE_LENGTH) return

    setIsSending(true)
    try {
      if (pendingProduct) {
        const { error } = await sendMessage({
          conversationId: conversation.id,
          senderId: user.id,
          body: draft.trim() || undefined,
          attachmentType: "product",
          attachmentProductId: pendingProduct.id,
          replyToMessageId: replyTo?.id,
        })
        if (error) throw new Error(error.message)
      } else if (pendingFiles.length === 0) {
        const { error } = await sendMessage({
          conversationId: conversation.id,
          senderId: user.id,
          body: draft.trim(),
          replyToMessageId: replyTo?.id,
        })
        if (error) throw new Error(error.message)
      } else {
        const failed: File[] = []
        let firstBodyUsed = false
        for (const file of pendingFiles) {
          let attempt = 0
          let lastErr: Error | null = null
          let sent = false
          while (attempt < 2 && !sent) {
            attempt++
            try {
              const attachment = await uploadChatAttachment(file, conversation.id, user.id)
              const { error } = await sendMessage({
                conversationId: conversation.id,
                senderId: user.id,
                body: !firstBodyUsed ? draft.trim() || undefined : undefined,
                attachmentUrl: attachment.url,
                attachmentType: attachment.type,
                attachmentName: attachment.name,
                attachmentSize: attachment.size,
                attachmentWidth: attachment.width,
                attachmentHeight: attachment.height,
                replyToMessageId: !firstBodyUsed ? replyTo?.id : undefined,
              })
              if (error) throw new Error(error.message)
              firstBodyUsed = true
              sent = true
            } catch (err) {
              lastErr = err instanceof Error ? err : new Error("Upload failed")
            }
          }
          if (!sent) {
            failed.push(file)
            if (lastErr) console.error(`Failed to send ${file.name}:`, lastErr)
          }
        }
        if (failed.length > 0) {
          setPendingFiles(failed)
          toast({
            title: `${failed.length} of ${pendingFiles.length} file(s) didn't send`,
            description: failed.map((f) => f.name).join(", "),
            variant: "destructive",
          })
          return
        }
      }

      setDraft("")
      clearPendingFiles()
      setPendingProduct(null)
      setReplyTo(null)
    } catch (err) {
      toast({
        title: "Couldn't send message",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSending(false)
    }
  }, [user, conversation, draft, pendingFiles, pendingProduct, replyTo, isBlockedByMe])

  const handleToggleBlock = async () => {
    if (!user || !conversation) return
    const otherId = conversation.buyer_id === user.id ? conversation.seller_id : conversation.buyer_id

    setIsUnblocking(true)
    if (isBlockedByMe) {
      const { error } = await unblockUser(user.id, otherId)
      if (!error) setIsBlockedByMe(false)
    } else {
      const { error } = await blockUser(user.id, otherId)
      if (!error) setIsBlockedByMe(true)
    }
    setIsUnblocking(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const isEnter = e.key === "Enter" || e.keyCode === 13
    if (isEnter && (e.shiftKey || e.ctrlKey) && !e.nativeEvent.isComposing) {
      e.preventDefault()
      handleSend()
    }
  }

  if (loading || !user || isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (notFoundOrDenied || !conversation) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center px-6">
        <p className="text-lg font-medium">Conversation not found</p>
        <p className="text-sm text-muted-foreground">It may have been deleted, or you don't have access to it.</p>
        <Button asChild variant="outline" className="mt-2">
          <Link href="/chats">Back to Chats</Link>
        </Button>
      </div>
    )
  }

  const isBuyer = conversation.buyer_id === user.id
  const other = isBuyer ? conversation.seller : conversation.buyer
  const isOtherOnline = !!other && onlineUsers.has(other.id)
  const displayName = conversation.is_support ? "MSU Joint Support" : other?.name || "User"

  return (
    <div
      className="fixed inset-x-0 top-0 flex flex-col overflow-hidden bg-background h-[100dvh]"
      style={vvHeight && typeof window !== "undefined" && window.innerWidth < 768 ? { height: vvHeight } : undefined}
    >
      <div className="flex items-center gap-3 border-b px-4 py-3 shrink-0">
        <Button variant="ghost" size="icon" onClick={() => router.push("/chats")} aria-label="Back">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="relative">
          <Avatar className="h-9 w-9">
            <AvatarImage src={other?.avatar_url} alt={displayName} />
            <AvatarFallback>{conversation.is_support ? "MJ" : getInitials(other?.name || "")}</AvatarFallback>
          </Avatar>
          {isOtherOnline && (
            <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-green-500 ring-2 ring-background" />
          )}
        </div>
        <div className="min-w-0">
          <p className="font-medium truncate">{displayName}</p>
          <p className="text-xs text-muted-foreground truncate">
            {conversation.is_support ? (
              "Our team typically replies within a day"
            ) : isOtherOnline ? (
              <span className="text-green-600 dark:text-green-400">Online</span>
            ) : (
              formatLastSeen(other?.last_seen_at) || " "
            )}
          </p>
        </div>
      </div>

      <div className="relative flex-1 overflow-hidden">
        <div ref={scrollRef} className="chat-scroll h-full overflow-y-auto px-4 py-4 space-y-3">
          {messages.length === 0 && (
            <p className="text-center text-sm text-muted-foreground py-10">
              Say hello and ask about {conversation.product?.title || "the item"}
            </p>
          )}

          {groupMessagesByDay(messages).map((group) => (
            <div key={`day-${group.items[0].id}`} className="space-y-3">
              <div className="sticky top-0 z-10 flex items-center justify-center py-2">
                <span className="text-xs text-muted-foreground bg-muted rounded-full px-3 py-1">{group.label}</span>
              </div>
              {group.items.map((message) => {
                const isMine = message.sender_id === user.id
                const resolvedAttachmentUrl = resolveUrl(message.attachment_url)
                const repliedMessage = message.reply_to_message_id
                  ? messages.find((m) => m.id === message.reply_to_message_id)
                  : null

                return (
                <div
                key={message.id}
                id={`message-${message.id}`}
                className={`rounded-lg transition-colors duration-500 ${
                  highlightedMessageId === message.id ? "bg-primary/10" : ""
                }`}
              >
                <SwipeableMessage
                  isMine={isMine}
                  onReply={() => {
                    setReplyTo(message)
                    textareaRef.current?.focus()
                  }}
                >
                  <div
                    className={`max-w-[75vw] sm:max-w-[75%] rounded-2xl px-3 py-2 ${
                      isMine ? "bg-primary/15 text-foreground" : "bg-muted/60 text-foreground"
                    }`}
                  >
                    {repliedMessage && (
                      <button
                        type="button"
                        onClick={() => scrollToMessage(repliedMessage.id)}
                        className="flex items-center gap-2 w-full mb-1.5 rounded-lg border-l-2 border-primary/50 bg-background/40 px-2 py-1 text-left hover:bg-background/60 transition-colors"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-muted-foreground">
                            {repliedMessage.sender_id === user.id ? "You" : other?.name || "Them"}
                          </p>
                          <p className="text-xs text-muted-foreground truncate flex items-center gap-1">
                            {!repliedMessage.body && repliedMessage.attachment_type === "image" && (
                              <ImageIcon className="h-3 w-3 shrink-0" />
                            )}
                            {!repliedMessage.body && repliedMessage.attachment_type === "video" && (
                              <PlayCircle className="h-3 w-3 shrink-0" />
                            )}
                            {!repliedMessage.body && repliedMessage.attachment_type === "file" && (
                              <FileType2 className="h-3 w-3 shrink-0" />
                            )}
                            {!repliedMessage.body && repliedMessage.attachment_type === "product" && (
                              <Paperclip className="h-3 w-3 shrink-0" />
                            )}
                            <span className="truncate">
                              {repliedMessage.body ||
                                (repliedMessage.attachment_type === "image"
                                  ? "Photo"
                                  : repliedMessage.attachment_type === "video"
                                    ? "Video"
                                    : repliedMessage.attachment_type === "product"
                                      ? "Product"
                                      : repliedMessage.attachment_name || "File")}
                            </span>
                          </p>
                        </div>
                        {repliedMessage.attachment_type === "image" && resolveUrl(repliedMessage.attachment_url) && (
                          <Image
                            src={resolveUrl(repliedMessage.attachment_url)!}
                            alt=""
                            width={32}
                            height={32}
                            className="h-8 w-8 rounded object-cover shrink-0"
                          />
                        )}
                        {repliedMessage.attachment_type === "video" && resolveUrl(repliedMessage.attachment_url) && (
                          <div className="relative h-8 w-8 rounded overflow-hidden shrink-0 bg-black/40">
                            <video src={resolveUrl(repliedMessage.attachment_url)!} className="h-8 w-8 object-cover" preload="metadata" />
                          </div>
                        )}
                      </button>
                    )}
                    {message.attachment_url && message.attachment_type === "image" && (
                      <button
                        type="button"
                        onClick={(e) => {
                          if (!resolvedAttachmentUrl) return
                          const r = e.currentTarget.getBoundingClientRect()
                          setLightboxItem({
                            type: "image",
                            url: resolvedAttachmentUrl,
                            name: message.attachment_name,
                            originX: r.left + r.width / 2,
                            originY: r.top + r.height / 2,
                          })
                        }}
                        className="block mb-1 overflow-hidden rounded-xl bg-muted/50"
                        style={getMediaBoxSize(message.attachment_width, message.attachment_height)}
                      >
                        {!resolvedAttachmentUrl ? (
                          <LargeMediaPlaceholder type="image" size={message.attachment_size} />
                        ) : isLargeAttachment(message.attachment_size) ? (
                          <LargeMediaPlaceholder type="image" size={message.attachment_size} />
                        ) : (
                          <Image
                            src={resolvedAttachmentUrl}
                            alt={message.attachment_name || "Image"}
                            {...getMediaBoxSize(message.attachment_width, message.attachment_height)}
                            className="h-full w-full object-cover rounded-xl transition-[opacity,transform] duration-300 opacity-0 hover:scale-[1.02]"
                            onLoad={(e) => {
                              e.currentTarget.style.opacity = "1"
                            }}
                          />
                        )}
                      </button>
                    )}
                    {message.attachment_url && message.attachment_type === "video" && (
                      <button
                        type="button"
                        onClick={(e) => {
                          if (!resolvedAttachmentUrl) return
                          const r = e.currentTarget.getBoundingClientRect()
                          setLightboxItem({
                            type: "video",
                            url: resolvedAttachmentUrl,
                            name: message.attachment_name,
                            originX: r.left + r.width / 2,
                            originY: r.top + r.height / 2,
                          })
                        }}
                        className="relative block mb-1 overflow-hidden rounded-xl group bg-muted/50"
                        style={getMediaBoxSize(message.attachment_width, message.attachment_height)}
                      >
                        {!resolvedAttachmentUrl ? (
                          <LargeMediaPlaceholder type="video" size={message.attachment_size} />
                        ) : isLargeAttachment(message.attachment_size) ? (
                          <LargeMediaPlaceholder type="video" size={message.attachment_size} />
                        ) : (
                          <>
                            <video
                              src={resolvedAttachmentUrl}
                              className="h-full w-full object-cover rounded-xl transition-opacity duration-300 opacity-0"
                              muted
                              preload="metadata"
                              onLoadedData={(e) => {
                                e.currentTarget.style.opacity = "1"
                              }}
                            />
                            <span className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/30 transition-colors">
                              <span className="flex items-center justify-center h-12 w-12 rounded-full bg-white/90 text-black">
                                <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5 ml-0.5">
                                  <path d="M8 5v14l11-7z" />
                                </svg>
                              </span>
                            </span>
                          </>
                        )}
                      </button>
                    )}
                    {message.attachment_url && message.attachment_type === "file" && (
                      <button
                        type="button"
                        disabled={!resolvedAttachmentUrl}
                        onClick={(e) => {
                          if (!resolvedAttachmentUrl) return
                          const r = e.currentTarget.getBoundingClientRect()
                          setLightboxItem({
                            type: isPdf(message.attachment_name, resolvedAttachmentUrl) ? "pdf" : "unsupported",
                            url: resolvedAttachmentUrl,
                            name: message.attachment_name,
                            originX: r.left + r.width / 2,
                            originY: r.top + r.height / 2,
                          })
                        }}
                        className="flex w-full items-center gap-3 rounded-xl p-2.5 mb-1 bg-background/70 border border-border/50 hover:bg-background transition-colors text-left disabled:opacity-60"
                      >
                        <span className="flex items-center justify-center h-9 w-9 rounded-lg bg-primary/10 text-primary shrink-0">
                          {resolvedAttachmentUrl ? (
                            <FileType2 className="h-4 w-4" />
                          ) : (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          )}
                        </span>
                        <span className="text-sm truncate flex-1">{message.attachment_name || "File"}</span>
                        <Download className="h-4 w-4 text-muted-foreground shrink-0" />
                      </button>
                    )}
                    {message.attachment_type === "product" && message.attachment_product && (
                      <Link
                        href={`/products/${message.attachment_product.id}`}
                        className="block w-full rounded-xl border border-primary/30 bg-primary/5 p-2.5 mb-1 hover:bg-primary/10 transition-colors"
                      >
                        <span className="flex items-center gap-3">
                          {message.attachment_product.image_url && (
                            <Image
                              src={message.attachment_product.image_url}
                              alt={message.attachment_product.title}
                              width={40}
                              height={40}
                              className="h-10 w-10 rounded-lg object-cover shrink-0"
                            />
                          )}
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-medium truncate">{message.attachment_product.title}</span>
                            <span className="block text-xs text-muted-foreground">{message.attachment_product.price_label}</span>
                          </span>
                        </span>
                      </Link>
                    )}
                    {message.body && (
                      <MessageBody
                        text={message.body}
                        onPhoneTap={(value) => setActionSheet({ type: "phone", value })}
                        onLinkTap={(value) => setActionSheet({ type: "link", value })}
                      />
                    )}
                    <div
                      className={`flex items-center gap-1 mt-1 text-[11px] text-muted-foreground ${
                        isMine ? "justify-end" : ""
                      }`}
                    >
                      <span>{formatTime(message.created_at)}</span>
                      {isMine &&
                        (message.read_at ? (
                          <CheckCheck className="h-[13.56px] w-[13.56px] text-primary" />
                        ) : isOtherOnline ? (
                          <CheckCheck className="h-[13.56px] w-[13.56px]" />
                        ) : (
                          <Check className="h-[13.56px] w-[13.56px]" />
                        ))}
                    </div>
                  </div>
                </SwipeableMessage>
              </div>
                )
              })}
            </div>
          ))}
        </div>

        {showScrollToBottom && (
          <Button
            size="icon"
            variant="secondary"
            onClick={scrollToBottomSmooth}
            className="absolute bottom-4 right-4 h-9 w-9 shadow-md border"
            style={{ borderRadius: "9999px" }}
            aria-label="Scroll to latest messages"
          >
            <ChevronDown className="h-4 w-4" />
          </Button>
        )}
      </div>

      {isBlockedByMe ? (
        <div className="p-3 shrink-0">
          <button
            type="button"
            onClick={handleToggleBlock}
            disabled={isUnblocking}
            className="flex w-full items-center justify-center gap-2 rounded-3xl border bg-muted/40 px-3 py-3 max-w-2xl mx-auto text-sm text-muted-foreground hover:bg-muted/60 transition-colors disabled:opacity-60"
          >
            <Ban className="h-4 w-4" />
            {isUnblocking ? "Unblocking..." : "Blocked · Tap to unblock"}
          </button>
        </div>
      ) : (
      <div className="p-3 shrink-0">
        {replyTo && (
          <div className="flex items-center gap-2 mb-2 rounded-lg border-l-2 border-primary bg-muted/40 px-3 py-2 max-w-2xl mx-auto">
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-primary">
                Replying to {replyTo.sender_id === user.id ? "yourself" : other?.name || "them"}
              </p>
              <p className="text-xs text-muted-foreground truncate flex items-center gap-1">
                {!replyTo.body && replyTo.attachment_type === "image" && <ImageIcon className="h-3 w-3 shrink-0" />}
                {!replyTo.body && replyTo.attachment_type === "video" && <PlayCircle className="h-3 w-3 shrink-0" />}
                {!replyTo.body && replyTo.attachment_type === "file" && <FileType2 className="h-3 w-3 shrink-0" />}
                {!replyTo.body && replyTo.attachment_type === "product" && <Paperclip className="h-3 w-3 shrink-0" />}
                <span className="truncate">
                  {replyTo.body ||
                    (replyTo.attachment_type === "image"
                      ? "Photo"
                      : replyTo.attachment_type === "video"
                        ? "Video"
                        : replyTo.attachment_type === "product"
                          ? "Product"
                          : replyTo.attachment_name || "File")}
                </span>
              </p>
            </div>
            {replyTo.attachment_type === "image" && resolveUrl(replyTo.attachment_url) && (
              <Image
                src={resolveUrl(replyTo.attachment_url)!}
                alt=""
                width={32}
                height={32}
                className="h-8 w-8 rounded object-cover shrink-0"
              />
            )}
            {replyTo.attachment_type === "video" && resolveUrl(replyTo.attachment_url) && (
              <video
                src={resolveUrl(replyTo.attachment_url)!}
                className="h-8 w-8 rounded object-cover shrink-0 bg-black/40"
                preload="metadata"
              />
            )}
            <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={() => setReplyTo(null)}>
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}

        {pendingProduct && (
          <div className="flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 p-2 mb-2 max-w-2xl mx-auto">
            {pendingProduct.image_url && (
              <Image
                src={pendingProduct.image_url}
                alt={pendingProduct.title}
                width={32}
                height={32}
                className="h-8 w-8 rounded object-cover shrink-0"
              />
            )}
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium truncate">{pendingProduct.title}</span>
              <span className="block text-xs text-muted-foreground">{pendingProduct.price_label}</span>
            </span>
            <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={() => setPendingProduct(null)}>
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}

        {pendingFiles.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-2 max-w-2xl mx-auto">
            {pendingFiles.map((file) => {
              const preview = pendingPreviews[file.name + file.size]
              return (
                <div
                  key={file.name + file.size}
                  className="flex items-center gap-2 rounded-lg border bg-muted/50 p-2 max-w-[200px]"
                >
                  {preview ? (
                    <Image src={preview} alt="Preview" width={32} height={32} className="rounded object-cover h-8 w-8 shrink-0" />
                  ) : (
                    <FileText className="h-5 w-5 text-muted-foreground shrink-0" />
                  )}
                  <span className="text-sm truncate flex-1">{file.name}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 shrink-0"
                    onClick={() => removePendingFile(file)}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )
            })}
          </div>
        )}

        <div className="flex items-center gap-2 max-w-2xl mx-auto rounded-3xl border bg-muted/40 pl-4 pr-1.5 py-1.5 focus-within:border-ring transition-colors">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*,.pdf,.doc,.docx"
            multiple
            className="hidden"
            onChange={handleFileSelect}
          />
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handleFileSelect}
          />

          <Textarea
            ref={textareaRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value.slice(0, MAX_MESSAGE_LENGTH))}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            rows={1}
            maxLength={MAX_MESSAGE_LENGTH}
            className="flex-1 resize-none overflow-y-auto bg-transparent px-1 py-0 leading-[1.3] focus-visible:ring-0 focus-visible:ring-offset-0"
            style={{
              border: "none",
              outline: "none",
              boxShadow: "none",
              minHeight: "24px",
              maxHeight: "128px",
              fontSize: "1.132rem",
            }}
          />

          <Popover open={attachMenuOpen} onOpenChange={setAttachMenuOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0 h-9 w-9 rounded-full"
                aria-label="Add attachment"
              >
                <Paperclip className="h-5 w-5" />
              </Button>
            </PopoverTrigger>
            <PopoverContent side="top" align="end" className="w-48 p-1">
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
            className="shrink-0 h-11 w-11"
            style={{ borderRadius: "9999px" }}
            onClick={handleSend}
            disabled={isSending || (!draft.trim() && pendingFiles.length === 0 && !pendingProduct)}
            aria-label="Send message"
          >
            {isSending ? <Loader2 className="h-5 w-5 animate-spin" /> : <ArrowUp className="h-5 w-5" />}
          </Button>
        </div>
        {draft.length > MAX_MESSAGE_LENGTH - 200 && (
          <p className="px-1 pt-1 max-w-2xl mx-auto text-xs text-muted-foreground text-right">
            {draft.length}/{MAX_MESSAGE_LENGTH}
          </p>
        )}
      </div>
      )}

      <MediaLightbox item={lightboxItem} onClose={() => setLightboxItem(null)} />
      <ActionSheet state={actionSheet} onClose={() => setActionSheet(null)} />
    </div>
  )
}
