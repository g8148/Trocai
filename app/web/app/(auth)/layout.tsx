import { HelpCircle, MapPin, ShieldCheck, Star } from "lucide-react"
import Link from "next/link"

import { Wordmark } from "@/components/trocai/wordmark"
import { cn } from "@/lib/utils"

const TAGS = [
  { name: "Furadeira", dist: "800 m", tilt: "-rotate-3" },
  { name: "Escada", dist: "1,4 km", tilt: "rotate-2" },
  { name: "Cortador de grama", dist: "2 km", tilt: "-rotate-1" },
]

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-svh flex-col gap-5 dots px-5 py-6 lg:px-20 lg:py-7">
      <header className="flex items-center justify-between">
        <Link
          href="/sobre"
          className="flex h-12 items-center"
          aria-label="Trocai, sobre"
        >
          <Wordmark size="lg" />
        </Link>
        <Link
          href="/sobre"
          className="hidden min-h-11 items-center gap-2 px-3 text-base font-semibold text-ink lg:flex"
        >
          <HelpCircle className="size-5" aria-hidden />
          Como funciona
        </Link>
      </header>
      <div className="flex flex-1 flex-col gap-6 lg:grid lg:grid-cols-12 lg:items-center lg:gap-8">
        <section className="flex flex-col gap-6 lg:col-span-6">
          <h1 className="text-4xl leading-none font-extrabold tracking-tight text-ink lg:text-5xl">
            Pegou. Usou.
            <br />
            <span className="text-brand">Devolveu.</span>
          </h1>
          <p className="hidden max-w-md text-lg text-login-ink lg:block">
            Peça emprestado o que você precisa a quem mora perto de você, e
            empreste o que fica parado na sua garagem.
          </p>
          <div aria-hidden className="hidden gap-3 lg:flex">
            {TAGS.map((tag) => (
              <span
                key={tag.name}
                className={cn(
                  "flex items-center gap-2.5 rounded-md bg-paper py-2.5 pr-4 pl-3 shadow-overlay",
                  tag.tilt
                )}
              >
                <span className="size-2.5 rounded-full bg-login-bg shadow-inner" />
                <span className="flex flex-col">
                  <span className="text-base font-bold text-ink">
                    {tag.name}
                  </span>
                  <span className="flex items-center gap-1 text-sm font-semibold text-brand">
                    <MapPin className="size-3.5" />
                    {tag.dist}
                  </span>
                </span>
              </span>
            ))}
          </div>
          <ul className="hidden gap-7 text-base text-login-ink lg:flex">
            <li className="flex items-center gap-2">
              <ShieldCheck className="size-5 text-brand" aria-hidden />
              Seu endereço não aparece
            </li>
            <li className="flex items-center gap-2">
              <Star className="size-5 text-brand" aria-hidden />
              Avaliação dos dois lados
            </li>
          </ul>
        </section>
        <div className="flex justify-center lg:col-span-6">{children}</div>
      </div>
    </div>
  )
}
