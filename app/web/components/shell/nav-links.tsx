"use client"

import { ArrowLeftRight, House } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { cn } from "@/lib/utils"
import { useBadgeCounts } from "./badges-context"

export function isActivePath(pathname: string, href: string) {
  if (href === "/") return pathname === "/"
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function CountBadge({ count, label }: { count: number; label: string }) {
  if (count <= 0) return null
  return (
    <span className="min-w-6 rounded-full bg-badge px-2 py-0.5 text-center text-xs font-bold text-paper">
      {count > 99 ? "99+" : count}
      <span className="sr-only"> {label}</span>
    </span>
  )
}

export function NavLinks() {
  const pathname = usePathname()
  const { loans_action_needed } = useBadgeCounts()
  const links = [
    { href: "/", label: "Início", icon: House, count: 0 },
    {
      href: "/loans",
      label: "Minhas trocas",
      icon: ArrowLeftRight,
      count: loans_action_needed,
    },
  ]

  return (
    <nav aria-label="Principal" className="flex items-center gap-1">
      {links.map(({ href, label, icon: Icon, count }) => {
        const active = isActivePath(pathname, href)
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-12 items-center gap-2 rounded-md px-4 text-base transition-colors",
              active
                ? "bg-brand-soft font-bold text-brand"
                : "font-medium text-ink-2 hover:bg-muted hover:text-ink"
            )}
          >
            <Icon className="size-5" aria-hidden />
            {label}
            <CountBadge count={count} label="trocas pedem sua ação" />
          </Link>
        )
      })}
    </nav>
  )
}
