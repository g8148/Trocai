"use client"

import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Loader2,
  X,
} from "lucide-react"
import Image from "next/image"
import { useRef } from "react"
import { toast } from "sonner"

import { uploadItemImageAction } from "@/lib/app-actions"
import { cn } from "@/lib/utils"
import type { Photo } from "./use-item-form"

export const MAX_PHOTOS = 6
const MAX_SIDE = 1600

// Server Actions aceitam até 1 MB: a foto é reduzida no aparelho antes de subir.
async function shrink(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement("canvas")
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas
      .getContext("2d")
      ?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.82)
    )
    return blob ?? file
  } catch {
    return file
  }
}

export function PhotosField({
  photos,
  update,
  error,
}: {
  photos: Photo[]
  update: (fn: (photos: Photo[]) => Photo[]) => void
  error?: string
}) {
  const input = useRef<HTMLInputElement>(null)

  async function upload(photo: Photo, file: File) {
    const body = new FormData()
    const blob = await shrink(file)
    body.append(
      "file",
      new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", {
        type: blob.type || file.type,
      })
    )
    const result = await uploadItemImageAction(body)
    update((list) =>
      list.map((entry) =>
        entry.key === photo.key
          ? {
              ...entry,
              url: result.ok ? result.url : null,
              status: result.ok ? "done" : "error",
            }
          : entry
      )
    )
    if (!result.ok) toast.error(result.error)
  }

  function add(files: FileList | null) {
    if (!files) return
    const room = MAX_PHOTOS - photos.length
    const chosen = Array.from(files)
      .filter((file) => file.type.startsWith("image/"))
      .slice(0, room)
    if (files.length > room)
      toast.error(`Dá para usar até ${MAX_PHOTOS} fotos.`)
    const fresh = chosen.map((file) => ({
      key: crypto.randomUUID(),
      url: null,
      preview: URL.createObjectURL(file),
      status: "uploading" as const,
    }))
    update((list) => [...list, ...fresh])
    fresh.forEach((photo, index) => void upload(photo, chosen[index]))
  }

  function move(index: number, delta: number) {
    update((list) => {
      const next = [...list]
      const [photo] = next.splice(index, 1)
      next.splice(index + delta, 0, photo)
      return next
    })
  }

  return (
    <fieldset
      className="flex flex-col gap-3"
      aria-describedby={error ? "photos-error" : undefined}
    >
      <legend className="mb-1 text-lg font-bold text-ink">Fotos</legend>
      <p className="text-sm text-ink-2">
        A primeira foto é a capa. Até {MAX_PHOTOS} fotos.
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {photos.map((photo, index) => (
          <div
            key={photo.key}
            className="relative aspect-square overflow-hidden rounded-lg bg-muted"
          >
            <Image
              src={photo.url ?? photo.preview}
              alt={`Foto ${index + 1}`}
              fill
              sizes="200px"
              className="object-cover"
              unoptimized
            />
            {index === 0 ? (
              <span className="absolute top-2 left-2 rounded-full bg-paper px-2 py-0.5 text-xs font-bold text-ink">
                Capa
              </span>
            ) : null}
            {photo.status === "uploading" ? (
              <span className="absolute inset-0 flex items-center justify-center bg-scrim text-paper">
                <Loader2 className="size-8 animate-spin" aria-hidden />
                <span className="sr-only">Enviando foto</span>
              </span>
            ) : null}
            {photo.status === "error" ? (
              <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-danger-soft text-center text-sm font-semibold text-danger">
                <AlertTriangle className="size-6" aria-hidden />
                Não enviou
              </span>
            ) : null}
            <div className="absolute inset-x-1 bottom-1 flex justify-between">
              <button
                type="button"
                aria-label="Mover para a esquerda"
                disabled={index === 0}
                onClick={() => move(index, -1)}
                className="flex size-11 items-center justify-center rounded-full bg-paper text-ink disabled:invisible"
              >
                <ChevronLeft className="size-5" aria-hidden />
              </button>
              <button
                type="button"
                aria-label="Mover para a direita"
                disabled={index === photos.length - 1}
                onClick={() => move(index, 1)}
                className="flex size-11 items-center justify-center rounded-full bg-paper text-ink disabled:invisible"
              >
                <ChevronRight className="size-5" aria-hidden />
              </button>
            </div>
            <button
              type="button"
              aria-label={`Remover foto ${index + 1}`}
              onClick={() =>
                update((list) =>
                  list.filter((entry) => entry.key !== photo.key)
                )
              }
              className="absolute top-1 right-1 flex size-11 items-center justify-center rounded-full bg-paper text-ink"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>
        ))}
        {photos.length < MAX_PHOTOS ? (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className={cn(
              "flex aspect-square flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-field-border bg-field text-base font-semibold text-brand hover:bg-brand-tint",
              error && "border-danger"
            )}
          >
            <ImagePlus className="size-7" aria-hidden />
            Adicionar foto
          </button>
        ) : null}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => {
          add(event.target.files)
          event.target.value = ""
        }}
      />
      {error ? (
        <p
          id="photos-error"
          role="alert"
          className="text-sm font-medium text-danger"
        >
          {error}
        </p>
      ) : null}
    </fieldset>
  )
}
