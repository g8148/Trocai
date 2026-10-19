import { describe, expect, it } from "vitest"

import { radiusFromKey, radiusOptions } from "@/lib/radius"

describe("radiusOptions", () => {
  it("padrão quando o valor já é uma opção", () => {
    expect(radiusOptions(5)).toEqual([1, 3, 5, 10])
  })

  it("inclui um raio fora da lista, em ordem", () => {
    expect(radiusOptions(7)).toEqual([1, 3, 5, 7, 10])
    expect(radiusOptions(25)).toEqual([1, 3, 5, 10, 25])
  })
})

describe("radiusFromKey", () => {
  const options = [1, 3, 5, 10]

  it("setas andam e dão a volta", () => {
    expect(radiusFromKey(options, 5, "ArrowRight")).toBe(10)
    expect(radiusFromKey(options, 10, "ArrowDown")).toBe(1)
    expect(radiusFromKey(options, 1, "ArrowLeft")).toBe(10)
    expect(radiusFromKey(options, 3, "ArrowUp")).toBe(1)
  })

  it("Home e End vão às pontas; outras teclas não mudam", () => {
    expect(radiusFromKey(options, 5, "Home")).toBe(1)
    expect(radiusFromKey(options, 5, "End")).toBe(10)
    expect(radiusFromKey(options, 5, "a")).toBeNull()
  })
})
