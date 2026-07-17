export interface ChatParticipant {
  id: string
  name: string
  avatar_url?: string
  last_seen_at?: string | null
}

export interface ConversationRow {
  id: string
  product_id: string | null
  buyer_id: string
  seller_id: string
  last_message_at: string
  buyer_deleted_at: string | null
  seller_deleted_at: string | null
  created_at: string
  is_support?: boolean
  buyer?: ChatParticipant
  seller?: ChatParticipant
  product?: { id: string; title: string; image_url?: string } | null
}

export interface MessageRow {
  id: string
  conversation_id: string
  sender_id: string
  body: string | null
  attachment_url: string | null
  attachment_type: "image" | "video" | "file" | "product" | null
  attachment_name: string | null
  attachment_size: number | null
  attachment_width: number | null
  attachment_height: number | null
  attachment_product_id: string | null
  read_at: string | null
  created_at: string
  reply_to_message_id: string | null
  attachment_product?: { id: string; title: string; price_label: string; image_url?: string } | null
}

export interface ReplyPreview {
  id: string
  sender_id: string
  body: string | null
  attachment_type: "image" | "video" | "file" | "product" | null
}

export interface ConversationListItem {
  id: string
  otherParticipant: ChatParticipant
  product: { id: string; title: string; image_url?: string } | null
  lastMessageAt: string
  lastMessagePreview: string
  lastMessageSenderId: string | null
  lastMessageReadAt: string | null
  unreadCount: number
  isBuyer: boolean
}
