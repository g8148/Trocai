"use client"

import { ArrowLeft, MessageCircle } from "lucide-react"
import Link from "next/link"
import { useSelectedLayoutSegment } from "next/navigation"

import { UserAvatar } from "@/components/ui/avatar"
import type { ConversationEntry } from "@/lib/api"
import { formatRelative } from "@/lib/format"
import { cn } from "@/lib/utils"

export function ConversationList({
  conversations,
  meId,
  loanByConversation,
}: {
  conversations: ConversationEntry[]
  meId: string | null
  loanByConversation: Record<string, string>
}) {
  const selected = useSelectedLayoutSegment()
  return (
    <div className="flex min-h-0 flex-col">
      <div className="flex items-center gap-2 px-4 pt-4 pb-3">
        <Link
          href="/loans"
          aria-label="Voltar para as trocas"
          className="-ml-2 flex size-11 items-center justify-center rounded-md lg:hidden"
        >
          <ArrowLeft className="size-6" aria-hidden />
        </Link>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">
          Conversas
        </h1>
      </div>
      {conversations.length === 0 ? (
        <div className="flex flex-col items-center gap-2 px-4 py-10 text-center text-ink-2">
          <MessageCircle className="size-8" aria-hidden />
          <p className="text-base">
            Nenhuma conversa ainda. Abra uma pelo botão “Conversar” de um item.
          </p>
        </div>
      ) : (
        <ul className="min-h-0 flex-1 overflow-y-auto">
          {conversations.map((conversation) => {
            const other =
              conversation.participants.find((person) => person.id !== meId) ??
              conversation.participants[0]
            const loanId = loanByConversation[conversation.id]
            const href = loanId
              ? `/loans/${loanId}`
              : `/chat/${conversation.id}`
            const last = conversation.last_message
            return (
              <li key={conversation.id}>
                <Link
                  href={href}
                  aria-current={
                    selected === conversation.id ? "page" : undefined
                  }
                  className={cn(
                    "flex gap-3 border-t border-line px-4 py-4",
                    selected === conversation.id
                      ? "bg-brand-tint"
                      : "hover:bg-muted-2"
                  )}
                >
                  {other ? <UserAvatar user={other} size="md" /> : null}
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-base font-bold text-ink">
                        {other?.first_name || other?.username}
                      </span>
                      <span className="shrink-0 text-xs text-ink-3">
                        {formatRelative(
                          last?.created_at ?? conversation.updated_at
                        )}
                      </span>
                    </span>
                    {conversation.item_name ? (
                      <span className="truncate text-sm text-ink-2">
                        {conversation.item_name}
                        {loanId ? " · troca" : ""}
                      </span>
                    ) : null}
                    <span className="truncate text-sm text-ink-3">
                      {last?.content ?? "Conversa iniciada"}
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
