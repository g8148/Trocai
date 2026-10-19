"use client"

import { Star } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import type { LoanEntry } from "@/lib/api"
import { createReviewAction } from "@/lib/app-actions"
import { useAction } from "@/lib/use-action"
import { cn } from "@/lib/utils"

function Stars({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (value: number) => void
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-base font-semibold text-ink">{label}</legend>
      <div className="flex gap-1" role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((score) => (
          <button
            key={score}
            type="button"
            role="radio"
            aria-checked={value === score}
            aria-label={`${score} de 5`}
            onClick={() => onChange(score)}
            className="flex size-11 items-center justify-center rounded-md hover:bg-muted"
          >
            <Star
              className={cn(
                "size-8",
                score <= value ? "fill-star text-star" : "text-field-border"
              )}
              aria-hidden
            />
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export function ReviewInline({
  loan,
  onDone,
}: {
  loan: LoanEntry
  onDone: () => void
}) {
  const lender = loan.my_role === "lender"
  const other = lender ? loan.borrower.first_name : loan.lender.first_name
  const [userRating, setUserRating] = useState(0)
  const [itemRating, setItemRating] = useState(0)
  const [description, setDescription] = useState("")
  const [error, setError] = useState<string | null>(null)

  const submit = useAction(
    () =>
      createReviewAction({
        loan: loan.id,
        user_rating: userRating,
        // O dono não avalia o próprio item: a nota do item repete a da pessoa.
        item_rating: lender ? userRating : itemRating,
        description: description.trim(),
      }),
    { success: "Avaliação enviada. Obrigado!", onSuccess: onDone }
  )

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (!userRating || (!lender && !itemRating)) {
          setError("Escolha as estrelas antes de enviar.")
          return
        }
        setError(null)
        void submit.run()
      }}
    >
      <Stars
        label={`Como foi com ${other}?`}
        value={userRating}
        onChange={setUserRating}
      />
      {!lender ? (
        <Stars label="E o item?" value={itemRating} onChange={setItemRating} />
      ) : null}
      <label className="flex flex-col gap-2">
        <span className="text-base font-semibold text-ink">
          Comentário <span className="font-normal text-ink-2">(opcional)</span>
        </span>
        <Textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={1000}
          className="min-h-20 bg-paper"
        />
      </label>
      {error ? (
        <p role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      ) : null}
      <Button
        type="submit"
        size="lg"
        pending={submit.pending}
        pendingLabel="Enviando..."
      >
        Enviar avaliação
      </Button>
    </form>
  )
}
