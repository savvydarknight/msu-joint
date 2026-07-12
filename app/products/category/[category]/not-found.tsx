import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function NotFound() {
  return (
    <div className="container flex flex-col items-center justify-center py-20 text-center">
      <h2 className="text-2xl font-bold mb-4">Category Not Found</h2>
      <p className="text-muted-foreground mb-8">The category you're looking for doesn't exist or has been removed.</p>
      <Link href="/products">
        <Button>Browse All Products</Button>
      </Link>
    </div>
  )
}

