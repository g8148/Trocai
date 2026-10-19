import {
  Flower2,
  Hammer,
  PaintRoller,
  Wrench,
  Zap,
  type LucideProps,
} from "lucide-react"

export function categoryIconFor(name: string | null | undefined) {
  const value = (name ?? "").toLowerCase()
  if (value.includes("elétric") || value.includes("eletric")) return Zap
  if (value.includes("manua")) return Hammer
  if (value.includes("jardi")) return Flower2
  if (value.includes("pint")) return PaintRoller
  return Wrench
}

export function CategoryIcon({
  name,
  ...props
}: { name: string | null | undefined } & LucideProps) {
  const Icon = categoryIconFor(name)
  return <Icon aria-hidden {...props} />
}
