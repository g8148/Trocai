import { IdCard } from "lucide-react"

import { cn } from "@/lib/utils"

// "Ficha do vizinho": cartão de papel com furo, rótulo datilografado e,
// opcionalmente, um canhoto picotado no rodapé.
export function Ficha({
  children,
  stub,
  label = "FICHA DO VIZINHO",
  className,
}: {
  children: React.ReactNode
  stub?: React.ReactNode
  label?: string
  className?: string
}) {
  return (
    <div
      className={cn(
        "relative w-full max-w-120 drop-shadow-xl lg:-rotate-1",
        className
      )}
    >
      <div className="relative rounded-t-sm bg-login-card">
        <span
          aria-hidden
          className="absolute top-4 left-1/2 size-4 -translate-x-1/2 rounded-full bg-login-bg shadow-inner"
        />
        <div className="flex items-end justify-between border-b-2 border-brand px-6 pt-10 pb-3 font-mono text-xs font-semibold tracking-widest text-brand lg:px-8 lg:text-sm">
          <span>{label}</span>
          <IdCard className="size-5" aria-hidden />
        </div>
        <div className="px-6 pt-2 pb-6 lg:px-8 lg:pb-7">{children}</div>
        {stub ? null : <div className="h-2 rounded-b-sm" />}
      </div>
      {stub ? (
        <>
          <div
            aria-hidden
            className="relative mx-3 border-t-2 border-dashed border-login-line"
          />
          <span
            aria-hidden
            className="absolute bottom-16 -left-2.5 size-5 rounded-full bg-login-bg lg:bottom-19"
          />
          <span
            aria-hidden
            className="absolute -right-2.5 bottom-16 size-5 rounded-full bg-login-bg lg:bottom-19"
          />
          <div className="flex min-h-18 items-center justify-between gap-3 rounded-b-sm bg-login-card px-6 py-3 lg:min-h-22 lg:px-8">
            {stub}
          </div>
        </>
      ) : null}
    </div>
  )
}

export function FichaField({
  label,
  icon: Icon,
  error,
  children,
  htmlFor,
}: {
  label: string
  icon?: typeof IdCard
  error?: string | null
  children: React.ReactNode
  htmlFor: string
}) {
  return (
    <div className="flex flex-col gap-1 border-b border-login-line pt-4 pb-2">
      <label
        htmlFor={htmlFor}
        className="flex items-center gap-2 text-base font-bold text-login-ink"
      >
        {Icon ? <Icon className="size-4" aria-hidden /> : null}
        {label}
      </label>
      {children}
      {error ? (
        <p
          id={`${htmlFor}-error`}
          role="alert"
          className="text-sm font-medium text-danger"
        >
          {error}
        </p>
      ) : null}
    </div>
  )
}

export const fichaInput =
  "w-full bg-transparent py-1 text-xl text-ink outline-none placeholder:text-ink-3 focus-visible:outline-none"
