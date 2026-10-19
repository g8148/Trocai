import Link from "next/link"

import { AppLogo } from "@/components/app-logo"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"

// Páginas institucionais: não consultam a sessão, então o HTML delas nunca
// carrega dados de quem está logado.
export default function PublicLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="relative flex min-h-svh flex-col">
      <header className="border-b bg-background">
        <div className="mx-auto flex h-14 max-w-[1180px] items-center justify-between px-4 lg:h-16 lg:px-6">
          <Link href="/" className="shrink-0">
            <AppLogo className="h-9 lg:h-10" />
          </Link>
          <Button asChild size="sm">
            <Link href="/login">Entrar</Link>
          </Button>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1180px] flex-1 lg:px-6">
        {children}
      </main>
      <Footer />
    </div>
  )
}
