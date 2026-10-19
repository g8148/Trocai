"use client"

import { MapPin } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { updateProfileAction } from "@/lib/app-actions"
import { useAction } from "@/lib/use-action"
import { cn } from "@/lib/utils"

export const RADIUS_OPTIONS = [1, 3, 5, 10] as const

export function RadiusPicker({ value }: { value: number }) {
  const router = useRouter()
  const [selected, setSelected] = useState(value)
  const save = useAction(
    async (radius: number, previous: number) => {
      setSelected(radius)
      const result = await updateProfileAction({ search_radius_km: radius })
      if (!result.ok) setSelected(previous)
      return {
        ok: result.ok,
        error: "error" in result ? String(result.error) : undefined,
      }
    },
    { onSuccess: () => router.refresh() }
  )

  const choose = (radius: number) => {
    if (radius !== selected) void save.run(radius, selected)
  }

  return (
    <div
      className="flex flex-wrap items-center gap-2 text-base text-ink-2"
      aria-busy={save.pending}
    >
      <MapPin className="size-5 text-brand" aria-hidden />
      <span id="radius-label" className="flex-1 lg:flex-none">
        Mostrar itens até
      </span>
      <div
        role="radiogroup"
        aria-labelledby="radius-label"
        className="flex gap-2"
      >
        {RADIUS_OPTIONS.map((radius) => {
          const active = radius === selected
          return (
            <button
              key={radius}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={save.pending}
              onClick={() => choose(radius)}
              className={cn(
                "h-11 flex-1 rounded-full border px-4 text-base transition-colors disabled:opacity-70 lg:flex-none",
                active
                  ? "border-brand bg-brand-soft font-bold text-brand"
                  : "border-field-border bg-paper text-ink hover:bg-muted"
              )}
            >
              {radius} km
            </button>
          )
        })}
      </div>
      <span className="hidden lg:inline">de você</span>
    </div>
  )
}
