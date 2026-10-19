import { SearchX } from "lucide-react"

import { EmptyState } from "@/components/trocai/empty-state"

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-svh max-w-xl items-center px-4">
      <EmptyState
        icon={SearchX}
        className="w-full"
        title="Não encontramos esta página"
        description="O link pode estar errado ou o conteúdo foi removido."
        action={{ label: "Voltar ao início", href: "/" }}
      />
    </main>
  )
}
