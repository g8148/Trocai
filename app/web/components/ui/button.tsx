import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Loader2 } from "lucide-react"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex min-w-0 shrink-0 items-center justify-center gap-2 rounded-md font-semibold whitespace-nowrap transition-colors outline-none select-none disabled:pointer-events-none disabled:opacity-55 aria-busy:opacity-80 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        primary: "bg-brand text-paper hover:bg-brand-strong",
        secondary: "bg-muted text-ink hover:bg-line",
        ghost: "text-ink-2 hover:bg-muted hover:text-ink",
        danger: "bg-danger-soft text-danger hover:bg-status-overdue-bg",
        link: "h-auto px-0 text-brand underline-offset-4 hover:underline",
        outline: "border border-field-border bg-paper text-ink hover:bg-muted",
      },
      size: {
        lg: "h-14 px-6 text-lg",
        md: "h-12 px-5 text-base",
        sm: "h-11 px-4 text-sm",
        icon: "size-12",
      },
    },
    compoundVariants: [{ variant: "link", className: "h-auto px-0" }],
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
)

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
    pending?: boolean
    pendingLabel?: string
  }

function Button({
  className,
  variant = "primary",
  size = "md",
  asChild = false,
  pending = false,
  pendingLabel,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size, className }))

  if (asChild) {
    return (
      <Slot.Root
        data-slot="button"
        data-variant={variant}
        className={classes}
        {...props}
      >
        {children}
      </Slot.Root>
    )
  }

  return (
    <button
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={classes}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      {...props}
    >
      {pending ? (
        <>
          <Loader2 className="animate-spin" aria-hidden />
          {size === "icon" ? null : (pendingLabel ?? children)}
        </>
      ) : (
        children
      )}
    </button>
  )
}

export { Button, buttonVariants }
