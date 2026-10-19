"use client"

import { ArrowLeft, Check, X } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import type { CategoryGroup, ItemSummary } from "@/lib/api"
import { createItemAction, updateItemAction } from "@/lib/app-actions"
import { useAction } from "@/lib/use-action"
import { cn } from "@/lib/utils"
import {
  CategoryField,
  ConditionChips,
  SegregationCards,
} from "./choice-fields"
import { ItemPreview } from "./item-preview"
import { PhotosField } from "./photos-field"
import {
  STEP_FIELDS,
  useItemForm,
  validate,
  type ItemFormErrors,
  type ItemFormValues,
} from "./use-item-form"

const ALL_FIELDS = STEP_FIELDS.flat()
const STEP_TITLES = ["O item", "Estado e uso", "Detalhes"]

function firstStepWithError(errors: ItemFormErrors) {
  const index = STEP_FIELDS.findIndex((fields) =>
    fields.some((field) => errors[field])
  )
  return index === -1 ? 2 : index
}

export function ItemForm({
  mode,
  itemId,
  categories,
  initial,
  owner,
}: {
  mode: "create" | "edit"
  itemId?: string
  categories: CategoryGroup[]
  initial: ItemFormValues
  owner: ItemSummary["owner"]
}) {
  const router = useRouter()
  const { values, errors, setErrors, set, updatePhotos } = useItemForm(initial)
  const [step, setStep] = useState(0)
  const back = mode === "edit" ? `/items/${itemId}` : "/"

  const save = useAction(
    async () => {
      const payload = {
        name: values.name.trim(),
        description: values.description.trim(),
        subcategory: values.subcategory,
        condition: values.condition,
        segregation: values.segregation,
        allow_reservation: values.allow_reservation,
        image_urls: values.photos.flatMap((photo) =>
          photo.url ? [photo.url] : []
        ),
      }
      const result =
        mode === "edit"
          ? await updateItemAction(itemId!, payload)
          : await createItemAction(payload)
      if (!result.ok) {
        const fields = (
          "fieldErrors" in result ? result.fieldErrors : {}
        ) as Record<string, string>
        const mapped: ItemFormErrors = {
          name: fields.name,
          description: fields.description,
          subcategory: fields.subcategory,
          condition: fields.condition,
          segregation: fields.segregation,
          photos: fields.image_urls,
        }
        if (Object.values(mapped).some(Boolean)) {
          setErrors(mapped)
          setStep(firstStepWithError(mapped))
          return { ok: false, error: "Confira os campos marcados." }
        }
        return result
      }
      const id = mode === "edit" ? itemId : (result as { id?: string }).id
      router.push(`/items/${id}`)
      return result
    },
    { success: mode === "edit" ? "Item atualizado" : "Item publicado" }
  )

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const found = validate(values, ALL_FIELDS)
    if (Object.keys(found).length) {
      setErrors(found)
      setStep(firstStepWithError(found))
      return
    }
    void save.run()
  }

  const next = () => {
    const found = validate(values, STEP_FIELDS[step])
    if (Object.keys(found).length) return setErrors(found)
    setStep((current) => Math.min(current + 1, 2))
    window.scrollTo({ top: 0 })
  }

  const section = (index: number) =>
    cn("flex-col gap-6", step === index ? "flex" : "hidden", "lg:flex")
  const submitLabel = mode === "edit" ? "Salvar alterações" : "Publicar item"

  return (
    <div className="lg:grid lg:grid-cols-12 lg:gap-10 lg:py-8">
      <form
        onSubmit={submit}
        noValidate
        className="flex flex-col gap-6 lg:col-span-8"
      >
        {/* Topo do celular: fechar, passo e barra de progresso. */}
        <div className="sticky top-0 z-10 flex flex-col gap-3 border-b border-line bg-paper px-4 py-3 lg:hidden">
          <div className="flex items-center gap-2">
            {step > 0 ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Voltar"
                onClick={() => setStep(step - 1)}
              >
                <ArrowLeft aria-hidden />
              </Button>
            ) : (
              <Button asChild variant="ghost" size="icon">
                <Link href={back} aria-label="Fechar">
                  <X aria-hidden />
                </Link>
              </Button>
            )}
            <div className="flex flex-col">
              <span className="text-lg font-bold text-ink">
                {mode === "edit" ? "Editar item" : "Emprestar um item"}
              </span>
              <span className="text-sm text-ink-2">
                Passo {step + 1} de 3 · {STEP_TITLES[step]}
              </span>
            </div>
          </div>
          <div className="flex gap-1.5" aria-hidden>
            {STEP_TITLES.map((title, index) => (
              <span
                key={title}
                className={cn(
                  "h-1.5 flex-1 rounded-full",
                  index <= step ? "bg-brand" : "bg-muted"
                )}
              />
            ))}
          </div>
        </div>

        <div className="hidden flex-col gap-2 lg:flex">
          <h1 className="text-4xl font-extrabold tracking-tight text-ink">
            {mode === "edit" ? "Editar item" : "Emprestar um item"}
          </h1>
          {mode === "create" ? (
            <p className="text-lg text-ink-2">
              Leva uns 2 minutos. Seus vizinhos verão o item com a distância até
              você, nunca o seu endereço.
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-8 px-4 lg:px-0">
          <div className={section(0)}>
            <PhotosField
              photos={values.photos}
              update={updatePhotos}
              error={errors.photos}
            />
            <label className="flex flex-col gap-2">
              <span className="text-lg font-bold text-ink">Nome do item</span>
              <Input
                value={values.name}
                onChange={(event) => set("name", event.target.value)}
                placeholder="Ex.: Furadeira de impacto Bosch 700 W"
                maxLength={200}
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={errors.name ? "name-error" : undefined}
              />
              {errors.name ? (
                <p
                  id="name-error"
                  role="alert"
                  className="text-sm font-medium text-danger"
                >
                  {errors.name}
                </p>
              ) : null}
            </label>
            <CategoryField
              categories={categories}
              category={values.category}
              subcategory={values.subcategory}
              onCategory={(id) => {
                set("category", id)
                set("subcategory", "")
              }}
              onSubcategory={(id) => set("subcategory", id)}
              errors={errors}
            />
          </div>

          <div className={section(1)}>
            <ConditionChips
              value={values.condition}
              onChange={(value) => set("condition", value)}
              error={errors.condition}
            />
            <SegregationCards
              value={values.segregation}
              onChange={(value) => set("segregation", value)}
              error={errors.segregation}
            />
          </div>

          <div className={section(2)}>
            <label className="flex flex-col gap-2">
              <span className="text-lg font-bold text-ink">Descrição</span>
              <Textarea
                value={values.description}
                onChange={(event) => set("description", event.target.value)}
                placeholder="O que acompanha, cuidados no uso, detalhes de conservação"
                maxLength={2000}
                aria-invalid={errors.description ? true : undefined}
                aria-describedby={
                  errors.description ? "description-error" : undefined
                }
              />
              {errors.description ? (
                <p
                  id="description-error"
                  role="alert"
                  className="text-sm font-medium text-danger"
                >
                  {errors.description}
                </p>
              ) : null}
            </label>
            <label className="flex items-center gap-4 rounded-lg bg-muted-2 p-4">
              <Switch
                checked={values.allow_reservation}
                onCheckedChange={(checked) => set("allow_reservation", checked)}
                aria-describedby="reservation-hint"
              />
              <span className="flex flex-col gap-0.5">
                <span className="text-base font-bold text-ink">
                  Aceitar pedidos para datas futuras
                </span>
                <span id="reservation-hint" className="text-sm text-ink-2">
                  Vizinhos podem pedir mesmo enquanto o item estiver emprestado.
                </span>
              </span>
            </label>
          </div>
        </div>

        <div className="sticky bottom-0 flex gap-3 border-t border-line bg-paper px-4 pt-3 pb-[max(env(safe-area-inset-bottom),--spacing(3))] lg:static lg:border-0 lg:p-0">
          {step < 2 ? (
            <Button
              type="button"
              size="lg"
              className="flex-1 lg:hidden"
              onClick={next}
            >
              Continuar
            </Button>
          ) : null}
          <Button
            type="submit"
            size="lg"
            pending={save.pending}
            pendingLabel="Salvando..."
            className={cn(
              "flex-1 lg:flex-none lg:px-8",
              step < 2 ? "hidden lg:inline-flex" : "inline-flex"
            )}
          >
            <Check aria-hidden />
            {submitLabel}
          </Button>
          <Button
            asChild
            variant="secondary"
            size="lg"
            className="hidden lg:inline-flex"
          >
            <Link href={back}>Cancelar</Link>
          </Button>
        </div>
      </form>
      <div className="lg:col-span-4">
        <ItemPreview values={values} owner={owner} />
      </div>
    </div>
  )
}
