const TIME_ZONE = "America/Sao_Paulo"
const DAY_MS = 24 * 60 * 60 * 1000
const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/

const WEEKDAYS = [
  "domingo",
  "segunda",
  "terça",
  "quarta",
  "quinta",
  "sexta",
  "sábado",
]

const dayPartsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})

// Dia do calendário em São Paulo. Datas sem horário ("2026-10-22") já são
// do calendário local e não podem passar por UTC, senão voltam um dia.
function calendarDay(value: string | Date) {
  if (typeof value === "string") {
    const match = DATE_ONLY.exec(value)
    if (match) {
      return {
        year: Number(match[1]),
        month: Number(match[2]),
        day: Number(match[3]),
      }
    }
  }
  const date = typeof value === "string" ? new Date(value) : value
  const [year, month, day] = dayPartsFormatter
    .format(date)
    .split("-")
    .map(Number)
  return { year, month, day }
}

function dayNumber(value: string | Date) {
  const { year, month, day } = calendarDay(value)
  return Math.round(Date.UTC(year, month - 1, day) / DAY_MS)
}

function pad(value: number) {
  return String(value).padStart(2, "0")
}

function decimal(value: number, digits: number) {
  return value.toFixed(digits).replace(".", ",")
}

export function formatDistance(
  km: number | null,
  within: boolean | null
): string | null {
  if (km === null || km === undefined || Number.isNaN(km)) return null
  const distance =
    km < 1
      ? `${Math.round(km * 1000)} m`
      : `${Number.isInteger(km) ? km : decimal(km, 1)} km`
  return within === false
    ? `A ${distance} · fora da sua distância`
    : `A ${distance} de você`
}

export function formatRating(avg: number | null, count: number) {
  if (avg === null || avg === undefined || !count) {
    return { value: null, text: "Novo" }
  }
  const value = decimal(avg, 1)
  return {
    value,
    text: `${value} de 5 · ${count} ${count === 1 ? "avaliação" : "avaliações"}`,
  }
}

export function formatShortDate(iso: string) {
  const { month, day } = calendarDay(iso)
  return `${pad(day)}/${pad(month)}`
}

export function formatWeekdayDate(iso: string) {
  const { year, month, day } = calendarDay(iso)
  const weekday = WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()]
  return `${weekday}, ${pad(day)}/${pad(month)}`
}

export function formatRelative(iso: string, now: Date = new Date()) {
  const seconds = Math.max(0, (now.getTime() - new Date(iso).getTime()) / 1000)
  if (seconds < 60) return "agora"
  if (seconds < 3600) return `há ${Math.floor(seconds / 60)} min`
  const days = dayNumber(now) - dayNumber(iso)
  if (days === 0) return `há ${Math.floor(seconds / 3600)} h`
  if (days === 1) return "ontem"
  if (days < 7) return `há ${days} dias`
  return formatShortDate(iso)
}

type PeriodLabel = "Hoje" | "Esta semana" | "Anteriores"

export function groupByPeriod<T extends { created_at: string }>(
  rows: T[],
  now: Date = new Date()
) {
  const today = dayNumber(now)
  const groups: Record<PeriodLabel, T[]> = {
    Hoje: [],
    "Esta semana": [],
    Anteriores: [],
  }
  for (const row of rows) {
    const age = today - dayNumber(row.created_at)
    const label: PeriodLabel =
      age <= 0 ? "Hoje" : age < 7 ? "Esta semana" : "Anteriores"
    groups[label].push(row)
  }
  return (Object.keys(groups) as PeriodLabel[])
    .filter((label) => groups[label].length > 0)
    .map((label) => ({ label, rows: groups[label] }))
}

export function firstNameWithInitial(first: string, lastInitial?: string) {
  return lastInitial
    ? `${first} ${lastInitial.charAt(0).toUpperCase()}.`
    : first
}
