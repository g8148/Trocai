"use client"

import { ArrowLeft, Package } from "lucide-react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { useState } from "react"

import type { ItemImage } from "@/lib/api"
import { cn } from "@/lib/utils"

export function Gallery({
  images,
  name,
}: {
  images: ItemImage[]
  name: string
}) {
  const router = useRouter()
  const ordered = [...images].sort(
    (a, b) => Number(b.is_cover) - Number(a.is_cover)
  )
  const [index, setIndex] = useState(0)
  const current = ordered[index]

  return (
    <div className="flex flex-col gap-3">
      <div className="relative flex aspect-4/3 w-full items-center justify-center overflow-hidden bg-muted lg:rounded-xl">
        {current ? (
          <Image
            src={current.image}
            alt={name}
            fill
            priority
            sizes="(min-width: 64rem) 60vw, 100vw"
            className="object-cover"
            unoptimized
          />
        ) : (
          <Package className="size-16 text-ink-3" aria-hidden />
        )}
        <button
          type="button"
          onClick={() =>
            window.history.length > 1 ? router.back() : router.push("/")
          }
          aria-label="Voltar"
          className="absolute top-3 left-3 flex size-12 items-center justify-center rounded-full bg-paper text-ink shadow-overlay lg:hidden"
        >
          <ArrowLeft className="size-6" aria-hidden />
        </button>
        {ordered.length > 1 ? (
          <div
            className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5 lg:hidden"
            aria-hidden
          >
            {ordered.map((image, position) => (
              <span
                key={image.id}
                className={cn(
                  "h-1.5 rounded-full bg-paper",
                  position === index ? "w-5" : "w-1.5 opacity-70"
                )}
              />
            ))}
          </div>
        ) : null}
      </div>
      {ordered.length > 1 ? (
        <div className="flex gap-2 overflow-x-auto px-4 lg:grid lg:grid-cols-4 lg:gap-3 lg:px-0">
          {ordered.map((image, position) => (
            <button
              key={image.id}
              type="button"
              onClick={() => setIndex(position)}
              aria-label={`Foto ${position + 1}`}
              aria-pressed={position === index}
              className={cn(
                "relative h-16 w-20 shrink-0 overflow-hidden rounded-md bg-muted lg:h-24 lg:w-auto",
                position === index && "ring-2 ring-brand"
              )}
            >
              <Image
                src={image.image}
                alt=""
                fill
                sizes="160px"
                className="object-cover"
                unoptimized
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
