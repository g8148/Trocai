"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"

import { createActionRunner, type ActionResult } from "./action-runner"

export function useAction<A extends unknown[]>(
  action: (...args: A) => Promise<ActionResult>,
  opts: { success?: string; onSuccess?: () => void } = {}
) {
  const [pending, setPending] = useState(false)
  const latest = useRef({ action, opts })
  useEffect(() => {
    latest.current = { action, opts }
  })

  const run = useMemo(
    () =>
      createActionRunner((...args: A) => latest.current.action(...args), {
        toast,
        setPending,
        isOnline: () =>
          typeof navigator === "undefined" || navigator.onLine !== false,
        get success() {
          return latest.current.opts.success
        },
        onSuccess: () => latest.current.opts.onSuccess?.(),
      }),
    []
  )

  return { run, pending }
}
