"use client"

import { Check } from "lucide-react"

import { fieldClasses } from "@/components/ui/input"
import type { CategoryGroup } from "@/lib/api"
import {
  CONDITION_LABEL,
  SEGREGATION_HINT,
  SEGREGATION_LABEL,
} from "@/lib/labels"
import { cn } from "@/lib/utils"

function ErrorText({ id, error }: { id: string; error?: string }) {
  if (!error) return null
  return (
    <p id={id} role="alert" className="text-sm font-medium text-danger">
      {error}
    </p>
  )
}

export function CategoryField({
  categories,
  category,
  subcategory,
  onCategory,
  onSubcategory,
  errors,
}: {
  categories: CategoryGroup[]
  category: string
  subcategory: string
  onCategory: (id: string) => void
  onSubcategory: (id: string) => void
  errors: { category?: string; subcategory?: string }
}) {
  const options =
    categories.find((entry) => entry.id === category)?.subcategories ?? []
  const select = cn(fieldClasses, "h-14 pr-3")
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="flex flex-col gap-2">
        <span id="category-label" className="text-lg font-bold text-ink">
          Categoria
        </span>
        <select
          value={category}
          onChange={(event) => onCategory(event.target.value)}
          aria-labelledby="category-label"
          aria-invalid={errors.category ? true : undefined}
          aria-describedby={errors.category ? "category-error" : undefined}
          className={select}
        >
          <option value="">Escolha</option>
          {categories.map((entry) => (
            <option key={entry.id} value={entry.id}>
              {entry.name}
            </option>
          ))}
        </select>
        <ErrorText id="category-error" error={errors.category} />
      </label>
      <label className="flex flex-col gap-2">
        <span id="subcategory-label" className="text-lg font-bold text-ink">
          Tipo
        </span>
        <select
          value={subcategory}
          onChange={(event) => onSubcategory(event.target.value)}
          aria-labelledby="subcategory-label"
          disabled={!category}
          aria-invalid={errors.subcategory ? true : undefined}
          aria-describedby={
            errors.subcategory ? "subcategory-error" : undefined
          }
          className={select}
        >
          <option value="">
            {category ? "Escolha" : "Escolha a categoria antes"}
          </option>
          {options.map((entry) => (
            <option key={entry.id} value={entry.id}>
              {entry.name}
            </option>
          ))}
        </select>
        <ErrorText id="subcategory-error" error={errors.subcategory} />
      </label>
    </div>
  )
}

export function ConditionChips({
  value,
  onChange,
  error,
}: {
  value: string
  onChange: (value: string) => void
  error?: string
}) {
  return (
    <fieldset
      className="flex flex-col gap-3"
      aria-describedby={error ? "condition-error" : undefined}
    >
      <legend className="mb-1 text-lg font-bold text-ink">
        Estado do item
      </legend>
      <div role="radiogroup" className="flex flex-wrap gap-2">
        {Object.entries(CONDITION_LABEL).map(([key, label]) => {
          const active = value === key
          return (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(key)}
              className={cn(
                "flex h-12 items-center gap-1.5 rounded-full border px-5 text-base",
                active
                  ? "border-brand bg-brand-soft font-bold text-brand"
                  : "border-field-border bg-paper text-ink hover:bg-muted"
              )}
            >
              {active ? <Check className="size-4" aria-hidden /> : null}
              {label}
            </button>
          )
        })}
      </div>
      <ErrorText id="condition-error" error={error} />
    </fieldset>
  )
}

export function SegregationCards({
  value,
  onChange,
  error,
}: {
  value: string
  onChange: (value: string) => void
  error?: string
}) {
  return (
    <fieldset
      className="flex flex-col gap-3"
      aria-describedby={error ? "segregation-error" : undefined}
    >
      <legend className="mb-1 text-lg font-bold text-ink">Indicado para</legend>
      <div role="radiogroup" className="grid gap-3 sm:grid-cols-3">
        {Object.entries(SEGREGATION_LABEL).map(([key, label]) => {
          const active = value === key
          return (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(key)}
              className={cn(
                "flex flex-col items-start gap-1 rounded-lg border p-4 text-left",
                active
                  ? "border-brand bg-brand-soft"
                  : "border-field-border bg-paper hover:bg-muted"
              )}
            >
              <span
                className={cn(
                  "text-base font-bold",
                  active ? "text-brand" : "text-ink"
                )}
              >
                {label}
              </span>
              <span className="text-sm text-ink-2">
                {SEGREGATION_HINT[key]}
              </span>
            </button>
          )
        })}
      </div>
      <ErrorText id="segregation-error" error={error} />
    </fieldset>
  )
}
