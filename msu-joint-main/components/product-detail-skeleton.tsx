import { Skeleton } from "@/components/ui/skeleton"
import { Card } from "@/components/ui/card"

export function ProductDetailSkeleton() {
  return (
    <div className="container py-8 md:py-12">
      <div className="grid gap-8 md:grid-cols-2 lg:gap-12">
        {/* Product Images Skeleton */}
        <div className="flex flex-col gap-4">
          <div className="aspect-square relative rounded-lg overflow-hidden border">
            <Skeleton className="absolute inset-0" />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {Array(4)
              .fill(0)
              .map((_, i) => (
                <div key={i} className="relative shrink-0 w-[54px] h-[54px] rounded-lg overflow-hidden border">
                  <Skeleton className="absolute inset-0" />
                </div>
              ))}
          </div>
        </div>

        {/* Product Details Skeleton */}
        <div className="flex flex-col gap-4">
          <div className="flex justify-between items-center">
            <Skeleton className="h-6 w-24 rounded-full" />
            <div className="flex gap-2">
              <Skeleton className="h-8 w-8 rounded-full" />
              <Skeleton className="h-8 w-8 rounded-full" />
            </div>
          </div>

          <div>
            <Skeleton className="h-8 w-3/4 mb-2" />
            <Skeleton className="h-10 w-1/3" />
          </div>

          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-5 w-40" />
          </div>

          <Skeleton className="h-6 w-20" />

          <div className="h-px bg-border my-2" />

          <div className="flex flex-col gap-2">
            <Skeleton className="h-6 w-24" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>

          <div className="h-px bg-border my-2" />

          <div className="flex flex-col gap-4">
            <Skeleton className="h-6 w-40" />
            <div className="flex items-center gap-3">
              <Skeleton className="h-12 w-12 rounded-full" />
              <div>
                <Skeleton className="h-5 w-32 mb-1" />
                <Skeleton className="h-4 w-40" />
              </div>
            </div>
            <Skeleton className="h-10 w-full" />
          </div>
        </div>
      </div>

      {/* Related Products Skeleton */}
      <div className="mt-12">
        <Skeleton className="h-8 w-48 mb-6" />
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {Array(4)
            .fill(0)
            .map((_, i) => (
              <Card key={i} className="h-full overflow-hidden">
                <div className="aspect-square relative overflow-hidden">
                  <Skeleton className="absolute inset-0" />
                </div>
                <div className="p-4">
                  <Skeleton className="h-5 w-3/4 mb-2" />
                  <Skeleton className="h-6 w-1/2 mb-2" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              </Card>
            ))}
        </div>
      </div>
    </div>
  )
}

