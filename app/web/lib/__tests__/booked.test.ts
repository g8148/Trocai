import { describe, expect, it } from "vitest"

import { isDayBooked, lastReturnDay } from "@/lib/booked"

// Datas locais (o calendário trabalha com dias no fuso do navegador).
const day = (d: number) => new Date(2026, 10, d)
const at = (d: number, h: number) => new Date(2026, 10, d, h).toISOString()

describe("isDayBooked", () => {
  const ranges = [{ start: at(10, 9), end: at(12, 18) }]

  it("bloqueia do dia da retirada ao dia da devolução", () => {
    expect(isDayBooked(day(9), ranges)).toBe(false)
    expect(isDayBooked(day(10), ranges)).toBe(true)
    expect(isDayBooked(day(12), ranges)).toBe(true)
    expect(isDayBooked(day(13), ranges)).toBe(false)
  })

  it("sem fim bloqueia tudo a partir do início", () => {
    const open = [{ start: at(10, 9), end: null }]
    expect(isDayBooked(day(9), open)).toBe(false)
    expect(isDayBooked(day(25), open)).toBe(true)
  })
})

describe("lastReturnDay", () => {
  it("devolução vai até a véspera da próxima reserva", () => {
    const ranges = [
      { start: at(20, 9), end: at(22, 18) },
      { start: at(14, 9), end: at(15, 18) },
      { start: at(2, 9), end: at(3, 18) },
    ]
    expect(lastReturnDay(day(10), ranges)).toEqual(day(13))
  })

  it("sem reserva depois da retirada, sem limite", () => {
    expect(lastReturnDay(day(10), [{ start: at(2, 9), end: at(3, 18) }])).toBe(
      null
    )
  })
})
