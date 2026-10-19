import { Plus } from "lucide-react"
import Link from "next/link"

import { BellMenu } from "@/components/shell/bell-menu"
import { NavLinks } from "@/components/shell/nav-links"
import { UserMenu } from "@/components/shell/user-menu"
import { Wordmark } from "@/components/trocai/wordmark"
import { Button } from "@/components/ui/button"
import type { HeaderUser } from "@/lib/api"

// Cabeçalho só do desktop; no celular cada tela traz o próprio topo.
export function AppHeader({ user }: { user: HeaderUser | null }) {
  return (
    <header className="sticky top-0 z-30 hidden border-b border-line bg-paper lg:block">
      <div className="mx-auto flex h-18 max-w-295 items-center gap-2 px-6">
        <Link
          href="/"
          className="mr-6 flex h-12 items-center"
          aria-label="Trocai, início"
        >
          <Wordmark />
        </Link>
        <NavLinks />
        <div className="ml-auto flex items-center gap-2">
          <Button asChild>
            <Link href="/items/new">
              <Plus aria-hidden />
              Emprestar um item
            </Link>
          </Button>
          {user ? (
            <>
              <BellMenu />
              <UserMenu user={user} />
            </>
          ) : (
            <Button asChild variant="secondary">
              <Link href="/login">Entrar</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  )
}
