"use client"

import { SlidersHorizontal } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import type { CategoryGroup } from "@/lib/api"
import { countItemsAction } from "@/lib/app-actions"
import { AVAILABILITY_LABEL, CONDITION_LABEL } from "@/lib/labels"
import { useIsDesktop } from "@/lib/use-is-desktop"
import { cn } from "@/lib/utils"
import {
  buildHref,
  toQuery,
  type FilterKey,
  type Filters,
} from "./search-params"

function Chips({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: [string, string][]
  value: string | undefined
  onChange: (value: string | undefined) => void
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-base font-bold text-ink">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([key, text]) => {
          const active = value === key
          return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(active ? undefined : key)}
              className={cn(
                "h-11 rounded-full border px-4 text-base",
                active
                  ? "border-brand bg-brand-soft font-bold text-brand"
                  : "border-field-border bg-paper text-ink hover:bg-muted"
              )}
            >
              {text}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

export function FiltersSheet({
  q,
  filters,
  categories,
  nearby,
  activeCount,
}: {
  q: string
  filters: Filters
  categories: CategoryGroup[]
  nearby: boolean
  activeCount: number
}) {
  const router = useRouter()
  const desktop = useIsDesktop()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<Filters>(filters)
  const [count, setCount] = useState<number | null>(null)

  useEffect(() => {
    if (!open) return
    let alive = true
    const timer = window.setTimeout(async () => {
      try {
        const total = await countItemsAction(toQuery(q, draft, nearby))
        if (alive) setCount(total)
      } catch {
        if (alive) setCount(null)
      }
    }, 250)
    return () => {
      alive = false
      window.clearTimeout(timer)
    }
  }, [open, draft, q, nearby])

  const set = (key: FilterKey) => (value: string | undefined) => {
    setCount(null)
    setDraft((current) => {
      const next = { ...current, [key]: value }
      if (key === "category") next.subcategory = undefined
      return next
    })
  }

  const category = categories.find((entry) => entry.id === draft.category)

  return (
    <>
      <Button
        variant="secondary"
        onClick={() => {
          setDraft(filters)
          setCount(null)
          setOpen(true)
        }}
      >
        <SlidersHorizontal aria-hidden />
        Filtros{activeCount > 0 ? ` (${activeCount})` : ""}
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side={desktop ? "right" : "bottom"}
          className="flex flex-col"
        >
          <SheetHeader>
            <SheetTitle>Filtros</SheetTitle>
          </SheetHeader>
          <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-5 pb-4">
            {nearby ? (
              <Chips
                label="Distância"
                options={[["1", "Só dentro da minha distância"]]}
                value={draft.within}
                onChange={set("within")}
              />
            ) : null}
            <Chips
              label="Tipo"
              options={[
                ["tool", "Ferramentas"],
                ["service", "Serviços"],
              ]}
              value={draft.type}
              onChange={set("type")}
            />
            <Chips
              label="Categoria"
              options={categories.map((entry) => [entry.id, entry.name])}
              value={draft.category}
              onChange={set("category")}
            />
            {category && category.subcategories.length > 0 ? (
              <Chips
                label={`Tipo de ${category.name.toLowerCase()}`}
                options={category.subcategories.map((entry) => [
                  entry.id,
                  entry.name,
                ])}
                value={draft.subcategory}
                onChange={set("subcategory")}
              />
            ) : null}
            <Chips
              label="Estado"
              options={Object.entries(CONDITION_LABEL)}
              value={draft.condition}
              onChange={set("condition")}
            />
            <Chips
              label="Disponibilidade"
              options={Object.entries(AVAILABILITY_LABEL).filter(
                ([key]) => key !== "unavailable"
              )}
              value={draft.availability}
              onChange={set("availability")}
            />
          </div>
          <SheetFooter className="flex-row border-t border-line pt-4">
            <Button variant="secondary" size="lg" onClick={() => setDraft({})}>
              Limpar
            </Button>
            <Button
              size="lg"
              className="flex-1"
              onClick={() => {
                setOpen(false)
                router.push(buildHref(q, draft))
              }}
            >
              {count === null
                ? "Mostrar itens"
                : count === 1
                  ? "Mostrar 1 item"
                  : `Mostrar ${count} itens`}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  )
}
