import Link from "next/link"

import { Wordmark } from "@/components/trocai/wordmark"
import { cn } from "@/lib/utils"

export function Footer({ className }: { className?: string }) {
  return (
    <footer
      className={cn("mt-16 w-full border-t border-line bg-paper", className)}
    >
      <div className="mx-auto flex max-w-295 flex-col gap-4 px-4 py-8 text-sm text-ink-2 lg:flex-row lg:items-center lg:justify-between lg:px-6">
        <div className="flex flex-col gap-1">
          <Wordmark />
          <p>Empreste e pegue emprestado com quem mora perto.</p>
        </div>
        <nav
          aria-label="Institucional"
          className="flex flex-wrap items-center gap-x-6 gap-y-2"
        >
          {[
            ["/sobre", "Sobre"],
            ["/contato", "Contato"],
            ["/termos", "Termos de uso"],
            ["/privacidade", "Privacidade"],
          ].map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className="flex min-h-11 items-center hover:text-ink"
            >
              {label}
            </Link>
          ))}
        </nav>
        <p>© 2026 Trocai</p>
      </div>
    </footer>
  )
}
