import { addDays, startOfDay } from "date-fns"

// Período ocupado por um empréstimo em aberto; `end` nulo = ainda sem volta.
export interface BookedRange {
  start: string
  end: string | null
}

export function isDayBooked(day: Date, ranges: BookedRange[]) {
  const from = startOfDay(day)
  const to = addDays(from, 1)
  return ranges.some(
    (range) =>
      new Date(range.start) < to &&
      (range.end === null || new Date(range.end) > from)
  )
}

// Último dia em que dá para devolver sem encostar na próxima reserva.
export function lastReturnDay(pickup: Date, ranges: BookedRange[]) {
  const after = addDays(startOfDay(pickup), 1)
  const next = ranges
    .map((range) => startOfDay(new Date(range.start)))
    .filter((start) => start >= after)
    .sort((a, b) => a.getTime() - b.getTime())[0]
  return next ? addDays(next, -1) : null
}
