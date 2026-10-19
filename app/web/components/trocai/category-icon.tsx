import {
  Flower2,
  Hammer,
  PaintRoller,
  Wrench,
  Zap,
  type LucideProps,
} from "lucide-react"

type CategoryKind = "electric" | "manual" | "garden" | "paint" | "other"

function categoryKind(name: string | null | undefined): CategoryKind {
  const value = (name ?? "").toLowerCase()
  if (value.includes("elétric") || value.includes("eletric")) return "electric"
  if (value.includes("manua")) return "manual"
  if (value.includes("jardi")) return "garden"
  if (value.includes("pint")) return "paint"
  return "other"
}

export function CategoryIcon({
  name,
  ...props
}: { name: string | null | undefined } & LucideProps) {
  switch (categoryKind(name)) {
    case "electric":
      return <Zap aria-hidden {...props} />
    case "manual":
      return <Hammer aria-hidden {...props} />
    case "garden":
      return <Flower2 aria-hidden {...props} />
    case "paint":
      return <PaintRoller aria-hidden {...props} />
    default:
      return <Wrench aria-hidden {...props} />
  }
}
