import * as React from "react"

import { cn } from "@/lib/utils"

export const fieldClasses =
  "w-full min-w-0 rounded-md border border-field-border bg-field px-4 text-lg text-ink transition-colors outline-none placeholder:text-ink-3 focus-visible:border-brand focus-visible:ring-4 focus-visible:ring-brand-soft disabled:cursor-not-allowed disabled:opacity-55 aria-invalid:border-danger aria-invalid:ring-danger-soft"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        fieldClasses,
        "h-14 file:mr-3 file:border-0 file:bg-transparent file:text-sm file:font-semibold file:text-ink",
        className
      )}
      {...props}
    />
  )
}

export { Input }
