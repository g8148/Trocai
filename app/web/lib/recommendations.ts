import type { RecommendedItem } from "@/lib/api"

// A tela do item mostra a coocorrência e os parecidos em seções separadas;
// a API devolve uma lista só, já na ordem certa.
export function splitSimilar(items: RecommendedItem[]) {
  return {
    alsoBorrowed: items.filter((item) => item.reason.code === "also_borrowed"),
    similarNearby: items.filter(
      (item) => item.reason.code === "similar_nearby"
    ),
  }
}
