import { ReviewsList } from "@/components/item/reviews-list"
import type { ReviewEntry } from "@/lib/api"

export function ReviewsTab({ reviews }: { reviews: ReviewEntry[] }) {
  return (
    <ReviewsList
      reviews={reviews}
      rating="user"
      empty="Ninguém avaliou ainda."
    />
  )
}
