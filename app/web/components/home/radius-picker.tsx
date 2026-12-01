"use client"

import { MapPin } from "lucide-react"
import { useRouter } from "next/navigation"
import { useId, useState } from "react"

import { RadiusRadios } from "@/components/trocai/radius-radios"
import { updateProfileAction } from "@/lib/app-actions"
import { useAction } from "@/lib/use-action"

export function RadiusPicker({ value }: { value: number }) {
  const router = useRouter()
  // A página monta o seletor duas vezes (celular e desktop): id único.
  const labelId = useId()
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
      <span id={labelId} className="flex-1 lg:flex-none">
        Mostrar itens até
      </span>
      <RadiusRadios
        value={selected}
        onChange={choose}
        labelledBy={labelId}
        disabled={save.pending}
        // Raio salvo fora da lista vira um 5º botão: quebra a linha em vez
        // de criar scroll horizontal em 360px.
        className="flex-wrap"
        buttonClassName="h-11 shrink-0 px-4 whitespace-nowrap lg:flex-none"
      />
      <span className="hidden lg:inline">de você</span>
    </div>
  )
}
