export type ActionResult = { ok: boolean; error?: string }

export interface ActionRunnerOptions {
  toast: {
    error: (message: string) => void
    success: (message: string) => void
  }
  setPending: (pending: boolean) => void
  isOnline: () => boolean
  success?: string
  onSuccess?: () => void
}

export const OFFLINE_MESSAGE = "Sem conexão"
const FALLBACK_ERROR = "Não foi possível concluir. Tente de novo."

// Lógica do useAction sem React: uma chamada por vez, nada sem rede,
// erro vira toast e o estado da tela não muda.
export function createActionRunner<A extends unknown[]>(
  action: (...args: A) => Promise<ActionResult>,
  options: ActionRunnerOptions
) {
  let running = false

  return async (...args: A) => {
    if (running) return
    if (!options.isOnline()) {
      options.toast.error(OFFLINE_MESSAGE)
      return
    }
    running = true
    options.setPending(true)
    try {
      const result = await action(...args)
      if (!result?.ok) {
        options.toast.error(result?.error || FALLBACK_ERROR)
        return
      }
      if (options.success) options.toast.success(options.success)
      options.onSuccess?.()
    } catch {
      options.toast.error(FALLBACK_ERROR)
    } finally {
      running = false
      options.setPending(false)
    }
  }
}
