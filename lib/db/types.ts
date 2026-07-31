export interface BuyerProfile {
  id: string
  email?: string
  email_verified: boolean
  name: string
  username?: string
  phone?: string
  whatsapp?: string
  location?: string
  bio?: string
  avatar_url?: string
  role: "buyer" | "seller" | "admin"
  created_at?: string
  updated_at?: string
}

export interface SellerInfo {
  id: string
  name: string
  username?: string
  phone?: string
  whatsapp?: string
  avatar_url?: string
  bio?: string
  created_at?: string
}

export interface ProductRow {
  id: string
  seller_id: string
  title: string
  description?: string
  price_amount: number
  price_label: string
  category: string
  subcategory?: string
  condition?: string
  location?: string
  status: "active" | "sold" | "inactive"
  image_url?: string
  images?: string[]
  views: number
  whatsapp?: string
  phone?: string
  category_fields?: Record<string, string>
  created_at: string
  updated_at: string
  is_featured?: boolean
  featured_order?: number | null
  hidden?: boolean
  seller?: SellerInfo
}

export interface CategoryRow {
  id: number
  name: string
  slug: string
  icon?: string
  hidden?: boolean
}

export interface SubcategoryRow {
  id: string
  category_slug: string
  name: string
  slug: string
  sort_order?: number
}

export interface LocationRow {
  id: number
  label: string
  value: string
}
