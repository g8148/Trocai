import { describe, expect, it } from "vitest"

import type { RecommendedItem } from "@/lib/api"
import { splitSimilar } from "@/lib/recommendations"

function item(id: string, code: RecommendedItem["reason"]["code"]) {
  return { id, reason: { code, label: code } } as RecommendedItem
}

describe("splitSimilar", () => {
  it("separa por motivo e preserva a ordem", () => {
    const result = splitSimilar([
      item("a", "also_borrowed"),
      item("b", "similar_nearby"),
      item("c", "also_borrowed"),
      item("d", "similar_nearby"),
    ])
    expect(result.alsoBorrowed.map((i) => i.id)).toEqual(["a", "c"])
    expect(result.similarNearby.map((i) => i.id)).toEqual(["b", "d"])
  })

  it("devolve listas vazias para entrada vazia", () => {
    expect(splitSimilar([])).toEqual({ alsoBorrowed: [], similarNearby: [] })
  })
})
