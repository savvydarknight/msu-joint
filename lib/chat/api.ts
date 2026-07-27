import { createClient } from "@/lib/supabase/client"
import type { ConversationRow, MessageRow, ConversationListItem } from "@/lib/chat/types"

const CONVERSATION_SELECT = `
  id, product_id, buyer_id, seller_id, last_message_at, buyer_deleted_at, seller_deleted_at, created_at, is_support,
  buyer:buyer_id(id, name, avatar_url, last_seen_at),
  seller:seller_id(id, name, avatar_url, last_seen_at),
  product:product_id(id, title, image_url)
`

const MESSAGE_SELECT = `
  *,
  attachment_product:attachment_product_id(id, title, price_label, image_url)
`

export async function getOrCreateConversation(productId: string, buyerId: string, sellerId: string) {
  const supabase = createClient()

  const { data: existingRows, error: lookupError } = await supabase
    .from("conversations")
    .select(CONVERSATION_SELECT)
    .eq("buyer_id", buyerId)
    .eq("seller_id", sellerId)
    .order("created_at", { ascending: true })
    .limit(1)

  if (lookupError) return { data: null, error: lookupError }
  if (existingRows && existingRows.length > 0) {
    return { data: existingRows[0] as unknown as ConversationRow, error: null }
  }

  const { data: created, error } = await supabase
    .from("conversations")
    .insert({ product_id: productId, buyer_id: buyerId, seller_id: sellerId })
    .select(CONVERSATION_SELECT)
    .single()

  return { data: created as unknown as ConversationRow | null, error }
}

export async function listConversations(userId: string): Promise<ConversationListItem[]> {
  const supabase = createClient()

  const { data, error } = await supabase
    .from("conversations")
    .select(`${CONVERSATION_SELECT}, messages(id, body, attachment_type, created_at, sender_id, read_at)`)
    .or(`buyer_id.eq.${userId},seller_id.eq.${userId}`)
    .order("last_message_at", { ascending: false })

  if (error || !data) return []

  return (data as any[])
    .filter((c) => {
      const isBuyer = c.buyer_id === userId
      if (!(isBuyer ? !c.buyer_deleted_at : !c.seller_deleted_at)) return false
      if (c.is_support) {
        const messages = (c.messages ?? []) as any[]
        return messages.some((m) => m.sender_id !== userId)
      }
      return true
    })
    .map((c) => {
      const isBuyer = c.buyer_id === userId
      const other = c.is_support
        ? { id: "support", name: "MSU Joint Support", avatar_url: null, last_seen_at: null }
        : isBuyer
          ? c.seller
          : c.buyer
      const messages = (c.messages ?? []) as any[]
      const sorted = [...messages].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )
      const last = sorted[0]
      const unreadCount = messages.filter((m) => m.sender_id !== userId && !m.read_at).length

      return {
        id: c.id,
        otherParticipant: other,
        product: c.product,
        lastMessageAt: c.last_message_at,
        lastMessagePreview: last
          ? last.body ||
            (last.attachment_type === "image"
              ? "Sent a photo"
              : last.attachment_type === "video"
                ? "Sent a video"
                : last.attachment_type === "product"
                  ? "Shared a product"
                  : "Sent a file")
          : "Start the conversation",
        lastMessageSenderId: last?.sender_id ?? null,
        lastMessageReadAt: last?.read_at ?? null,
        unreadCount,
        isBuyer,
      } satisfies ConversationListItem
    })
}

export async function getConversation(conversationId: string) {
  const supabase = createClient()
  const { data, error } = await supabase
    .from("conversations")
    .select(CONVERSATION_SELECT)
    .eq("id", conversationId)
    .single()

  return { data: data as unknown as ConversationRow | null, error }
}

export async function getMessages(conversationId: string) {
  const supabase = createClient()
  const { data, error } = await supabase
    .from("messages")
    .select(MESSAGE_SELECT)
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true })

  return { data: (data ?? []) as unknown as MessageRow[], error }
}

export async function sendMessage(params: {
  conversationId: string
  senderId: string
  body?: string
  attachmentUrl?: string
  attachmentType?: "image" | "video" | "file" | "product"
  attachmentName?: string
  attachmentSize?: number
  attachmentWidth?: number
  attachmentHeight?: number
  attachmentProductId?: string
  replyToMessageId?: string
}) {
  const supabase = createClient()
  const basePayload = {
    conversation_id: params.conversationId,
    sender_id: params.senderId,
    body: params.body || null,
    attachment_url: params.attachmentUrl || null,
    attachment_type: params.attachmentType || null,
    attachment_name: params.attachmentName || null,
    attachment_size: params.attachmentSize || null,
    attachment_product_id: params.attachmentProductId || null,
    reply_to_message_id: params.replyToMessageId || null,
  }
  const withDimensions = {
    ...basePayload,
    ...(params.attachmentWidth ? { attachment_width: params.attachmentWidth } : {}),
    ...(params.attachmentHeight ? { attachment_height: params.attachmentHeight } : {}),
  }

  let { data, error } = await supabase.from("messages").insert(withDimensions).select(MESSAGE_SELECT).single()

  // attachment_width/height may not exist yet if that migration hasn't run.
  // Don't let that block sending — retry without them.
  if (error && /attachment_(width|height)/.test(error.message || "")) {
    ;({ data, error } = await supabase.from("messages").insert(basePayload).select(MESSAGE_SELECT).single())
  }

  return { data: data as unknown as MessageRow | null, error }
}

export async function markMessagesRead(conversationId: string, readerId: string) {
  const supabase = createClient()
  await supabase
    .from("messages")
    .update({ read_at: new Date().toISOString() })
    .eq("conversation_id", conversationId)
    .neq("sender_id", readerId)
    .is("read_at", null)
}

export async function deleteConversationForUser(conversationId: string, userId: string, isBuyer: boolean) {
  const supabase = createClient()
  const column = isBuyer ? "buyer_deleted_at" : "seller_deleted_at"
  const otherColumn = isBuyer ? "seller_deleted_at" : "buyer_deleted_at"

  const { data: updated, error } = await supabase
    .from("conversations")
    .update({ [column]: new Date().toISOString() })
    .eq("id", conversationId)
    .select(otherColumn)
    .single()

  if (error) return { error }

  const otherAlreadyDeleted = Boolean((updated as Record<string, string | null>)[otherColumn])
  if (otherAlreadyDeleted) {
    try {
      await fetch("/api/chat/archive-conversation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId }),
      })
    } catch {
    }
  }

  return { error: null }
}

export async function reportConversation(conversationId: string, reporterId: string, reason?: string) {
  const supabase = createClient()
  const { error } = await supabase
    .from("conversation_reports")
    .insert({ conversation_id: conversationId, reporter_id: reporterId, reason: reason || null })

  return { error }
}

export async function blockUser(blockerId: string, blockedId: string) {
  const supabase = createClient()
  const { error } = await supabase
    .from("blocked_users")
    .insert({ blocker_id: blockerId, blocked_id: blockedId })

  return { error }
}

export async function unblockUser(blockerId: string, blockedId: string) {
  const supabase = createClient()
  const { error } = await supabase
    .from("blocked_users")
    .delete()
    .eq("blocker_id", blockerId)
    .eq("blocked_id", blockedId)

  return { error }
}

export async function getBlockedUserIds(blockerId: string): Promise<Set<string>> {
  const supabase = createClient()
  const { data } = await supabase.from("blocked_users").select("blocked_id").eq("blocker_id", blockerId)

  return new Set((data ?? []).map((row) => row.blocked_id as string))
}

export async function listBlockedUsers(blockerId: string) {
  const supabase = createClient()
  const { data, error } = await supabase
    .from("blocked_users")
    .select("blocked_id, created_at, profile:blocked_id(id, name, avatar_url)")
    .eq("blocker_id", blockerId)
    .order("created_at", { ascending: false })

  if (error || !data) return []

  return (data as any[]).map((row) => ({
    id: row.blocked_id as string,
    blockedAt: row.created_at as string,
    name: row.profile?.name as string | undefined,
    avatarUrl: row.profile?.avatar_url as string | undefined,
  }))
}

export function subscribeToConversationMessages(
  conversationId: string,
  onInsert: (message: MessageRow) => void,
  onUpdate?: (message: MessageRow) => void
) {
  const supabase = createClient()
  const channel = supabase
    .channel(`messages:${conversationId}`)
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` },
      (payload) => onInsert(payload.new as MessageRow)
    )
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` },
      (payload) => onUpdate?.(payload.new as MessageRow)
    )
    .subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}

export function subscribeToUserConversations(userId: string, onChange: () => void) {
  const supabase = createClient()
  const channel = supabase
    .channel(`conversations:${userId}`)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "conversations", filter: `buyer_id=eq.${userId}` },
      () => onChange()
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "conversations", filter: `seller_id=eq.${userId}` },
      () => onChange()
    )
    .subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}
