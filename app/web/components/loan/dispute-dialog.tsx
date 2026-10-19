"use client"

import { useState } from "react"

import { ConfirmDialog } from "@/components/trocai/confirm-dialog"
import { Field } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { disputeLoanAction } from "@/lib/app-actions"
import { useAction } from "@/lib/use-action"

export function DisputeDialog({
  loanId,
  open,
  onOpenChange,
  onDone,
}: {
  loanId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onDone: () => void
}) {
  const [reason, setReason] = useState("")
  const [error, setError] = useState<string | null>(null)
  const dispute = useAction(() => disputeLoanAction(loanId, reason.trim()), {
    success: "Disputa aberta. A equipe vai analisar.",
    onSuccess: () => {
      onOpenChange(false)
      setReason("")
      onDone()
    },
  })

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Abrir disputa"
      description="A equipe do Trocai vai ler a conversa e responder por aviso."
      confirmLabel="Abrir disputa"
      pendingLabel="Abrindo..."
      pending={dispute.pending}
      onConfirm={() => {
        if (!reason.trim()) {
          setError("Conte o que aconteceu para abrir a disputa.")
          return
        }
        setError(null)
        void dispute.run()
      }}
    >
      <Field label="Conte o que aconteceu" error={error}>
        <Textarea
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={1000}
        />
      </Field>
    </ConfirmDialog>
  )
}
