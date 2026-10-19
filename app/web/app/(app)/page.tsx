import { ArrowRight, MapPin } from "lucide-react"
import Link from "next/link"

import { CategoryStrip } from "@/components/home/category-strip"
import { PendingReminder } from "@/components/home/pending-reminder"
import { RadiusPicker } from "@/components/home/radius-picker"
import { SearchHero } from "@/components/home/search-hero"
import { EmptyState } from "@/components/trocai/empty-state"
import { ItemCard } from "@/components/trocai/item-card"
import { Wordmark } from "@/components/trocai/wordmark"
import {
  getCategories,
  getItems,
  getLoans,
  getMe,
  getRecommended,
} from "@/lib/api"

export default async function HomePage() {
  const [me, categories, loans] = await Promise.all([
    getMe(),
    getCategories(),
    getLoans(),
  ])
  const hasLocation = Boolean(me?.latitude && me?.longitude)
  const radius = me?.search_radius_km ?? 5
  const [items, recommended] = hasLocation
    ? await Promise.all([getItems({ nearby: true }), getRecommended()])
    : [[], null]

  return (
    <div className="flex flex-col gap-6 px-4 pt-4 pb-8 lg:gap-8 lg:px-0 lg:pt-10">
      <header className="flex items-center justify-between lg:hidden">
        <Wordmark />
        {hasLocation ? (
          <Link
            href="/account/endereco"
            className="flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand"
          >
            <MapPin className="size-4" aria-hidden />
            {me?.city ? `${me.city} · ` : ""}
            {radius} km
          </Link>
        ) : null}
      </header>

      <section className="flex flex-col gap-4 lg:gap-5">
        <h1 className="text-3xl font-extrabold tracking-tight text-ink lg:text-4xl">
          O que você precisa pegar emprestado?
        </h1>
        <SearchHero />
        <div className="flex flex-col gap-4 lg:flex-row lg:flex-wrap lg:items-center lg:gap-x-5">
          {hasLocation ? (
            <div className="hidden lg:block">
              <RadiusPicker value={radius} />
            </div>
          ) : null}
          <CategoryStrip categories={categories} />
        </div>
      </section>

      <PendingReminder loans={loans} />

      {hasLocation ? (
        <section className="flex flex-col gap-4 lg:border-t lg:border-line lg:pt-6">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-xl font-bold text-ink lg:text-2xl">
              Perto de você
            </h2>
            <Link
              href="/search"
              className="flex min-h-11 items-center gap-1.5 text-base font-semibold text-brand"
            >
              Ver todos
              <ArrowRight className="size-5" aria-hidden />
            </Link>
          </div>
          <div className="lg:hidden">
            <RadiusPicker value={radius} />
          </div>
          {items.length > 0 ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-4 lg:gap-x-6">
              {items.slice(0, 12).map((item) => (
                <ItemCard key={item.id} item={item} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={MapPin}
              title="Ainda não há itens perto de você"
              description="Aumente a distância ou seja o primeiro a emprestar algo no bairro."
              action={{ label: "Emprestar um item", href: "/items/new" }}
            />
          )}
        </section>
      ) : null}

      {recommended && recommended.results.length > 0 ? (
        <section className="flex flex-col gap-4 lg:border-t lg:border-line lg:pt-6">
          <h2 className="text-xl font-bold text-ink lg:text-2xl">
            {recommended.mode === "personal"
              ? "Recomendados para você"
              : "Populares perto de você"}
          </h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-4 lg:gap-x-6">
            {recommended.results.map((item) => (
              <ItemCard key={item.id} item={item} reason={item.reason.label} />
            ))}
          </div>
        </section>
      ) : null}

      {hasLocation ? null : (
        <EmptyState
          icon={MapPin}
          title="Cadastre seu endereço para ver o que está perto"
          description="Usamos o endereço só para calcular a distância. Ninguém vê sua rua."
          action={{ label: "Cadastrar endereço", href: "/account/endereco" }}
        />
      )}
    </div>
  )
}
