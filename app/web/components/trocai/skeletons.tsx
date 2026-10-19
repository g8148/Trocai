import { Skeleton } from "@/components/ui/skeleton"

export function ItemCardSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      <Skeleton className="aspect-4/3 w-full rounded-lg" />
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-6 w-4/5" />
      <Skeleton className="h-4 w-2/5" />
    </div>
  )
}

export function LoanRowSkeleton() {
  return (
    <div className="flex gap-3 px-4 py-4">
      <Skeleton className="size-12 shrink-0 rounded-sm" />
      <div className="flex flex-1 flex-col gap-2">
        <Skeleton className="h-5 w-3/5" />
        <Skeleton className="h-4 w-2/5" />
        <Skeleton className="h-6 w-1/3 rounded-full" />
      </div>
    </div>
  )
}

export function NotificationRowSkeleton() {
  return (
    <div className="flex gap-4 p-4">
      <Skeleton className="size-12 shrink-0" />
      <div className="flex flex-1 flex-col gap-2">
        <Skeleton className="h-5 w-4/5" />
        <Skeleton className="h-4 w-1/4" />
      </div>
    </div>
  )
}

export function ItemPageSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <Skeleton className="aspect-4/3 w-full rounded-xl lg:col-span-7" />
      <div className="flex flex-col gap-4 lg:col-span-5">
        <Skeleton className="h-8 w-40 rounded-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-6 w-1/2" />
        <Skeleton className="h-56 w-full rounded-lg" />
      </div>
    </div>
  )
}
