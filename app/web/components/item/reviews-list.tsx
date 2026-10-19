"use client"

import { Star } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import type { ReviewEntry } from "@/lib/api"
import { formatShortDate } from "@/lib/format"

const INITIAL = 3

export function ReviewsList({
  reviews,
  rating = "item",
  empty = "Ninguém avaliou ainda.",
}: {
  reviews: ReviewEntry[]
  rating?: "item" | "user"
  empty?: string
}) {
  const [expanded, setExpanded] = useState(false)
  if (reviews.length === 0)
    return <p className="text-base text-ink-2">{empty}</p>
  const visible = expanded ? reviews : reviews.slice(0, INITIAL)

  return (
    <div className="flex flex-col">
      {visible.map((review) => (
        <article
          key={review.id}
          className="flex flex-col gap-1.5 border-t border-line py-4"
        >
          <p className="flex flex-wrap items-center gap-x-2 text-base font-bold text-ink">
            {review.reviewer.first_name}
            <span className="flex items-center gap-1 font-semibold">
              <Star className="size-4 fill-star text-star" aria-hidden />
              {rating === "user" ? review.user_rating : review.item_rating} de 5
            </span>
            <span className="text-sm font-normal text-ink-3">
              {formatShortDate(review.created_at)}
            </span>
          </p>
          {review.description ? (
            <p className="text-base text-ink">{review.description}</p>
          ) : null}
        </article>
      ))}
      {reviews.length > INITIAL ? (
        <Button
          variant="link"
          className="self-start"
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? "Mostrar menos" : `Ver todas (${reviews.length})`}
        </Button>
      ) : null}
    </div>
  )
}
