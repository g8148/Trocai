import { describe, expect, it } from "vitest"

import { nullOn404 } from "@/lib/null-on-404"

const fail = (status: number) => () =>
  Promise.reject(Object.assign(new Error("x"), { status }))

describe("nullOn404", () => {
  it("devolve o valor quando dá certo", async () => {
    await expect(nullOn404(() => Promise.resolve(1))).resolves.toBe(1)
  })

  it("404 vira null (página não encontrada)", async () => {
    await expect(nullOn404(fail(404))).resolves.toBeNull()
  })

  it("limite e erro do servidor sobem para a tela de erro", async () => {
    await expect(nullOn404(fail(429))).rejects.toThrow()
    await expect(nullOn404(fail(500))).rejects.toThrow()
  })
})
