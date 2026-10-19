import { ArrowLeftRight } from "lucide-react"

import { EmptyState } from "@/components/trocai/empty-state"
import { getLoans } from "@/lib/api"

export default async function LoansPage() {
  const loans = await getLoans()
  return (
    <div className="flex h-full items-center justify-center p-8">
      {loans.length > 0 ? (
        <EmptyState
          icon={ArrowLeftRight}
          title="Escolha uma troca para ver a conversa"
          className="w-full max-w-lg"
        />
      ) : (
        <EmptyState
          icon={ArrowLeftRight}
          title="Você ainda não tem trocas"
          action={{ label: "Procurar itens perto de você", href: "/" }}
          className="w-full max-w-lg"
        />
      )}
    </div>
  )
}
