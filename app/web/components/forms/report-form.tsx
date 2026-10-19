"use client"

import { ImagePlus, ShieldCheck } from "lucide-react"
import Link from "next/link"
import { useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { createReportAction } from "@/lib/app-actions"
import { useAction } from "@/lib/use-action"
import { cn } from "@/lib/utils"

export type ReportTarget = {
  kind: "item" | "user" | "loan"
  id: string
  label: string
}

const TARGET_TYPE = {
  item: "item",
  user: "usuario",
  loan: "emprestimo",
} as const
const TARGET_FIELD = {
  item: "target_item",
  user: "target_user",
  loan: "target_loan",
} as const

const REASONS = [
  "Não corresponde à descrição",
  "Item danificado ou não devolvido",
  "Comportamento ofensivo",
  "Golpe ou fraude",
  "Conteúdo impróprio",
  "Outro motivo",
]

export function ReportForm({
  target,
  back,
}: {
  target: ReportTarget
  back: string
}) {
  const [reason, setReason] = useState<string | null>(null)
  const [description, setDescription] = useState("")
  const [file, setFile] = useState<File | null>(null)
  const [errors, setErrors] = useState<{
    reason?: string
    description?: string
  }>({})
  const [sent, setSent] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const send = useAction(async () => {
    const form = new FormData()
    form.set("target_type", TARGET_TYPE[target.kind])
    form.set(TARGET_FIELD[target.kind], target.id)
    form.set("reason", reason!)
    form.set("description", description.trim())
    if (file) form.set("evidence", file)
    const result = await createReportAction(form)
    if (result.ok) setSent(true)
    return result
  })

  if (sent) {
    return (
      <div
        className="flex flex-col items-start gap-4 rounded-lg bg-brand-soft p-6"
        role="status"
      >
        <ShieldCheck className="size-10 text-brand" aria-hidden />
        <p className="text-xl font-bold text-ink">Denúncia enviada</p>
        <p className="text-base text-ink">
          A equipe do Trocai vai analisar com sigilo e responder por aviso.
        </p>
        <Button asChild>
          <Link href={back}>Voltar</Link>
        </Button>
      </div>
    )
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault()
        const found: typeof errors = {}
        if (!reason) found.reason = "Escolha o motivo."
        if (description.trim().length < 10)
          found.description = "Conte em poucas palavras o que aconteceu."
        setErrors(found)
        if (!Object.keys(found).length) void send.run()
      }}
    >
      <p className="rounded-md bg-muted-2 px-4 py-3 text-base text-ink">
        Sobre: <b className="font-semibold">{target.label}</b>
      </p>
      <fieldset
        className="flex flex-col gap-3"
        aria-describedby={errors.reason ? "reason-error" : undefined}
      >
        <legend className="mb-1 text-lg font-bold text-ink">Motivo</legend>
        <div className="flex flex-wrap gap-2">
          {REASONS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={reason === option}
              onClick={() => setReason(option)}
              className={cn(
                "min-h-11 rounded-full border px-4 text-base",
                reason === option
                  ? "border-brand bg-brand-soft font-bold text-brand"
                  : "border-field-border bg-paper text-ink hover:bg-muted"
              )}
            >
              {option}
            </button>
          ))}
        </div>
        {errors.reason ? (
          <p
            id="reason-error"
            role="alert"
            className="text-sm font-medium text-danger"
          >
            {errors.reason}
          </p>
        ) : null}
      </fieldset>
      <label className="flex flex-col gap-2">
        <span className="text-lg font-bold text-ink">O que aconteceu</span>
        <Textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={2000}
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={
            errors.description ? "description-error" : undefined
          }
        />
        {errors.description ? (
          <p
            id="description-error"
            role="alert"
            className="text-sm font-medium text-danger"
          >
            {errors.description}
          </p>
        ) : null}
      </label>
      <div className="flex flex-col gap-2">
        <span className="text-lg font-bold text-ink">
          Foto ou print{" "}
          <span className="text-base font-normal text-ink-2">(opcional)</span>
        </span>
        <Button
          type="button"
          variant="secondary"
          className="self-start"
          onClick={() => input.current?.click()}
        >
          <ImagePlus aria-hidden />
          {file ? file.name : "Anexar imagem"}
        </Button>
        <input
          ref={input}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        />
      </div>
      <div className="flex gap-3">
        <Button
          type="submit"
          size="lg"
          pending={send.pending}
          pendingLabel="Enviando..."
        >
          Enviar denúncia
        </Button>
        <Button asChild variant="secondary" size="lg">
          <Link href={back}>Cancelar</Link>
        </Button>
      </div>
    </form>
  )
}
