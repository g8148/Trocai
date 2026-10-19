"use client"

import { AlertTriangle, Camera, Loader2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useRef, useState } from "react"
import { toast } from "sonner"

import { RADIUS_OPTIONS } from "@/components/home/radius-picker"
import { UserAvatar } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  changePasswordAction,
  updateProfileAction,
  uploadAvatarAction,
} from "@/lib/app-actions"
import { useAction } from "@/lib/use-action"
import { cn } from "@/lib/utils"

type Errors = Record<string, string | undefined>

// Resultado de action com erros por campo: os campos conhecidos ficam sob o
// input e o toast só aparece para o que não tem campo.
function splitErrors(
  result: { ok: boolean; error?: string; fieldErrors?: Record<string, string> },
  known: string[]
) {
  const fields = result.fieldErrors ?? {}
  const mine = Object.fromEntries(
    known.filter((key) => fields[key]).map((key) => [key, fields[key]])
  )
  const hasField = Object.keys(mine).length > 0
  return {
    fields: mine,
    toastError: hasField ? "Confira os campos marcados." : result.error,
  }
}

function maskCep(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 8)
  return digits.length <= 5
    ? digits
    : `${digits.slice(0, 5)}-${digits.slice(5)}`
}

export function EditProfileForm({
  user,
}: {
  user: {
    id: string
    first_name: string
    last_name: string
    username: string
    email: string
    phone: string
    avatar: string | null
  }
}) {
  const router = useRouter()
  const [values, setValues] = useState(user)
  const [errors, setErrors] = useState<Errors>({})
  const [avatar, setAvatar] = useState(user.avatar)
  const [uploading, setUploading] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const set =
    (key: keyof typeof values) =>
    (event: React.ChangeEvent<HTMLInputElement>) =>
      setValues((current) => ({ ...current, [key]: event.target.value }))

  const known = ["first_name", "last_name", "username", "email", "phone"]
  const save = useAction(
    async () => {
      const result = await updateProfileAction({
        first_name: values.first_name.trim(),
        last_name: values.last_name.trim(),
        username: values.username.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
      })
      if (result.ok) return result
      const { fields, toastError } = splitErrors(result, known)
      setErrors(fields)
      return { ok: false, error: toastError }
    },
    { success: "Perfil salvo", onSuccess: () => router.push("/account") }
  )

  async function changeAvatar(file: File | undefined) {
    if (!file) return
    setUploading(true)
    const body = new FormData()
    body.append("avatar", file)
    const result = await uploadAvatarAction(body)
    setUploading(false)
    if (result.ok) {
      setAvatar(result.user.avatar)
      toast.success("Foto atualizada")
      router.refresh()
    } else {
      toast.error(result.error)
    }
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault()
        if (!values.first_name.trim())
          return setErrors({ first_name: "Informe seu nome." })
        void save.run()
      }}
    >
      <div className="flex items-center gap-4">
        <UserAvatar
          user={{ id: user.id, first_name: values.first_name, avatar }}
          size="lg"
        />
        <Button
          type="button"
          variant="secondary"
          onClick={() => fileInput.current?.click()}
          pending={uploading}
          pendingLabel="Enviando..."
        >
          <Camera aria-hidden />
          Trocar foto
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => {
            void changeAvatar(event.target.files?.[0])
            event.target.value = ""
          }}
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Nome" error={errors.first_name}>
          <Input
            value={values.first_name}
            onChange={set("first_name")}
            autoComplete="given-name"
          />
        </Field>
        <Field label="Sobrenome" error={errors.last_name}>
          <Input
            value={values.last_name}
            onChange={set("last_name")}
            autoComplete="family-name"
          />
        </Field>
      </div>
      <Field label="Telefone" error={errors.phone}>
        <Input
          value={values.phone}
          onChange={set("phone")}
          type="tel"
          autoComplete="tel"
          placeholder="(49) 99999-9999"
        />
      </Field>
      <Field label="E-mail" error={errors.email}>
        <Input
          value={values.email}
          onChange={set("email")}
          type="email"
          autoComplete="email"
        />
      </Field>
      <Field label="Nome de usuário" error={errors.username}>
        <Input
          value={values.username}
          onChange={set("username")}
          autoComplete="username"
        />
      </Field>
      <Button
        type="submit"
        size="lg"
        pending={save.pending}
        pendingLabel="Salvando..."
      >
        Salvar
      </Button>
    </form>
  )
}

export function AddressForm({
  initial,
  geocodingFailed,
}: {
  initial: {
    zip_code: string
    street: string
    neighborhood: string
    city: string
    state: string
    search_radius_km: number
  }
  geocodingFailed: boolean
}) {
  const router = useRouter()
  const [values, setValues] = useState({
    ...initial,
    zip_code: maskCep(initial.zip_code),
  })
  const [errors, setErrors] = useState<Errors>({})
  const [lookingUp, setLookingUp] = useState(false)
  const set =
    (key: keyof typeof values) =>
    (event: React.ChangeEvent<HTMLInputElement>) =>
      setValues((current) => ({ ...current, [key]: event.target.value }))

  async function lookupCep(cep: string) {
    const digits = cep.replace(/\D/g, "")
    if (digits.length !== 8) return
    setLookingUp(true)
    try {
      const response = await fetch(`https://viacep.com.br/ws/${digits}/json/`)
      const data = await response.json()
      if (!data?.erro) {
        setValues((current) => ({
          ...current,
          street: data.logradouro || current.street,
          neighborhood: data.bairro || current.neighborhood,
          city: data.localidade || current.city,
          state: data.uf || current.state,
        }))
      }
    } catch {
      // Conveniência: sem resposta, a pessoa preenche à mão.
    } finally {
      setLookingUp(false)
    }
  }

  const known = [
    "zip_code",
    "street",
    "neighborhood",
    "city",
    "state",
    "search_radius_km",
  ]
  const save = useAction(
    async () => {
      const result = await updateProfileAction({
        zip_code: values.zip_code,
        street: values.street.trim(),
        neighborhood: values.neighborhood.trim(),
        city: values.city.trim(),
        state: values.state.trim().toUpperCase(),
        search_radius_km: values.search_radius_km,
      })
      if (result.ok) return result
      const { fields, toastError } = splitErrors(result, known)
      setErrors(fields)
      return { ok: false, error: toastError }
    },
    { success: "Endereço salvo", onSuccess: () => router.push("/account") }
  )

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault()
        const found: Errors = {}
        if (!values.city.trim()) found.city = "Informe a cidade."
        if (!values.state.trim()) found.state = "Informe o estado."
        if (Object.keys(found).length) return setErrors(found)
        void save.run()
      }}
    >
      {geocodingFailed ? (
        <p className="flex gap-2 rounded-md bg-warn-soft p-3 text-sm text-warn">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          Não conseguimos localizar seu endereço. Revise os campos e salve de
          novo.
        </p>
      ) : null}
      <Field
        label="CEP"
        error={errors.zip_code}
        hint={lookingUp ? "Buscando endereço..." : undefined}
      >
        <Input
          value={values.zip_code}
          inputMode="numeric"
          autoComplete="postal-code"
          onChange={(event) => {
            const zip = maskCep(event.target.value)
            setValues((current) => ({ ...current, zip_code: zip }))
            void lookupCep(zip)
          }}
        />
      </Field>
      <Field label="Rua e número" error={errors.street}>
        <Input
          value={values.street}
          onChange={set("street")}
          autoComplete="street-address"
        />
      </Field>
      <Field label="Bairro" error={errors.neighborhood}>
        <Input value={values.neighborhood} onChange={set("neighborhood")} />
      </Field>
      <div className="grid grid-cols-[1fr_6rem] gap-3">
        <Field label="Cidade" error={errors.city}>
          <Input
            value={values.city}
            onChange={set("city")}
            autoComplete="address-level2"
          />
        </Field>
        <Field label="UF" error={errors.state}>
          <Input
            value={values.state}
            onChange={set("state")}
            maxLength={2}
            autoComplete="address-level1"
          />
        </Field>
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-base font-semibold text-ink">
          Mostrar itens até
        </legend>
        <div role="radiogroup" className="flex gap-2">
          {RADIUS_OPTIONS.map((radius) => {
            const active = values.search_radius_km === radius
            return (
              <button
                key={radius}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() =>
                  setValues((current) => ({
                    ...current,
                    search_radius_km: radius,
                  }))
                }
                className={cn(
                  "h-12 flex-1 rounded-full border text-base",
                  active
                    ? "border-brand bg-brand-soft font-bold text-brand"
                    : "border-field-border bg-paper text-ink"
                )}
              >
                {radius} km
              </button>
            )
          })}
        </div>
      </fieldset>
      <Button
        type="submit"
        size="lg"
        pending={save.pending}
        pendingLabel="Salvando..."
      >
        {lookingUp ? <Loader2 className="animate-spin" aria-hidden /> : null}
        Salvar endereço
      </Button>
    </form>
  )
}

export function PasswordForm() {
  const router = useRouter()
  const [values, setValues] = useState({
    old_password: "",
    new_password1: "",
    new_password2: "",
  })
  const [errors, setErrors] = useState<Errors>({})
  const set =
    (key: keyof typeof values) =>
    (event: React.ChangeEvent<HTMLInputElement>) =>
      setValues((current) => ({ ...current, [key]: event.target.value }))

  const save = useAction(
    async () => {
      const result = await changePasswordAction(values)
      if (result.ok) return result
      const { fields, toastError } = splitErrors(result, Object.keys(values))
      setErrors(fields)
      return { ok: false, error: toastError }
    },
    { success: "Senha alterada", onSuccess: () => router.push("/account") }
  )

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault()
        const found: Errors = {}
        if (!values.old_password) found.old_password = "Informe a senha atual."
        if (values.new_password1.length < 8)
          found.new_password1 =
            "A nova senha precisa de pelo menos 8 caracteres."
        if (values.new_password1 !== values.new_password2)
          found.new_password2 = "As senhas não são iguais."
        if (Object.keys(found).length) return setErrors(found)
        void save.run()
      }}
    >
      <Field label="Senha atual" error={errors.old_password}>
        <Input
          type="password"
          value={values.old_password}
          onChange={set("old_password")}
          autoComplete="current-password"
        />
      </Field>
      <Field label="Nova senha" error={errors.new_password1}>
        <Input
          type="password"
          value={values.new_password1}
          onChange={set("new_password1")}
          autoComplete="new-password"
        />
      </Field>
      <Field label="Repita a nova senha" error={errors.new_password2}>
        <Input
          type="password"
          value={values.new_password2}
          onChange={set("new_password2")}
          autoComplete="new-password"
        />
      </Field>
      <Button
        type="submit"
        size="lg"
        pending={save.pending}
        pendingLabel="Salvando..."
      >
        Trocar senha
      </Button>
    </form>
  )
}
