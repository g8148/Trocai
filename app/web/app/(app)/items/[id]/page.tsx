import {
  BadgeCheck,
  ChevronRight,
  Flag,
  Gauge,
  MessageSquareText,
  Wrench,
} from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { Gallery } from "@/components/item/gallery"
import { OwnerActions } from "@/components/item/owner-actions"
import { RequestBar, RequestCard } from "@/components/item/request-card"
import { ReviewsList } from "@/components/item/reviews-list"
import { DistanceChip } from "@/components/trocai/distance-chip"
import { ItemCard } from "@/components/trocai/item-card"
import { NeighborBadge } from "@/components/trocai/neighbor-badge"
import { Rating } from "@/components/trocai/rating"
import {
  getItem,
  getMe,
  getPublicUser,
  getReviews,
  getSimilarItems,
} from "@/lib/api"
import {
  AVAILABILITY_LABEL,
  CONDITION_LABEL,
  SEGREGATION_HINT,
  SEGREGATION_LABEL,
} from "@/lib/labels"
import { splitSimilar } from "@/lib/recommendations"
import { cn } from "@/lib/utils"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const item = await getItem((await params).id)
  return { title: item?.name ?? "Item" }
}

function Fact({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof Gauge
  label: string
  value: string
  hint?: string
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg bg-muted-2 p-3 lg:p-4">
      <Icon className="size-6 shrink-0 text-brand" aria-hidden />
      <div className="flex min-w-0 flex-col">
        <span className="text-sm text-ink-2">{label}</span>
        <span className="text-lg font-semibold text-ink">{value}</span>
        {hint ? <span className="text-sm text-ink-2">{hint}</span> : null}
      </div>
    </div>
  )
}

export default async function ItemPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const [me, item] = await Promise.all([getMe(), getItem(id)])
  if (!item) notFound()

  const isOwner = me?.id === item.owner.id
  const [reviews, similar, owner] = await Promise.all([
    getReviews({ item: item.id }),
    getSimilarItems(item.id),
    // O selo do dono é secundário: sem ele, a página do item continua.
    getPublicUser(item.owner.id).catch(() => null),
  ])
  // A nota do item vem de quem pegou emprestado; o dono não avalia o próprio item.
  const itemReviews = reviews.filter(
    (review) => review.reviewer.id !== item.owner.id
  )
  const { alsoBorrowed, similarNearby } = splitSimilar(similar)
  const available = item.availability === "available"
  const canRequest =
    available || (item.allow_reservation && item.availability !== "unavailable")
  const ownerName = item.owner.first_name || "o vizinho"

  return (
    <div className="pb-8 lg:pt-6">
      <nav
        aria-label="Caminho"
        className="hidden items-center gap-2 pb-5 text-base text-ink-2 lg:flex"
      >
        <Link href="/" className="hover:text-ink">
          Início
        </Link>
        {item.category_name ? (
          <>
            <ChevronRight className="size-4" aria-hidden />
            <Link
              href={`/search?q=${encodeURIComponent(item.category_name)}`}
              className="hover:text-ink"
            >
              {item.category_name}
            </Link>
          </>
        ) : null}
        {item.subcategory_name ? (
          <>
            <ChevronRight className="size-4" aria-hidden />
            <span>{item.subcategory_name}</span>
          </>
        ) : null}
      </nav>

      <section className="grid gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-7">
          <Gallery images={item.images} name={item.name} />
        </div>

        <div className="flex min-w-0 flex-col gap-4 px-4 lg:col-span-5 lg:gap-5 lg:px-0">
          <div className="flex flex-wrap gap-2">
            <span
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold",
                available
                  ? "bg-brand-soft text-brand"
                  : "bg-warn-soft text-warn"
              )}
            >
              {available ? <BadgeCheck className="size-4" aria-hidden /> : null}
              {AVAILABILITY_LABEL[item.availability] ?? item.availability}
            </span>
            {item.distance_km !== null ? (
              <span className="flex items-center rounded-full bg-muted px-3 py-1">
                <DistanceChip
                  km={item.distance_km}
                  within={item.within_radius}
                />
              </span>
            ) : null}
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight break-words text-ink lg:text-4xl">
            {item.name}
          </h1>
          <Rating
            avg={item.average_rating}
            count={item.review_count}
            size="lg"
          />
          <div className="grid grid-cols-2 gap-3">
            <Fact
              icon={Gauge}
              label="Estado"
              value={CONDITION_LABEL[item.condition] ?? item.condition}
            />
            <Fact
              icon={Wrench}
              label="Indicado para"
              value={SEGREGATION_LABEL[item.segregation] ?? item.segregation}
            />
          </div>

          {isOwner ? (
            <OwnerActions itemId={item.id} isActive={item.is_active} />
          ) : (
            <RequestCard
              itemId={item.id}
              ownerId={item.owner.id}
              ownerName={ownerName}
              canRequest={canRequest}
              availability={item.availability}
              booked={item.booked_ranges ?? []}
            />
          )}

          <div className="border-y border-line lg:border-b-0">
            <NeighborBadge
              user={{ ...item.owner, city: item.owner.city || undefined }}
              rating={owner?.lender_rating ?? null}
              href={isOwner ? "/account" : `/users/${item.owner.id}`}
            />
          </div>
        </div>
      </section>

      <section className="mt-8 grid gap-8 px-4 lg:grid-cols-12 lg:px-0">
        <div className="flex flex-col gap-3 lg:col-span-7">
          <h2 className="text-xl font-bold text-ink lg:text-2xl">
            Sobre o item
          </h2>
          <p className="text-base whitespace-pre-line text-ink lg:text-lg">
            {item.description || "O dono não escreveu uma descrição."}
          </p>
          {SEGREGATION_HINT[item.segregation] ? (
            <p className="text-base text-ink-2">
              {SEGREGATION_HINT[item.segregation]}.
            </p>
          ) : null}
          <h2 className="mt-4 flex items-center gap-2 text-xl font-bold text-ink lg:text-2xl">
            <MessageSquareText className="size-6 text-brand" aria-hidden />O que
            disseram
          </h2>
          <ReviewsList reviews={itemReviews} />
        </div>

        <div className="flex flex-col gap-2 lg:col-span-5">
          {[
            { title: "Quem pegou isso também pegou", items: alsoBorrowed },
            { title: "Parecidos perto de você", items: similarNearby },
          ].map((group) =>
            group.items.length > 0 ? (
              <section key={group.title} className="flex flex-col gap-2">
                <h2 className="text-xl font-bold text-ink lg:text-2xl">
                  {group.title}
                </h2>
                <div className="flex flex-col divide-y divide-line">
                  {group.items.slice(0, 6).map((other) => (
                    <ItemCard key={other.id} item={other} variant="row" />
                  ))}
                </div>
              </section>
            ) : null
          )}
          {!isOwner ? (
            <Link
              href={`/reports/new?item=${item.id}`}
              className="mt-3 flex min-h-11 items-center gap-2 self-start text-sm text-ink-2 hover:text-ink"
            >
              <Flag className="size-4" aria-hidden />
              Denunciar este item
            </Link>
          ) : null}
        </div>
      </section>

      {!isOwner ? (
        <RequestBar
          itemId={item.id}
          ownerId={item.owner.id}
          ownerName={ownerName}
          canRequest={canRequest}
          availability={item.availability}
          booked={item.booked_ranges ?? []}
        />
      ) : null}
    </div>
  )
}
