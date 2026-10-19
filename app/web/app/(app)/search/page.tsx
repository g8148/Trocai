import { SearchX } from "lucide-react"

import { SearchHero } from "@/components/home/search-hero"
import { ActiveFilters } from "@/components/search/active-filters"
import { FiltersSheet } from "@/components/search/filters-sheet"
import {
  buildHref,
  FILTER_KEYS,
  toQuery,
  type Filters,
} from "@/components/search/search-params"
import { EmptyState } from "@/components/trocai/empty-state"
import { ItemCard } from "@/components/trocai/item-card"
import { getCategories, getItemsPage, getMe } from "@/lib/api"
import { AVAILABILITY_LABEL, CONDITION_LABEL } from "@/lib/labels"

export const metadata = { title: "Buscar" }

const SHOWN = 60

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  const pick = (key: string) =>
    typeof params[key] === "string" ? (params[key] as string) : undefined
  const q = pick("q")?.trim() ?? ""
  const filters: Filters = Object.fromEntries(
    FILTER_KEYS.map((key) => [key, pick(key)]).filter(([, value]) => value)
  )

  const [me, categories] = await Promise.all([getMe(), getCategories()])
  const nearby = Boolean(me?.latitude && me?.longitude)
  const { results: items, count } = await getItemsPage(
    toQuery(q, filters, nearby),
    SHOWN
  )

  const category = categories.find((entry) => entry.id === filters.category)
  const labels: Partial<Record<string, string>> = {
    type: filters.type === "service" ? "Serviços" : "Ferramentas",
    category: category?.name,
    subcategory: category?.subcategories.find(
      (entry) => entry.id === filters.subcategory
    )?.name,
    condition: filters.condition
      ? CONDITION_LABEL[filters.condition]
      : undefined,
    availability: filters.availability
      ? AVAILABILITY_LABEL[filters.availability]
      : undefined,
    within: "Só dentro da minha distância",
  }
  const activeCount = FILTER_KEYS.filter((key) => filters[key]).length

  return (
    <div className="flex flex-col gap-5 px-4 py-4 lg:px-0 lg:py-10">
      <h1 className="text-2xl font-extrabold tracking-tight text-ink lg:text-3xl">
        {q ? `Resultados para “${q}”` : "Buscar"}
      </h1>
      <SearchHero defaultValue={q} />
      <div className="flex flex-wrap items-center gap-3">
        <FiltersSheet
          q={q}
          filters={filters}
          categories={categories}
          nearby={nearby}
          activeCount={activeCount}
        />
        <p className="text-base text-ink-2" aria-live="polite">
          {count === 1 ? "1 item" : `${count} itens`}
        </p>
      </div>
      <ActiveFilters q={q} filters={filters} labels={labels} />
      {items.length > 0 ? (
        <>
          <div className="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-4 lg:gap-x-6">
            {items.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
          {count > items.length ? (
            <p className="text-center text-base text-ink-2">
              Mostrando os {items.length} primeiros. Use a busca ou os filtros
              para achar o resto.
            </p>
          ) : null}
        </>
      ) : (
        <EmptyState
          icon={SearchX}
          title="Nada encontrado com esses filtros"
          action={
            activeCount || q
              ? { label: "Limpar filtros", href: buildHref("", {}) }
              : undefined
          }
        />
      )}
    </div>
  )
}
