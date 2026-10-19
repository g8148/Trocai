import { ChevronRight, Star } from "lucide-react"
import Link from "next/link"

import { UserAvatar } from "@/components/ui/avatar"
import { firstNameWithInitial } from "@/lib/format"

export function NeighborBadge({
  user,
  rating,
  href,
}: {
  user: {
    id: string
    first_name: string
    last_initial?: string
    avatar: string | null
    city?: string
  }
  rating?: number | null
  href: string
}) {
  const name = firstNameWithInitial(user.first_name, user.last_initial)
  const details = [
    rating
      ? `${rating.toFixed(1).replace(".", ",")} como pessoa`
      : "Novo no Trocai",
    user.city,
  ].filter(Boolean)

  return (
    <Link
      href={href}
      className="group flex min-h-16 items-center gap-4 rounded-lg py-2 transition-colors"
    >
      <UserAvatar user={user} size="md" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-lg font-bold text-ink group-hover:text-brand">
          {name}
        </span>
        <span className="flex items-center gap-1.5 text-sm text-ink-2">
          {rating ? (
            <Star className="size-4 shrink-0 fill-star text-star" aria-hidden />
          ) : null}
          <span className="truncate">{details.join(" · ")}</span>
        </span>
      </span>
      <span className="flex items-center gap-1 text-sm font-semibold text-brand">
        Ver perfil
        <ChevronRight className="size-4" aria-hidden />
      </span>
    </Link>
  )
}
