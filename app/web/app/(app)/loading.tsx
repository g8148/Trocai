import { ItemCardSkeleton } from "@/components/trocai/skeletons"
import { Skeleton } from "@/components/ui/skeleton"

export default function AppLoading() {
  return (
    <div
      className="flex flex-col gap-6 px-4 py-6 lg:px-0 lg:py-10"
      aria-busy="true"
      aria-label="Carregando"
    >
      <Skeleton className="h-12 w-3/4" />
      <Skeleton className="h-14 w-full" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
        {Array.from({ length: 4 }, (_, index) => (
          <ItemCardSkeleton key={index} />
        ))}
      </div>
    </div>
  )
}
