import { X } from "lucide-react"
import Link from "next/link"

import { buildHref, FILTER_KEYS, type Filters } from "./search-params"

export function ActiveFilters({
  q,
  filters,
  labels,
}: {
  q: string
  filters: Filters
  labels: Partial<Record<string, string>>
}) {
  const active = FILTER_KEYS.filter((key) => filters[key])
  if (active.length === 0) return null
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Filtros ativos">
      {active.map((key) => {
        const rest = { ...filters, [key]: undefined }
        if (key === "category") rest.subcategory = undefined
        return (
          <li key={key}>
            <Link
              href={buildHref(q, rest)}
              className="flex h-11 items-center gap-1.5 rounded-full bg-brand-soft pr-3 pl-4 text-base font-semibold text-brand"
              aria-label={`Remover filtro ${labels[key] ?? key}`}
            >
              {labels[key] ?? key}
              <X className="size-4" aria-hidden />
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
