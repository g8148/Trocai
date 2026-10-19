import { Eye, Lightbulb } from "lucide-react"

import { ItemCard } from "@/components/trocai/item-card"
import type { ItemSummary } from "@/lib/api"
import type { ItemFormValues } from "./use-item-form"

export function ItemPreview({
  values,
  owner,
}: {
  values: ItemFormValues
  owner: ItemSummary["owner"]
}) {
  const cover = values.photos[0]
  return (
    <aside className="hidden flex-col gap-4 lg:flex lg:pt-24">
      <p className="flex items-center gap-2 text-base font-bold text-ink-2">
        <Eye className="size-5" aria-hidden />
        Como os vizinhos vão ver
      </p>
      <div className="rounded-xl bg-paper p-3 shadow-overlay">
        <ItemCard
          item={{
            id: "preview",
            name: values.name.trim() || "Nome do item",
            owner,
            cover_image: cover ? (cover.url ?? cover.preview) : null,
            images: [],
            availability: "available",
            average_rating: null,
            review_count: 0,
            distance_km: null,
            within_radius: null,
          }}
        />
      </div>
      <div className="flex flex-col gap-2 rounded-lg bg-status-done-bg p-4">
        <p className="flex items-center gap-2 text-base font-bold text-status-done-fg">
          <Lightbulb className="size-5" aria-hidden />
          Dicas
        </p>
        <p className="text-base text-ink">
          Foto com boa luz e fundo limpo recebe mais pedidos.
        </p>
        <p className="text-base text-ink">
          Diga o que acompanha o item, como brocas, carregador ou maleta.
        </p>
      </div>
    </aside>
  )
}
