import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent } from "@/components/ui/card"

export function ProductCardSkeleton() {
  return (
    <Card className="h-full overflow-hidden">
      <div className="aspect-square relative overflow-hidden">
        <Skeleton className="absolute inset-0" />
      </div>
      <CardContent className="p-4">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-6 w-1/2" />
          <div className="flex flex-col gap-1 mt-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-3/4" />
          </div>
          <div className="mt-1">
            <Skeleton className="h-5 w-1/3 rounded-full" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

