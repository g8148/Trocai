import { Package } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

import { DistanceChip } from "@/components/trocai/distance-chip"
import { Rating } from "@/components/trocai/rating"
import type { ItemSummary } from "@/lib/api"
import { AVAILABILITY_LABEL } from "@/lib/labels"
import { cn } from "@/lib/utils"

type CardItem = Pick<
  ItemSummary,
  | "id"
  | "name"
  | "owner"
  | "cover_image"
  | "images"
  | "availability"
  | "average_rating"
  | "review_count"
  | "distance_km"
  | "within_radius"
>

export function itemCover(item: Pick<ItemSummary, "cover_image" | "images">) {
  return (
    item.cover_image ??
    item.images?.find((image) => image.is_cover)?.image ??
    item.images?.[0]?.image ??
    null
  )
}

function Photo({
  src,
  className,
  sizes,
}: {
  src: string | null
  className?: string
  sizes: string
}) {
  return (
    <span
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden bg-muted",
        className
      )}
    >
      {src ? (
        <Image
          src={src}
          alt=""
          fill
          sizes={sizes}
          className="object-cover"
          unoptimized
        />
      ) : (
        <Package
          className="size-1/3 max-h-12 max-w-12 text-ink-3"
          aria-hidden
        />
      )}
    </span>
  )
}

export function ItemCard({
  item,
  variant = "grid",
  reason,
}: {
  item: CardItem
  variant?: "grid" | "row"
  reason?: string
}) {
  const unavailable = item.availability !== "available"
  const availability =
    AVAILABILITY_LABEL[item.availability] ?? item.availability
  const owner = item.owner?.first_name

  if (variant === "row") {
    return (
      <Link
        href={`/items/${item.id}`}
        className="group flex min-w-0 items-center gap-4 rounded-md py-3"
      >
        <Photo
          src={itemCover(item)}
          sizes="64px"
          className="size-16 rounded-md"
        />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          {reason ? (
            <span className="w-fit rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand">
              {reason}
            </span>
          ) : null}
          <span className="line-clamp-2 text-lg font-semibold break-words text-ink group-hover:text-brand">
            {item.name}
          </span>
          <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-ink-2">
            <DistanceChip km={item.distance_km} within={item.within_radius} />
            {unavailable ? <span>{availability}</span> : null}
          </span>
        </span>
      </Link>
    )
  }

  return (
    <Link
      href={`/items/${item.id}`}
      className="group flex min-w-0 flex-col gap-2"
    >
      <span className="relative">
        <Photo
          src={itemCover(item)}
          sizes="(min-width: 64rem) 25vw, 50vw"
          className="aspect-4/3 w-full rounded-lg"
        />
        {unavailable ? (
          <span className="absolute top-2 left-2 rounded-full bg-paper px-2.5 py-1 text-xs font-bold text-ink">
            {availability}
          </span>
        ) : null}
      </span>
      {reason ? (
        <span className="w-fit max-w-full truncate rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand">
          {reason}
        </span>
      ) : null}
      <DistanceChip km={item.distance_km} within={item.within_radius} />
      <span className="line-clamp-2 text-lg leading-snug font-semibold break-words text-ink group-hover:text-brand">
        {item.name}
      </span>
      <span className="flex min-w-0 items-center gap-1.5 text-sm text-ink-2">
        {owner ? <span className="truncate">{owner} ·</span> : null}
        <Rating avg={item.average_rating} count={item.review_count} compact />
      </span>
    </Link>
  )
}
