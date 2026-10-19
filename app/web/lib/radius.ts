export const RADIUS_OPTIONS = [1, 3, 5, 10] as const

// O raio salvo pode não ser um dos padrões (veio de antes ou da API):
// ele entra na lista para continuar marcado.
export function radiusOptions(current: number): number[] {
  const options: number[] = [...RADIUS_OPTIONS]
  if (!options.includes(current)) options.push(current)
  return options.sort((a, b) => a - b)
}

// Teclado do radiogroup (WAI-ARIA): setas andam com volta, Home/End nas pontas.
export function radiusFromKey(
  options: number[],
  current: number,
  key: string
): number | null {
  const index = options.indexOf(current)
  switch (key) {
    case "ArrowRight":
    case "ArrowDown":
      return options[(index + 1) % options.length]
    case "ArrowLeft":
    case "ArrowUp":
      return options[(index - 1 + options.length) % options.length]
    case "Home":
      return options[0]
    case "End":
      return options[options.length - 1]
    default:
      return null
  }
}
