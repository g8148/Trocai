"use client"

import { ArrowLeftRight, Bell, House, Plus, UserRound } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { cn } from "@/lib/utils"
import { useBadgeCounts } from "./badges-context"
import { isActivePath } from "./nav-links"

// Rotas de fluxo focado: no celular a barra sai para dar espaço ao conteúdo.
const FOCUSED = [
  // O item tem a própria barra fixa com "Escolher datas e pedir".
  /^\/items\/[^/]+$/,
  /^\/items\/new$/,
  /^\/items\/[^/]+\/edit$/,
  /^\/loans\/[^/]+$/,
  /^\/chat\/[^/]+$/,
]

export function isFocusedRoute(pathname: string) {
  return FOCUSED.some((pattern) => pattern.test(pathname))
}

function Count({ count }: { count: number }) {
  if (count <= 0) return null
  return (
    <span className="absolute -top-1 left-1/2 ml-1 min-w-5 rounded-full bg-badge px-1.5 text-center text-xs leading-5 font-bold text-paper">
      {count > 99 ? "99+" : count}
    </span>
  )
}

export function BottomNav() {
  const pathname = usePathname()
  const { notifications_unread, loans_action_needed } = useBadgeCounts()
  if (isFocusedRoute(pathname)) return null

  const items = [
    { href: "/", label: "Início", icon: House, count: 0 },
    {
      href: "/loans",
      label: "Trocas",
      icon: ArrowLeftRight,
      count: loans_action_needed,
    },
    null,
    {
      href: "/notifications",
      label: "Avisos",
      icon: Bell,
      count: notifications_unread,
    },
    { href: "/account", label: "Perfil", icon: UserRound, count: 0 },
  ]

  return (
    <>
      <div aria-hidden className="h-bottom-nav lg:hidden" />
      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="mx-auto flex h-18 max-w-lg items-stretch justify-around px-2">
          {items.map((item) => {
            if (!item) {
              return (
                <li key="new" className="flex items-center">
                  <Link
                    href="/items/new"
                    aria-label="Emprestar um item"
                    className="-mt-4 flex size-14 items-center justify-center rounded-xl bg-brand text-paper shadow-overlay"
                  >
                    <Plus className="size-7" aria-hidden />
                  </Link>
                </li>
              )
            }
            const { href, label, icon: Icon, count } = item
            const active = isActivePath(pathname, href)
            return (
              <li key={href} className="flex flex-1">
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  aria-label={
                    count > 0 ? `${label}, ${count} novos` : undefined
                  }
                  className={cn(
                    "flex flex-1 flex-col items-center justify-center gap-1 text-xs",
                    active ? "font-bold text-brand" : "font-medium text-ink-2"
                  )}
                >
                  <span className="relative">
                    <Icon className="size-6" aria-hidden />
                    <Count count={count} />
                  </span>
                  {label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    </>
  )
}
