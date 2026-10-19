"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { createActionRunner, type ActionResult } from "./action-runner"

export function useAction<A extends unknown[]>(
  action: (...args: A) => Promise<ActionResult>,
  opts: { success?: string; onSuccess?: () => void } = {}
) {
  const [pending, setPending] = useState(false)
  const latest = useRef({ action, opts })
  const runner = useRef<((...args: A) => Promise<void>) | null>(null)

  useEffect(() => {
    latest.current = { action, opts }
  })

  // O runner nasce no primeiro clique e guarda o "em andamento" entre cliques.
  const run = useCallback((...args: A) => {
    runner.current ??= createActionRunner(
      (...inner: A) => latest.current.action(...inner),
      {
        toast,
        setPending,
        isOnline: () =>
          typeof navigator === "undefined" || navigator.onLine !== false,
        get success() {
          return latest.current.opts.success
        },
        onSuccess: () => latest.current.opts.onSuccess?.(),
      }
    )
    return runner.current(...args)
  }, [])

  return { run, pending }
}
