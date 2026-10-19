"use client"

import { useState } from "react"

export type Photo = {
  key: string
  url: string | null
  preview: string
  status: "uploading" | "done" | "error"
}

export type ItemFormValues = {
  name: string
  description: string
  category: string
  subcategory: string
  condition: string
  segregation: string
  allow_reservation: boolean
  photos: Photo[]
}

export type ItemFormErrors = Partial<
  Record<keyof ItemFormValues | "form", string>
>

// Campos validados em cada passo do celular; o desktop valida todos juntos.
export const STEP_FIELDS: (keyof ItemFormValues)[][] = [
  ["photos", "name", "category", "subcategory"],
  ["condition", "segregation"],
  ["description"],
]

export function validate(
  values: ItemFormValues,
  fields: (keyof ItemFormValues)[]
) {
  const errors: ItemFormErrors = {}
  const check = (field: keyof ItemFormValues, message: string | null) => {
    if (fields.includes(field) && message) errors[field] = message
  }
  check(
    "photos",
    values.photos.some((photo) => photo.status === "uploading")
      ? "Espere as fotos terminarem de enviar."
      : null
  )
  check(
    "name",
    values.name.trim().length < 3 ? "Dê um nome com pelo menos 3 letras." : null
  )
  check("category", values.category ? null : "Escolha a categoria.")
  check("subcategory", values.subcategory ? null : "Escolha o tipo.")
  check("condition", values.condition ? null : "Escolha o estado do item.")
  check(
    "segregation",
    values.segregation ? null : "Escolha para que o item é indicado."
  )
  check(
    "description",
    values.description.trim() ? null : "Conte um pouco sobre o item."
  )
  return errors
}

export function useItemForm(initial: ItemFormValues) {
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<ItemFormErrors>({})

  const set = <K extends keyof ItemFormValues>(
    field: K,
    value: ItemFormValues[K]
  ) => {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) =>
      current[field] ? { ...current, [field]: undefined } : current
    )
  }

  const updatePhotos = (update: (photos: Photo[]) => Photo[]) =>
    setValues((current) => ({ ...current, photos: update(current.photos) }))

  return { values, errors, setErrors, set, updatePhotos }
}
