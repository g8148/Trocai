import { SearchX } from "lucide-react"

import { EmptyState } from "@/components/trocai/empty-state"

export default function AppNotFound() {
  return (
    <div className="px-4 py-12">
      <EmptyState
        icon={SearchX}
        title="Não encontramos esta página"
        description="O link pode estar errado ou o conteúdo foi removido."
        action={{ label: "Voltar ao início", href: "/" }}
      />
    </div>
  )
}
