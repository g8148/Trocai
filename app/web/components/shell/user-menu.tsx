"use client"

import { ChevronDown, LogOut, UserRound } from "lucide-react"
import Link from "next/link"
import { useState, useTransition } from "react"

import { ConfirmDialog } from "@/components/trocai/confirm-dialog"
import { UserAvatar } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { HeaderUser } from "@/lib/api"
import { logoutAction } from "@/lib/auth-actions"

export function LogoutDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [pending, startTransition] = useTransition()
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Sair do Trocai?"
      description="Você vai precisar entrar de novo para ver suas trocas."
      confirmLabel="Sair"
      pendingLabel="Saindo..."
      pending={pending}
      onConfirm={() => startTransition(() => logoutAction())}
    />
  )
}

export function UserMenu({ user }: { user: HeaderUser }) {
  const [confirming, setConfirming] = useState(false)
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger className="flex h-12 items-center gap-2 rounded-md px-2 text-base font-semibold text-ink hover:bg-muted">
          <UserAvatar user={user} size="sm" />
          <span className="max-w-32 truncate">{user.first_name}</span>
          <ChevronDown className="size-4 text-ink-3" aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56 p-2">
          <DropdownMenuItem asChild>
            <Link href="/account">
              <UserRound aria-hidden />
              Perfil
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => setConfirming(true)}
          >
            <LogOut aria-hidden />
            Sair
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <LogoutDialog open={confirming} onOpenChange={setConfirming} />
    </>
  )
}
