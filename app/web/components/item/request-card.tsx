"use client"

import { CalendarDays, MessageCircle } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { createConversationAction } from "@/lib/app-actions"
import type { BookedRange } from "@/lib/booked"
import { useAction } from "@/lib/use-action"
import { RequestForm } from "./request-form"

function ChatButton({
  itemId,
  ownerId,
  ownerName,
}: {
  itemId: string
  ownerId: string
  ownerName: string
}) {
  const router = useRouter()
  const chat = useAction(async () => {
    const result = await createConversationAction({
      item: itemId,
      target_user: ownerId,
    })
    if (result.ok && result.id) router.push(`/chat/${result.id}`)
    return result
  })
  return (
    <Button
      variant="secondary"
      size="lg"
      onClick={() => chat.run()}
      pending={chat.pending}
      pendingLabel="Abrindo conversa..."
    >
      <MessageCircle aria-hidden />
      <span className="min-w-0 truncate">Conversar com {ownerName}</span>
    </Button>
  )
}

type RequestProps = {
  itemId: string
  ownerId: string
  ownerName: string
  canRequest: boolean
  availability: string
  booked: BookedRange[]
}

const BLOCKED_TITLE: Record<string, string> = {
  borrowed: "Emprestado no momento",
  reserved: "Reservado no momento",
}

function blockedTitle(availability: string) {
  return BLOCKED_TITLE[availability] ?? "Indisponível no momento"
}

function blockedHint({ availability, ownerName }: RequestProps) {
  return availability in BLOCKED_TITLE
    ? `${ownerName} não aceita pedidos para datas futuras. Combine pela conversa.`
    : "Este item não está recebendo pedidos agora."
}

// Desktop: cartão fixo na coluna da direita.
export function RequestCard(props: RequestProps) {
  return (
    <section
      className="hidden flex-col gap-4 rounded-xl border border-line bg-muted-2 p-5 lg:flex"
      aria-labelledby="request-title"
    >
      <h2 id="request-title" className="text-xl font-bold text-ink">
        {props.canRequest
          ? "Pedir emprestado"
          : blockedTitle(props.availability)}
      </h2>
      {props.canRequest ? (
        <RequestForm
          itemId={props.itemId}
          ownerName={props.ownerName}
          availability={props.availability}
          booked={props.booked}
        />
      ) : (
        <p className="text-base text-ink-2">{blockedHint(props)}</p>
      )}
      <ChatButton
        itemId={props.itemId}
        ownerId={props.ownerId}
        ownerName={props.ownerName}
      />
    </section>
  )
}

// Celular: barra fixa no rodapé que abre o mesmo formulário num sheet.
export function RequestBar(props: RequestProps) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <div aria-hidden className="h-36 lg:hidden" />
      <div className="fixed inset-x-0 bottom-0 z-40 flex flex-col gap-2 border-t border-line bg-paper px-4 pt-3 pb-[max(env(safe-area-inset-bottom),--spacing(4))] lg:hidden">
        {props.canRequest ? (
          <>
            <Button size="lg" onClick={() => setOpen(true)}>
              <CalendarDays aria-hidden />
              Escolher datas e pedir
            </Button>
            <p className="text-center text-sm text-ink-2">
              {props.ownerName} precisa aceitar o pedido.
            </p>
          </>
        ) : (
          <>
            <p className="text-center text-sm font-semibold text-warn">
              {blockedTitle(props.availability)}
            </p>
            <ChatButton
              itemId={props.itemId}
              ownerId={props.ownerId}
              ownerName={props.ownerName}
            />
          </>
        )}
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetTitle>Pedir emprestado</SheetTitle>
          </SheetHeader>
          <div className="flex flex-col gap-3 px-5 pb-6">
            <RequestForm
              itemId={props.itemId}
              ownerName={props.ownerName}
              availability={props.availability}
              booked={props.booked}
              onSent={() => setOpen(false)}
            />
            <ChatButton
              itemId={props.itemId}
              ownerId={props.ownerId}
              ownerName={props.ownerName}
            />
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}
