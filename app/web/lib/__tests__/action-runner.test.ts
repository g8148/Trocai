import { describe, expect, it, vi } from "vitest"

import { createActionRunner } from "@/lib/action-runner"

function setup(result: { ok: boolean; error?: string }, online = true) {
  let resolve: () => void = () => {}
  const action = vi.fn<
    (...args: unknown[]) => Promise<{ ok: boolean; error?: string }>
  >(
    () =>
      new Promise((done) => {
        resolve = () => done(result)
      })
  )
  const toast = { error: vi.fn(), success: vi.fn() }
  const setPending = vi.fn()
  const onSuccess = vi.fn()
  const run = createActionRunner(action, {
    toast,
    setPending,
    isOnline: () => online,
    success: "Pronto",
    onSuccess,
  })
  return { run, action, toast, setPending, onSuccess, finish: () => resolve() }
}

describe("createActionRunner", () => {
  it("ignora a segunda chamada enquanto a primeira roda", async () => {
    const { run, action, finish } = setup({ ok: true })
    const first = run("a")
    void run("b")
    finish()
    await first
    expect(action).toHaveBeenCalledTimes(1)
    expect(action).toHaveBeenCalledWith("a")
  })

  it("sem conexão não chama a action e avisa", async () => {
    const { run, action, toast } = setup({ ok: true }, false)
    await run()
    expect(action).not.toHaveBeenCalled()
    expect(toast.error).toHaveBeenCalledWith("Sem conexão")
  })

  it("erro da API vira toast de erro", async () => {
    const { run, toast, onSuccess, finish } = setup({
      ok: false,
      error: "Item não disponível",
    })
    const pending = run()
    finish()
    await pending
    expect(toast.error).toHaveBeenCalledWith("Item não disponível")
    expect(onSuccess).not.toHaveBeenCalled()
  })

  it("sucesso mostra o toast, chama onSuccess e libera de novo", async () => {
    const { run, action, toast, onSuccess, setPending, finish } = setup({
      ok: true,
    })
    const pending = run()
    finish()
    await pending
    expect(toast.success).toHaveBeenCalledWith("Pronto")
    expect(onSuccess).toHaveBeenCalledTimes(1)
    expect(setPending.mock.calls).toEqual([[true], [false]])
    const again = run()
    finish()
    await again
    expect(action).toHaveBeenCalledTimes(2)
  })

  it("exceção da action vira toast genérico", async () => {
    const toast = { error: vi.fn(), success: vi.fn() }
    const run = createActionRunner(() => Promise.reject(new Error("boom")), {
      toast,
      setPending: () => {},
      isOnline: () => true,
    })
    await run()
    expect(toast.error).toHaveBeenCalledWith(
      "Não foi possível concluir. Tente de novo."
    )
  })
})
