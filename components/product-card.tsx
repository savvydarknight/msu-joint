import Link from "next/link"
import Image from "next/image"
import { Card, CardContent } from "@/components/ui/card"
import type { ViewProduct } from "@/lib/view-model"

export function ProductCard({ product }: { product: ViewProduct }) {
  return (
    <Link href={`/products/${product.id}`}>
      <Card className="h-full overflow-hidden product-card">
        <div className="aspect-square relative overflow-hidden">
          <Image src={product.image} alt={product.title} fill className="object-cover product-image" />
        </div>
        <CardContent className="p-4">
          <div className="flex flex-col gap-2">
            <div>
              <h3 className="font-semibold line-clamp-1">{product.title}</h3>
              <p className="text-lg font-bold text-primary">{product.price}</p>
            </div>
            <div className="flex flex-col gap-1 text-sm text-muted-foreground">
              <p>Seller: {product.seller.name}</p>
              <p>Location: {product.location}</p>
              <p>Posted: {product.date}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
