"use client"

import { useRef } from "react"

import { radiusFromKey, radiusOptions } from "@/lib/radius"
import { cn } from "@/lib/utils"

// Botões de raio como radiogroup: só o marcado entra no Tab, setas trocam.
export function RadiusRadios({
  value,
  onChange,
  labelledBy,
  disabled,
  className,
  buttonClassName,
}: {
  value: number
  onChange: (radius: number) => void
  labelledBy: string
  disabled?: boolean
  className?: string
  buttonClassName?: string
}) {
  const group = useRef<HTMLDivElement>(null)
  const options = radiusOptions(value)

  const onKeyDown = (event: React.KeyboardEvent) => {
    const next = radiusFromKey(options, value, event.key)
    if (next === null) return
    event.preventDefault()
    if (disabled) return
    onChange(next)
    group.current
      ?.querySelector<HTMLButtonElement>(`[data-radius="${next}"]`)
      ?.focus()
  }

  return (
    <div
      ref={group}
      role="radiogroup"
      aria-labelledby={labelledBy}
      onKeyDown={onKeyDown}
      className={cn("flex gap-2", className)}
    >
      {options.map((radius) => {
        const active = radius === value
        return (
          <button
            key={radius}
            type="button"
            role="radio"
            data-radius={radius}
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            // aria-disabled em vez de disabled: desabilitar o botão em foco
            // jogaria o foco do teclado para o body enquanto salva.
            aria-disabled={disabled || undefined}
            onClick={() => {
              if (!disabled) onChange(radius)
            }}
            className={cn(
              "flex-1 rounded-full border text-base transition-colors aria-disabled:opacity-70",
              active
                ? "border-brand bg-brand-soft font-bold text-brand"
                : "border-field-border bg-paper text-ink hover:bg-muted",
              buttonClassName
            )}
          >
            {radius} km
          </button>
        )
      })}
    </div>
  )
}
