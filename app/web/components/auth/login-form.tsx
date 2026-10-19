"use client"

import { ArrowRight, Check, Eye, EyeOff, Lock, Mail } from "lucide-react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { loginAction } from "@/lib/auth-actions"
import { cn } from "@/lib/utils"
import { Ficha, FichaField, fichaInput } from "./ficha"

export function LoginForm() {
  const router = useRouter()
  const next = useSearchParams().get("next")
  const [login, setLogin] = useState("")
  const [password, setPassword] = useState("")
  const [show, setShow] = useState(false)
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (pending) return
    if (!login.trim() || !password) {
      setError("Informe e-mail e senha para entrar.")
      return
    }
    setPending(true)
    setError(null)
    const result = await loginAction({ login, password, remember })
    if (result.error) {
      setPending(false)
      setError(result.error)
      return
    }
    // Só caminhos internos: evita redirecionar para outro site.
    router.push(next?.startsWith("/") && !next.startsWith("//") ? next : "/")
    router.refresh()
  }

  return (
    <Ficha
      stub={
        <>
          <span className="flex flex-col">
            <span className="text-base font-bold text-ink">
              Primeira vez aqui?
            </span>
            <span className="hidden text-sm text-ink-2 lg:block">
              Leva menos de 2 minutos.
            </span>
          </span>
          <Button
            asChild
            variant="secondary"
            className="bg-brand-soft text-brand hover:bg-brand-tint"
          >
            <Link href="/register">Criar conta</Link>
          </Button>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="flex flex-col">
        <FichaField label="E-mail ou usuário" icon={Mail} htmlFor="email">
          <input
            id="email"
            type="text"
            inputMode="email"
            autoComplete="username"
            value={login}
            onChange={(event) => setLogin(event.target.value)}
            placeholder="seu@email.com"
            className={fichaInput}
          />
        </FichaField>
        <FichaField label="Senha" icon={Lock} htmlFor="password">
          <span className="flex items-center">
            <input
              id="password"
              type={show ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={fichaInput}
            />
            <button
              type="button"
              onClick={() => setShow((value) => !value)}
              aria-label={show ? "Esconder senha" : "Mostrar senha"}
              className="flex size-11 shrink-0 items-center justify-center rounded-md text-ink-2 hover:bg-muted"
            >
              {show ? (
                <EyeOff className="size-5" aria-hidden />
              ) : (
                <Eye className="size-5" aria-hidden />
              )}
            </button>
          </span>
        </FichaField>
        <div className="flex flex-wrap items-center justify-between gap-2 py-3">
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-base text-login-ink">
            <input
              type="checkbox"
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
              className="peer sr-only"
            />
            <span
              aria-hidden
              className={cn(
                "flex size-6 items-center justify-center rounded-sm border peer-focus-visible:outline-2 peer-focus-visible:outline-brand",
                remember
                  ? "border-brand bg-brand text-paper"
                  : "border-field-border bg-paper"
              )}
            >
              {remember ? <Check className="size-4" /> : null}
            </span>
            Continuar conectado
          </label>
          <Link
            href="/forgot-password"
            className="flex min-h-11 items-center text-base font-semibold text-brand hover:underline"
          >
            Esqueci minha senha
          </Link>
        </div>
        {error ? (
          <p
            role="alert"
            className="mb-3 rounded-md bg-danger-soft px-3 py-2 text-sm text-danger"
          >
            {error}
          </p>
        ) : null}
        <Button
          type="submit"
          size="lg"
          pending={pending}
          pendingLabel="Entrando..."
        >
          Entrar
          <ArrowRight aria-hidden />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="mt-2"
          disabled
          aria-describedby="google-soon"
        >
          Entrar com Google
          <span id="google-soon" className="text-sm font-normal text-ink-2">
            (em breve)
          </span>
        </Button>
      </form>
    </Ficha>
  )
}
