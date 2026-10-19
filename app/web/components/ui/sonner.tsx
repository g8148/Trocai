"use client"

import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react"
import { useEffect, useState } from "react"
import { Toaster as Sonner, type ToasterProps } from "sonner"

const DESKTOP_QUERY = "(min-width: 64rem)"

function useIsDesktop() {
  const [desktop, setDesktop] = useState(false)
  useEffect(() => {
    const media = window.matchMedia(DESKTOP_QUERY)
    const update = () => setDesktop(media.matches)
    update()
    media.addEventListener("change", update)
    return () => media.removeEventListener("change", update)
  }, [])
  return desktop
}

const Toaster = ({ ...props }: ToasterProps) => {
  const desktop = useIsDesktop()

  return (
    <Sonner
      theme="light"
      position={desktop ? "bottom-right" : "top-center"}
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-5 text-brand" aria-hidden />,
        info: <InfoIcon className="size-5 text-ink-2" aria-hidden />,
        warning: <TriangleAlertIcon className="size-5 text-warn" aria-hidden />,
        error: <OctagonXIcon className="size-5 text-danger" aria-hidden />,
        loading: (
          <Loader2Icon className="size-5 animate-spin text-ink-2" aria-hidden />
        ),
      }}
      toastOptions={{
        classNames: {
          toast:
            "!rounded-lg !border-line !bg-paper !text-ink !shadow-overlay !text-base !gap-3 !p-4",
          description: "!text-ink-2 !text-sm",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
