"use client"

import { addDays, format, isBefore, startOfDay } from "date-fns"
import { ptBR } from "date-fns/locale"
import { CalendarDays, Info, Send } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Textarea } from "@/components/ui/textarea"
import { createLoanAction } from "@/lib/app-actions"
import { useAction } from "@/lib/use-action"
import { cn } from "@/lib/utils"

// Retirada às 9h (ou daqui a pouco, se for hoje) e devolução às 18h:
// a API recusa retirada no passado.
function pickupInstant(day: Date) {
  const at = new Date(day)
  at.setHours(9, 0, 0, 0)
  const soon = new Date(Date.now() + 10 * 60 * 1000)
  return at < soon ? soon : at
}

function returnInstant(day: Date) {
  const at = new Date(day)
  at.setHours(18, 0, 0, 0)
  return at
}

function DateField({
  label,
  value,
  onChange,
  disabledBefore,
}: {
  label: string
  value: Date | undefined
  onChange: (date: Date | undefined) => void
  disabledBefore: Date
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <span className="text-base font-semibold text-ink">{label}</span>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label={`${label}: ${value ? format(value, "dd/MM/yyyy") : "escolher data"}`}
            className={cn(
              "flex h-14 w-full items-center gap-2 rounded-md border border-field-border bg-paper px-3 text-left text-lg",
              value ? "text-ink" : "text-ink-3"
            )}
          >
            <CalendarDays className="size-5 shrink-0 text-ink-3" aria-hidden />
            <span className="truncate">
              {value ? format(value, "dd/MM/yyyy") : "Escolher"}
            </span>
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-2">
          <Calendar
            mode="single"
            locale={ptBR}
            selected={value}
            onSelect={(date) => {
              onChange(date)
              setOpen(false)
            }}
            disabled={(date) => isBefore(date, disabledBefore)}
            className="[--cell-size:--spacing(11)]"
          />
        </PopoverContent>
      </Popover>
    </div>
  )
}

export function RequestForm({
  itemId,
  ownerName,
  borrowedNow,
  onSent,
}: {
  itemId: string
  ownerName: string
  borrowedNow: boolean
  onSent?: () => void
}) {
  const router = useRouter()
  const today = startOfDay(new Date())
  const [pickup, setPickup] = useState<Date>()
  const [giveBack, setGiveBack] = useState<Date>()
  const [notes, setNotes] = useState("")
  const [missing, setMissing] = useState(false)

  const send = useAction(async () => {
    const result = await createLoanAction({
      item: itemId,
      pickup_date: pickupInstant(pickup!).toISOString(),
      expected_return_date: returnInstant(giveBack!).toISOString(),
      borrower_notes: notes.trim(),
    })
    if (result.ok && result.loan) {
      toast.success(`Pedido enviado para ${ownerName}`)
      onSent?.()
      router.push(`/loans/${result.loan.id}`)
    }
    return result
  })

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!pickup || !giveBack) {
      setMissing(true)
      return
    }
    void send.run()
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      {borrowedNow ? (
        <p className="flex gap-2 rounded-md bg-warn-soft p-3 text-sm text-warn">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
          Está emprestado agora, mas você pode pedir para datas livres.
        </p>
      ) : null}
      <div className="grid grid-cols-2 gap-3">
        <DateField
          label="Retirar em"
          value={pickup}
          disabledBefore={today}
          onChange={(date) => {
            setPickup(date)
            if (date && giveBack && !isBefore(date, giveBack))
              setGiveBack(undefined)
          }}
        />
        <DateField
          label="Devolver até"
          value={giveBack}
          disabledBefore={pickup ? addDays(pickup, 1) : addDays(today, 1)}
          onChange={setGiveBack}
        />
      </div>
      {missing && (!pickup || !giveBack) ? (
        <p role="alert" className="text-sm font-medium text-danger">
          Escolha as datas de retirada e de devolução.
        </p>
      ) : null}
      <label className="flex flex-col gap-2">
        <span className="text-base font-semibold text-ink">
          Mensagem <span className="font-normal text-ink-2">(opcional)</span>
        </span>
        <Textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder={`Conte para ${ownerName} para que você precisa`}
          maxLength={500}
          className="min-h-20 bg-paper"
        />
      </label>
      <Button
        type="submit"
        size="lg"
        pending={send.pending}
        pendingLabel="Enviando pedido..."
      >
        <Send aria-hidden />
        <span className="min-w-0 truncate">Enviar pedido para {ownerName}</span>
      </Button>
      <p className="flex gap-2 text-sm text-ink-2">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        {ownerName} precisa aceitar. Você recebe um aviso e conversa pela troca.
      </p>
    </form>
  )
}
