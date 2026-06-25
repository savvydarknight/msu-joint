// All real product/category/location/seller data now comes from Supabase via
// app/api/* routes and lib/supabase. This file only keeps the legacy `Product`
// shape so older presentational components (product-carousel, product-slider)
// still type-check. See lib/view-model.ts (ViewProduct) for the live shape.

export interface Product {
  id: string | number
  title: string
  price: string
  description?: string
  image: string
  images?: string[]
  seller: string | { name: string; phone?: string; whatsapp?: string; joinedAt?: Date } | { sellerId: string }
  category: string
  condition?: string
  location: string
  date: string
  postedAt: Date
  views?: number
}
