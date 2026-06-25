import { formatRelativeTime } from "@/utils/date-utils"
import type { ProductRow, CategoryRow } from "@/lib/db/types"

export interface ViewProduct {
  id: string
  title: string
  price: string
  description?: string
  image: string
  images: string[]
  seller: { id: string; name: string; phone?: string; whatsapp?: string; avatar_url?: string; joinedAt?: Date; bio?: string }
  category: string // slug
  categoryName: string
  condition?: string
  location: string
  date: string
  postedAt: Date
  views: number
}

export function toViewProduct(row: ProductRow, categories: CategoryRow[] = []): ViewProduct {
  const categoryName = categories.find((c) => c.slug === row.category)?.name ?? row.category
  return {
    id: row.id,
    title: row.title,
    price: row.price_label,
    description: row.description,
    image: row.image_url || "/placeholder.svg?height=300&width=400",
    images: row.images && row.images.length > 0 ? row.images : [row.image_url || "/placeholder.svg?height=600&width=800"],
    seller: {
      id: row.seller?.id ?? row.seller_id,
      name: row.seller?.name ?? "Seller",
      phone: row.seller?.phone || row.phone,
      whatsapp: row.seller?.whatsapp || row.whatsapp,
      avatar_url: row.seller?.avatar_url,
      joinedAt: row.seller?.created_at ? new Date(row.seller.created_at) : undefined,
      bio: row.seller?.bio,
    },
    category: row.category,
    categoryName,
    condition: row.condition,
    location: row.location ?? "",
    date: formatRelativeTime(new Date(row.created_at)),
    postedAt: new Date(row.created_at),
    views: row.views,
  }
}
