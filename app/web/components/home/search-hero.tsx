import { Search } from "lucide-react"

import { Button } from "@/components/ui/button"

export function SearchHero({ defaultValue = "" }: { defaultValue?: string }) {
  return (
    <form action="/search" role="search" className="flex max-w-230 gap-3">
      <label className="flex h-14 min-w-0 flex-1 items-center gap-3 rounded-md border border-field-border bg-field px-4 text-ink-3 focus-within:border-brand focus-within:ring-4 focus-within:ring-brand-soft lg:h-15">
        <Search className="size-5 shrink-0" aria-hidden />
        <span className="sr-only">O que você precisa</span>
        <input
          name="q"
          defaultValue={defaultValue}
          placeholder="Ex.: furadeira, escada, cortador de grama"
          className="min-w-0 flex-1 bg-transparent text-lg text-ink outline-none placeholder:text-ink-3"
        />
      </label>
      <Button
        type="submit"
        size="lg"
        className="hidden lg:inline-flex lg:h-15 lg:px-7"
      >
        Procurar
      </Button>
    </form>
  )
}
