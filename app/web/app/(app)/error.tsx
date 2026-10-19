"use client"

import { AlertTriangle } from "lucide-react"

import { EmptyState } from "@/components/trocai/empty-state"
import { Button } from "@/components/ui/button"

export default function AppError({
  reset,
}: {
  error: Error
  reset: () => void
}) {
  return (
    <div className="px-4 py-12">
      <EmptyState
        icon={AlertTriangle}
        title="Algo deu errado"
        description="Não conseguimos carregar esta tela."
      >
        <Button onClick={() => reset()}>Tentar de novo</Button>
      </EmptyState>
    </div>
  )
}
