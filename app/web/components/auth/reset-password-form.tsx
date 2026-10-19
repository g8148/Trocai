"use client"

import { Lock } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { confirmPasswordResetAction } from "@/lib/app-actions"
import { Ficha, FichaField, fichaInput } from "./ficha"

export function ResetPasswordForm({
  uid,
  token,
}: {
  uid: string
  token: string
}) {
  const router = useRouter()
  const [password1, setPassword1] = useState("")
  const [password2, setPassword2] = useState("")
  const [errors, setErrors] = useState<Record<string, string | undefined>>({})
  const [linkError, setLinkError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const found: Record<string, string> = {}
    if (password1.length < 8)
      found.new_password1 = "Use pelo menos 8 caracteres."
    if (password1 !== password2)
      found.new_password2 = "As senhas não são iguais."
    if (Object.keys(found).length) return setErrors(found)
    setPending(true)
    setErrors({})
    const result = await confirmPasswordResetAction({
      uid,
      token,
      new_password1: password1,
      new_password2: password2,
    })
    setPending(false)
    if (result.ok) {
      toast.success("Senha alterada. Entre com a nova senha.")
      router.push("/login")
      return
    }
    const fields = result.fieldErrors ?? {}
    if (fields.token || fields.uid) {
      setLinkError("Este link não vale mais. Peça outro para trocar a senha.")
    } else if (fields.new_password1 || fields.new_password2) {
      setErrors({
        new_password1: fields.new_password1,
        new_password2: fields.new_password2,
      })
    } else {
      setLinkError(result.error ?? "Não foi possível trocar a senha.")
    }
  }

  return (
    <Ficha label="NOVA SENHA">
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <FichaField
          label="Nova senha"
          icon={Lock}
          htmlFor="new_password1"
          error={errors.new_password1}
        >
          <input
            id="new_password1"
            type="password"
            autoComplete="new-password"
            value={password1}
            onChange={(event) => setPassword1(event.target.value)}
            className={fichaInput}
          />
        </FichaField>
        <FichaField
          label="Repita a nova senha"
          icon={Lock}
          htmlFor="new_password2"
          error={errors.new_password2}
        >
          <input
            id="new_password2"
            type="password"
            autoComplete="new-password"
            value={password2}
            onChange={(event) => setPassword2(event.target.value)}
            className={fichaInput}
          />
        </FichaField>
        {linkError ? (
          <div
            role="alert"
            className="flex flex-col gap-1 rounded-md bg-danger-soft px-3 py-2 text-sm text-danger"
          >
            {linkError}
            <Link href="/forgot-password" className="font-semibold underline">
              Pedir outro link
            </Link>
          </div>
        ) : null}
        <Button
          type="submit"
          size="lg"
          pending={pending}
          pendingLabel="Salvando..."
        >
          Salvar nova senha
        </Button>
      </form>
    </Ficha>
  )
}
