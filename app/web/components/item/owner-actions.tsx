"use client"

import { Pause, Pencil, Play, Trash2 } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { ConfirmDialog } from "@/components/trocai/confirm-dialog"
import { Button } from "@/components/ui/button"
import { deleteItemAction, updateItemAction } from "@/lib/app-actions"
import { useAction } from "@/lib/use-action"

export function OwnerActions({
  itemId,
  isActive,
}: {
  itemId: string
  isActive: boolean
}) {
  const router = useRouter()
  const [confirming, setConfirming] = useState(false)
  const toggle = useAction(
    () => updateItemAction(itemId, { is_active: !isActive }),
    {
      success: isActive ? "Item pausado" : "Item reativado",
      onSuccess: () => router.refresh(),
    }
  )
  const remove = useAction(() => deleteItemAction(itemId), {
    success: "Item excluído",
    onSuccess: () => router.push("/account"),
  })

  return (
    <section
      className="flex flex-col gap-3 rounded-xl border border-line bg-muted-2 p-5"
      aria-label="Seu item"
    >
      <p className="text-base text-ink-2">
        {isActive
          ? "Este item é seu e aparece para os vizinhos."
          : "Este item está pausado: ninguém vê nem pede."}
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        <Button asChild size="lg">
          <Link href={`/items/${itemId}/edit`}>
            <Pencil aria-hidden />
            Editar
          </Link>
        </Button>
        <Button
          size="lg"
          variant="secondary"
          onClick={() => toggle.run()}
          pending={toggle.pending}
          pendingLabel={isActive ? "Pausando..." : "Reativando..."}
        >
          {isActive ? <Pause aria-hidden /> : <Play aria-hidden />}
          {isActive ? "Pausar" : "Reativar"}
        </Button>
      </div>
      <Button
        variant="ghost"
        className="self-start text-danger"
        onClick={() => setConfirming(true)}
      >
        <Trash2 aria-hidden />
        Excluir item
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Excluir este item?"
        description="Ele some da busca e do seu perfil. Trocas antigas continuam no histórico."
        confirmLabel="Excluir item"
        pendingLabel="Excluindo..."
        pending={remove.pending}
        onConfirm={() => remove.run()}
      />
    </section>
  )
}
