import Link from "next/link"

import { Footer } from "@/components/footer"
import { Wordmark } from "@/components/trocai/wordmark"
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
      <header className="border-b border-line bg-paper">
        <div className="mx-auto flex h-16 max-w-295 items-center justify-between px-4 lg:h-18 lg:px-6">
          <Link
            href="/"
            className="flex h-12 items-center"
            aria-label="Trocai, início"
          >
            <Wordmark />
          </Link>
          <Button asChild variant="secondary">
            <Link href="/login">Entrar</Link>
          </Button>
        </div>
      </header>
      <main className="mx-auto w-full max-w-295 flex-1 lg:px-6">
        {children}
      </main>
      <Footer />
    </div>
  )
}
