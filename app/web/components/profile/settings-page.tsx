import { ArrowLeft } from "lucide-react"
import Link from "next/link"

// Moldura das páginas de ajuste: voltar para o perfil e título.
export function SettingsPage({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: React.ReactNode
}) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 py-4 lg:px-0 lg:py-10">
      <div className="flex flex-col gap-2">
        <Link
          href="/account"
          className="-ml-2 flex min-h-11 w-fit items-center gap-1.5 px-2 text-base font-semibold text-brand"
        >
          <ArrowLeft className="size-5" aria-hidden />
          Perfil
        </Link>
        <h1 className="text-3xl font-extrabold tracking-tight text-ink">
          {title}
        </h1>
        {description ? (
          <p className="text-base text-ink-2">{description}</p>
        ) : null}
      </div>
      {children}
    </div>
  )
}
