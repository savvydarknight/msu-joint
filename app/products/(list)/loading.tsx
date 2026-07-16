import { ProductCardSkeleton } from "@/components/product-card-skeleton"

export default function Loading() {
  return (
    <div className="container py-8 md:py-12 px-6">
      <div className="flex flex-col gap-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Products</h1>
        </div>

        {/* Filters Skeleton */}
        <div className="hidden md:flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row items-center">
            <div className="h-10 w-[180px] bg-muted rounded-md animate-pulse"></div>
            <div className="h-10 w-[180px] bg-muted rounded-md animate-pulse"></div>
            <div className="h-10 w-[180px] bg-muted rounded-md animate-pulse"></div>
            <div className="h-10 w-[180px] bg-muted rounded-md animate-pulse"></div>
          </div>
          <div className="h-10 w-[250px] bg-muted rounded-md animate-pulse"></div>
        </div>

        {/* Mobile Filter Skeleton */}
        <div className="flex md:hidden justify-between items-center">
          <div className="h-10 w-[70%] bg-muted rounded-md animate-pulse"></div>
          <div className="h-10 w-10 bg-muted rounded-md animate-pulse ml-2"></div>
        </div>

        {/* Products Grid Skeleton */}
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {Array(12)
            .fill(0)
            .map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
        </div>
      </div>
    </div>
  )
}

