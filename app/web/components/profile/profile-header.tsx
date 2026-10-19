import { BadgeCheck, MapPin, Pencil, Star } from "lucide-react"
import Link from "next/link"

import { UserAvatar } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { firstNameWithInitial } from "@/lib/format"

export function ProfileHeader({
  user,
  location,
  verified,
  stats,
  editHref,
}: {
  user: {
    id: string
    first_name: string
    last_initial?: string
    avatar: string | null
  }
  location?: string
  verified?: boolean
  stats: { value: string; label: string; star?: boolean }[]
  editHref?: string
}) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <UserAvatar user={user} size="lg" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="truncate text-2xl font-extrabold tracking-tight text-ink lg:text-3xl">
            {firstNameWithInitial(user.first_name, user.last_initial)}
          </h1>
          {location ? (
            <span className="flex items-center gap-1.5 text-sm text-ink-2">
              <MapPin className="size-4" aria-hidden />
              {location}
            </span>
          ) : null}
          {verified ? (
            <span className="flex items-center gap-1.5 text-sm font-semibold text-brand">
              <BadgeCheck className="size-4" aria-hidden />
              E-mail confirmado
            </span>
          ) : null}
        </div>
        {editHref ? (
          <Button asChild variant="secondary" size="icon">
            <Link href={editHref} aria-label="Editar perfil">
              <Pencil aria-hidden />
            </Link>
          </Button>
        ) : null}
      </div>
      <dl className="grid grid-cols-3 gap-2">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="flex flex-col gap-0.5 rounded-lg bg-muted-2 p-3"
          >
            <dt className="order-2 text-xs text-ink-2">{stat.label}</dt>
            <dd className="order-1 flex items-center gap-1 text-xl font-extrabold text-ink">
              {stat.star ? (
                <Star className="size-5 fill-star text-star" aria-hidden />
              ) : null}
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
