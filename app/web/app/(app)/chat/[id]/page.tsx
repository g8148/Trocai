import { ArrowLeft, Flag, MoreVertical, Package } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"

import { ChatThread } from "@/components/chat/chat-thread"
import { ViewportFrame } from "@/components/chat/viewport-frame"
import { itemCover } from "@/components/trocai/item-card"
import { UserAvatar } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { getConversation, getItem, getMe, getMessages } from "@/lib/api"

export default async function ConversationPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const [me, conversation] = await Promise.all([getMe(), getConversation(id)])
  if (!conversation) notFound()
  const [messages, item] = await Promise.all([
    getMessages(id),
    conversation.item
      ? getItem(conversation.item).catch(() => null)
      : Promise.resolve(null),
  ])
  const other =
    conversation.participants.find((person) => person.id !== me?.id) ??
    conversation.participants[0]
  const cover = item ? itemCover(item) : null
  const isMine = item?.owner.id === me?.id

  return (
    <ViewportFrame className="flex h-(--app-height,100svh) flex-col lg:h-full">
      <header className="flex items-center gap-2 border-b border-line px-2 py-2 lg:px-6 lg:py-3">
        <Link
          href="/chat"
          aria-label="Voltar"
          className="flex size-11 shrink-0 items-center justify-center rounded-md lg:hidden"
        >
          <ArrowLeft className="size-6" aria-hidden />
        </Link>
        {other ? <UserAvatar user={other} size="md" /> : null}
        <div className="flex min-w-0 flex-1 flex-col">
          {other ? (
            <Link
              href={`/users/${other.id}`}
              className="truncate text-lg font-bold text-ink hover:text-brand"
            >
              {other.first_name || "Vizinho"}
            </Link>
          ) : null}
          {conversation.item_name ? (
            <span className="truncate text-sm text-ink-2">
              Sobre: {conversation.item_name}
            </span>
          ) : null}
        </div>
        {other ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Mais opções">
                <MoreVertical aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52 p-2">
              <DropdownMenuItem asChild>
                <Link href={`/reports/new?user=${other.id}`}>
                  <Flag aria-hidden />
                  Denunciar
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </header>
      {item ? (
        <div className="flex items-center gap-3 border-b border-line bg-muted-2 px-4 py-3 lg:px-6">
          <span className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-muted">
            {cover ? (
              <Image
                src={cover}
                alt=""
                fill
                sizes="48px"
                className="object-cover"
                unoptimized
              />
            ) : (
              <Package className="size-6 text-ink-3" aria-hidden />
            )}
          </span>
          <span className="min-w-0 flex-1 truncate text-base font-semibold text-ink">
            {item.name}
          </span>
          {!isMine ? (
            <Button asChild size="sm">
              <Link href={`/items/${item.id}`}>Pedir emprestado</Link>
            </Button>
          ) : null}
        </div>
      ) : null}
      <ChatThread
        conversationId={id}
        initialMessages={messages}
        meId={me?.id ?? null}
        className="bg-paper"
      />
    </ViewportFrame>
  )
}
