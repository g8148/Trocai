"use client"

import { ArrowLeft, Mail, MailCheck } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { requestPasswordResetAction } from "@/lib/app-actions"
import { Ficha, FichaField, fichaInput } from "./ficha"

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [sent, setSent] = useState(false)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Informe o e-mail da sua conta.")
      return
    }
    setPending(true)
    setError(null)
    await requestPasswordResetAction(email.trim())
    setPending(false)
    setSent(true)
  }

  return (
    <Ficha label="NOVA SENHA">
      {sent ? (
        <div className="flex flex-col gap-4 pt-4" role="status">
          <MailCheck className="size-10 text-brand" aria-hidden />
          <p className="text-xl font-bold text-ink">Confira seu e-mail</p>
          <p className="text-base text-ink-2">
            Se existir uma conta com {email.trim()}, mandamos um link para criar
            uma senha nova.
          </p>
          <Button asChild variant="secondary" size="lg">
            <Link href="/login">Voltar para entrar</Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <FichaField
            label="E-mail da conta"
            icon={Mail}
            htmlFor="email"
            error={error}
          >
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="seu@email.com"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "email-error" : undefined}
              className={fichaInput}
            />
          </FichaField>
          <p className="text-base text-ink-2">
            Vamos mandar um link para você criar uma senha nova.
          </p>
          <Button
            type="submit"
            size="lg"
            pending={pending}
            pendingLabel="Enviando..."
          >
            Enviar link
          </Button>
          <Link
            href="/login"
            className="flex min-h-11 items-center gap-1.5 self-start text-base font-semibold text-brand"
          >
            <ArrowLeft className="size-5" aria-hidden />
            Voltar para entrar
          </Link>
        </form>
      )}
    </Ficha>
  )
}
