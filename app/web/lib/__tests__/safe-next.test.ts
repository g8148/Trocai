import { describe, expect, it } from "vitest"

import { safeNext } from "@/lib/safe-next"

const ORIGIN = "https://trocai.example"

describe("safeNext", () => {
  it("aceita caminho interno com busca e âncora", () => {
    expect(safeNext("/loans/1?tab=a#x", ORIGIN)).toBe("/loans/1?tab=a#x")
  })

  it.each([
    "//evil.com",
    "/\\evil.com",
    "https://evil.com/x",
    "javascript:alert(1)",
    "/\t/evil.com",
    "/.//evil.com",
    "/..//evil.com",
  ])("recusa %s", (value) => {
    expect(safeNext(value, ORIGIN)).toBe("/")
  })

  it("sem valor volta ao início", () => {
    expect(safeNext(null, ORIGIN)).toBe("/")
  })
})
