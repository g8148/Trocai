import type { ItemQuery } from "@/lib/api"

export const FILTER_KEYS = [
  "type",
  "category",
  "subcategory",
  "condition",
  "availability",
  "within",
] as const
export type FilterKey = (typeof FILTER_KEYS)[number]
export type Filters = Partial<Record<FilterKey, string>>

export function toQuery(
  q: string,
  filters: Filters,
  nearby: boolean
): ItemQuery {
  return {
    search: q || undefined,
    type:
      filters.type === "tool" || filters.type === "service"
        ? filters.type
        : undefined,
    category: filters.category,
    subcategory: filters.subcategory,
    condition: filters.condition,
    availability: filters.availability,
    nearby,
    within: nearby && filters.within === "1",
  }
}

export function buildHref(q: string, filters: Filters) {
  const params = new URLSearchParams()
  if (q) params.set("q", q)
  for (const key of FILTER_KEYS) {
    const value = filters[key]
    if (value) params.set(key, value)
  }
  const qs = params.toString()
  return `/search${qs ? `?${qs}` : ""}`
}
