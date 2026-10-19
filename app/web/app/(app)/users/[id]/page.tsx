import { CalendarDays, Flag, MoreVertical, Star } from "lucide-react"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"

import { ReviewsList } from "@/components/item/reviews-list"
import { ProfileHeader } from "@/components/profile/profile-header"
import { ItemCard } from "@/components/trocai/item-card"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { getItems, getMe, getPublicUser, getReviews } from "@/lib/api"
import { formatRating } from "@/lib/format"

const MONTH = new Intl.DateTimeFormat("pt-BR", {
  month: "long",
  year: "numeric",
  timeZone: "America/Sao_Paulo",
})

function RoleRating({
  label,
  avg,
  count,
}: {
  label: string
  avg: number | null
  count: number
}) {
  const rating = formatRating(avg, count)
  return (
    <div className="flex flex-col gap-1 rounded-lg bg-muted-2 p-4">
      <span className="text-sm text-ink-2">{label}</span>
      <span className="flex items-center gap-1.5 text-lg font-bold text-ink">
        {rating.value ? (
          <Star className="size-5 fill-star text-star" aria-hidden />
        ) : null}
        {rating.text}
      </span>
    </div>
  )
}

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const [me, user] = await Promise.all([getMe(), getPublicUser(id)])
  if (me?.id === id) redirect("/account")
  if (!user) notFound()
  const [reviews, items] = await Promise.all([
    getReviews({ reviewed_user: id }),
    getItems({ owner: id }),
  ])
  const total = user.lender_review_count + user.borrower_review_count
  const average =
    total > 0
      ? ((user.lender_rating ?? 0) * user.lender_review_count +
          (user.borrower_rating ?? 0) * user.borrower_review_count) /
        total
      : null

  return (
    <div className="flex flex-col gap-8 px-4 py-5 lg:px-0 lg:py-10">
      <div className="flex items-start gap-2">
        <div className="flex-1">
          <ProfileHeader
            user={user}
            location={
              [user.city, user.state].filter(Boolean).join(", ") || undefined
            }
            stats={[
              {
                value: average ? average.toFixed(1).replace(".", ",") : "Novo",
                label: "nota geral",
                star: Boolean(average),
              },
              {
                value: String(total),
                label: total === 1 ? "avaliação" : "avaliações",
              },
              {
                value: String(items.length),
                label: items.length === 1 ? "item" : "itens",
              },
            ]}
          />
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Mais opções">
              <MoreVertical aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52 p-2">
            <DropdownMenuItem asChild>
              <Link href={`/reports/new?user=${user.id}`}>
                <Flag aria-hidden />
                Denunciar
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <p className="flex items-center gap-2 text-base text-ink-2">
        <CalendarDays className="size-5" aria-hidden />
        No Trocai desde {MONTH.format(new Date(user.date_joined))}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <RoleRating
          label="Como quem empresta"
          avg={user.lender_rating}
          count={user.lender_review_count}
        />
        <RoleRating
          label="Como quem pega emprestado"
          avg={user.borrower_rating}
          count={user.borrower_review_count}
        />
      </div>
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-ink">
          Itens de {user.first_name}
        </h2>
        {items.length > 0 ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-4 lg:gap-x-6">
            {items.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <p className="text-base text-ink-2">Nenhum item disponível agora.</p>
        )}
      </section>
      <section className="flex flex-col gap-1">
        <h2 className="text-xl font-bold text-ink">Avaliações recebidas</h2>
        <ReviewsList reviews={reviews} rating="user" />
      </section>
    </div>
  )
}
