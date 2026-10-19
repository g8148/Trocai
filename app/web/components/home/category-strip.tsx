import Link from "next/link"

import { CategoryIcon } from "@/components/trocai/category-icon"
import type { CategoryGroup } from "@/lib/api"

// "Ferramentas Elétricas" → "Elétricas": o chip fica curto como no protótipo.
function shortName(name: string) {
  return name
    .replace(/^Ferramentas\s+/i, "")
    .replace(/^\w/, (char) => char.toUpperCase())
}

const MAX_VISIBLE = 6

export function CategoryStrip({ categories }: { categories: CategoryGroup[] }) {
  if (categories.length === 0) return null
  // Ferramentas primeiro: é o que mais se procura.
  const ordered = [...categories]
    .sort((a, b) => Number(a.type !== "tool") - Number(b.type !== "tool"))
    .slice(0, MAX_VISIBLE)
  return (
    <nav
      aria-label="Categorias"
      className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0"
    >
      <ul className="flex gap-2 lg:flex-wrap">
        {ordered.map((category) => (
          <li key={category.id} className="shrink-0">
            <Link
              href={`/search?category=${category.id}`}
              className="flex h-11 items-center gap-2 rounded-full bg-muted px-4 text-base font-semibold whitespace-nowrap text-ink hover:bg-line"
            >
              <CategoryIcon name={category.name} className="size-5" />
              {shortName(category.name)}
            </Link>
          </li>
        ))}
        {categories.length > MAX_VISIBLE ? (
          <li className="shrink-0">
            <Link
              href="/search"
              className="flex h-11 items-center rounded-full px-4 text-base font-semibold whitespace-nowrap text-brand hover:bg-brand-tint"
            >
              Todas as categorias
            </Link>
          </li>
        ) : null}
      </ul>
    </nav>
  )
}
