"use client"

import { RotateCcw, Send } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import type { MessageEntry } from "@/lib/api"
import { fetchThreadAction, sendMessageAction } from "@/lib/app-actions"
import { formatShortDate } from "@/lib/format"
import { cn } from "@/lib/utils"

const POLL_INTERVAL = 4000

type Pending = { tempId: string; content: string; failed: boolean }

export function ChatThread({
  conversationId,
  initialMessages,
  meId,
  onPoll,
  className,
}: {
  conversationId: string
  initialMessages: MessageEntry[]
  meId: string | null
  // Chamado a cada volta do polling (a troca usa para atualizar as etapas).
  onPoll?: () => void
  className?: string
}) {
  const [messages, setMessages] = useState(initialMessages)
  const [pending, setPending] = useState<Pending[]>([])
  const [draft, setDraft] = useState("")
  const bottomRef = useRef<HTMLDivElement>(null)
  const pollRef = useRef(onPoll)

  useEffect(() => {
    pollRef.current = onPoll
  })

  // Troca as mensagens pelas do servidor e descarta as otimistas já confirmadas.
  function merge(incoming: MessageEntry[]) {
    setMessages(incoming)
    setPending((list) =>
      list.filter(
        (entry) =>
          entry.failed ||
          !incoming.some(
            (message) =>
              message.sender.id === meId && message.content === entry.content
          )
      )
    )
  }

  useEffect(() => {
    let alive = true
    const timer = window.setInterval(async () => {
      pollRef.current?.()
      try {
        const { messages: fresh } = await fetchThreadAction(conversationId)
        if (alive) merge(fresh)
      } catch {
        // Polling silencioso: mantém o último estado bom.
      }
    }, POLL_INTERVAL)
    return () => {
      alive = false
      window.clearInterval(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId, meId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" })
  }, [messages.length, pending.length])

  async function deliver(tempId: string, content: string) {
    setPending((list) =>
      list.map((entry) =>
        entry.tempId === tempId ? { ...entry, failed: false } : entry
      )
    )
    const result = await sendMessageAction(conversationId, content)
    if (!result.ok) {
      setPending((list) =>
        list.map((entry) =>
          entry.tempId === tempId ? { ...entry, failed: true } : entry
        )
      )
      return
    }
    try {
      const { messages: fresh } = await fetchThreadAction(conversationId)
      merge(fresh)
    } catch {
      // O polling pega na próxima volta.
    }
  }

  function send(event?: React.FormEvent) {
    event?.preventDefault()
    const content = draft.trim()
    if (!content) return
    const tempId = `tmp-${Date.now()}`
    setPending((list) => [...list, { tempId, content, failed: false }])
    setDraft("")
    void deliver(tempId, content)
  }

  return (
    <div className={cn("flex min-h-0 flex-1 flex-col", className)}>
      <div
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 py-4 lg:px-6"
        aria-live="polite"
      >
        {messages.length === 0 && pending.length === 0 ? (
          <p className="mt-6 text-center text-base text-ink-2">
            Nenhuma mensagem ainda. Diga olá!
          </p>
        ) : null}
        {messages.map((message) => (
          <Bubble
            key={message.id}
            mine={message.sender.id === meId}
            time={message.created_at}
          >
            {message.content}
          </Bubble>
        ))}
        {pending.map((entry) => (
          <div key={entry.tempId} className="flex flex-col items-end gap-1">
            <Bubble mine sending={!entry.failed}>
              {entry.content}
            </Bubble>
            {entry.failed ? (
              <button
                type="button"
                onClick={() => deliver(entry.tempId, entry.content)}
                className="flex min-h-11 items-center gap-1.5 text-sm font-semibold text-danger"
              >
                <RotateCcw className="size-4" aria-hidden />
                Não enviada · Reenviar
              </button>
            ) : null}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
      <form
        onSubmit={send}
        className="flex items-end gap-2 border-t border-line bg-paper px-4 pt-3 pb-[max(env(safe-area-inset-bottom),--spacing(3))] lg:px-6"
      >
        <label className="sr-only" htmlFor={`message-${conversationId}`}>
          Mensagem
        </label>
        <textarea
          id={`message-${conversationId}`}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) send(event)
          }}
          rows={1}
          placeholder="Escreva uma mensagem"
          className="field-sizing-content max-h-32 min-h-12 flex-1 resize-none rounded-xl border border-field-border bg-field px-4 py-3 text-base text-ink outline-none placeholder:text-ink-3 focus:border-brand"
        />
        <Button
          type="submit"
          size="icon"
          className="rounded-full lg:hidden"
          aria-label="Enviar"
          disabled={!draft.trim()}
        >
          <Send aria-hidden />
        </Button>
        <Button
          type="submit"
          className="hidden lg:inline-flex"
          disabled={!draft.trim()}
        >
          <Send aria-hidden />
          Enviar
        </Button>
      </form>
    </div>
  )
}

function Bubble({
  mine,
  sending,
  time,
  children,
}: {
  mine: boolean
  sending?: boolean
  time?: string
  children: React.ReactNode
}) {
  return (
    <div
      className={cn(
        "max-w-[82%] px-4 py-3 text-base break-words whitespace-pre-line lg:max-w-[75%]",
        mine
          ? "self-end rounded-t-lg rounded-br-sm rounded-bl-lg bg-brand text-paper"
          : "self-start rounded-t-lg rounded-br-lg rounded-bl-sm bg-muted text-ink",
        sending && "opacity-60"
      )}
      title={time ? formatShortDate(time) : undefined}
    >
      {children}
    </div>
  )
}
