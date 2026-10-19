"use client"

import { RotateCcw, WifiOff } from "lucide-react"

import { Wordmark } from "@/components/trocai/wordmark"
import { Button } from "@/components/ui/button"

export default function OfflinePage() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 px-6 py-12 text-center">
      <Wordmark size="lg" />
      <span className="flex size-20 items-center justify-center rounded-full bg-muted text-ink-2">
        <WifiOff className="size-10" aria-hidden />
      </span>
      <div className="flex max-w-sm flex-col gap-2">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">
          Você está sem conexão
        </h1>
        <p className="text-base text-ink-2">
          Confira o Wi-Fi ou os dados móveis e tente de novo.
        </p>
      </div>
      <Button size="lg" onClick={() => window.location.reload()}>
        <RotateCcw aria-hidden />
        Tentar de novo
      </Button>
    </main>
  )
}
