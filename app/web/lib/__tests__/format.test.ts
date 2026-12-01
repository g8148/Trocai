import { describe, expect, it } from "vitest"

import {
  firstNameWithInitial,
  formatDistance,
  formatRating,
  formatRelative,
  formatShortDate,
  formatWeekdayDate,
  groupByPeriod,
} from "@/lib/format"

describe("formatDistance", () => {
  it("usa metros abaixo de 1 km", () => {
    expect(formatDistance(0.5, true)).toBe("A 500 m de você")
  })

  it("usa vírgula nos quilômetros", () => {
    expect(formatDistance(1.5, true)).toBe("A 1,5 km de você")
  })

  it("avisa quando está fora do raio", () => {
    expect(formatDistance(6, false)).toBe("A 6 km · fora do raio")
    expect(formatDistance(118.5, false)).toBe("A 118,5 km · fora do raio")
  })

  it("sem distância não devolve texto", () => {
    expect(formatDistance(null, null)).toBeNull()
  })
})

describe("formatRating", () => {
  it("arredonda para uma casa com vírgula", () => {
    expect(formatRating(4.66, 12)).toEqual({
      value: "4,7",
      text: "4,7 de 5 · 12 avaliações",
    })
  })

  it("usa o singular com uma avaliação", () => {
    expect(formatRating(5, 1).text).toBe("5,0 de 5 · 1 avaliação")
  })

  it("sem nota mostra Novo", () => {
    expect(formatRating(null, 0)).toEqual({ value: null, text: "Novo" })
  })
})

describe("datas", () => {
  it("formata dia e mês no fuso de São Paulo", () => {
    expect(formatShortDate("2026-10-22T10:00:00Z")).toBe("22/10")
  })

  it("não desloca datas sem horário", () => {
    expect(formatShortDate("2026-10-22")).toBe("22/10")
  })

  it("escreve o dia da semana", () => {
    expect(formatWeekdayDate("2026-10-22")).toBe("quinta, 22/10")
  })

  it("formatRelative cobre minutos, horas, ontem e datas antigas", () => {
    const now = new Date("2026-10-18T15:00:00Z")
    expect(formatRelative("2026-10-18T14:59:40Z", now)).toBe("agora")
    expect(formatRelative("2026-10-18T14:55:00Z", now)).toBe("há 5 min")
    expect(formatRelative("2026-10-18T12:00:00Z", now)).toBe("há 3 h")
    expect(formatRelative("2026-10-17T12:00:00Z", now)).toBe("ontem")
    expect(formatRelative("2026-10-14T12:00:00Z", now)).toBe("há 4 dias")
    expect(formatRelative("2026-09-01T12:00:00Z", now)).toBe("01/09")
  })
})

describe("groupByPeriod", () => {
  const now = new Date("2026-10-18T15:00:00Z")

  it("separa hoje, esta semana e anteriores", () => {
    const rows = [
      { id: "a", created_at: "2026-10-18T13:00:00Z" },
      { id: "b", created_at: "2026-10-15T13:00:00Z" },
      { id: "c", created_at: "2026-10-01T13:00:00Z" },
    ]
    const groups = groupByPeriod(rows, now)
    expect(groups.map((group) => group.label)).toEqual([
      "Hoje",
      "Esta semana",
      "Anteriores",
    ])
    expect(groups.map((group) => group.rows.map((row) => row.id))).toEqual([
      ["a"],
      ["b"],
      ["c"],
    ])
  })

  it("omite grupos vazios", () => {
    const groups = groupByPeriod([{ created_at: "2026-10-01T13:00:00Z" }], now)
    expect(groups.map((group) => group.label)).toEqual(["Anteriores"])
  })
})

describe("firstNameWithInitial", () => {
  it("junta nome e inicial", () => {
    expect(firstNameWithInitial("Bruno", "M")).toBe("Bruno M.")
  })

  it("sem inicial devolve só o nome", () => {
    expect(firstNameWithInitial("Bruno")).toBe("Bruno")
  })
})
