"use client"

import {
  ChevronRight,
  KeyRound,
  LogOut,
  MapPin,
  Moon,
  UserRound,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { LogoutDialog } from "@/components/shell/user-menu"
import { Switch } from "@/components/ui/switch"
import { updateUserStatusAction } from "@/lib/app-actions"
import { useAction } from "@/lib/use-action"

const ROW =
  "flex min-h-14 items-center gap-3 border-b border-line px-1 text-base text-ink"

export function SettingsList({
  radius,
  status,
}: {
  radius: number
  status: "available" | "away" | "blocked"
}) {
  const router = useRouter()
  const [away, setAway] = useState(status === "away")
  const [confirming, setConfirming] = useState(false)
  const toggle = useAction(
    async (next: boolean) => {
      setAway(next)
      const result = await updateUserStatusAction(next ? "away" : "available")
      if (!result.ok) setAway(!next)
      return result
    },
    { onSuccess: () => router.refresh() }
  )

  return (
    <nav aria-label="Ajustes" className="flex flex-col border-t border-line">
      <Link href="/account/editar" className={ROW}>
        <UserRound className="size-5 text-ink-2" aria-hidden />
        <span className="flex-1">Editar perfil</span>
        <ChevronRight className="size-5 text-ink-3" aria-hidden />
      </Link>
      <Link href="/account/endereco" className={ROW}>
        <MapPin className="size-5 text-ink-2" aria-hidden />
        <span className="flex-1">Endereço e distância de busca</span>
        <span className="text-sm text-ink-2">{radius} km</span>
        <ChevronRight className="size-5 text-ink-3" aria-hidden />
      </Link>
      <Link href="/account/seguranca" className={ROW}>
        <KeyRound className="size-5 text-ink-2" aria-hidden />
        <span className="flex-1">Senha e segurança</span>
        <ChevronRight className="size-5 text-ink-3" aria-hidden />
      </Link>
      {status !== "blocked" ? (
        <label className={ROW}>
          <Moon className="size-5 text-ink-2" aria-hidden />
          <span className="flex flex-1 flex-col">
            <span>Estou ausente</span>
            <span className="text-sm text-ink-2">
              {away
                ? "Seus itens aparecem, mas você avisa que vai demorar."
                : "Você está disponível para pedidos."}
            </span>
          </span>
          <Switch
            checked={away}
            disabled={toggle.pending}
            onCheckedChange={(next) => void toggle.run(next)}
          />
        </label>
      ) : null}
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className={`${ROW} text-danger`}
      >
        <LogOut className="size-5" aria-hidden />
        Sair
      </button>
      <LogoutDialog open={confirming} onOpenChange={setConfirming} />
    </nav>
  )
}
