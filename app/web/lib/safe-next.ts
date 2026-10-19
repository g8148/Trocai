// Destino depois do login: só caminhos da própria origem. Barra invertida e
// caracteres de controle são recusados porque o navegador trata "/\x" como "//x";
// a saída é conferida de novo porque "/.//x" normaliza para "//x".
export function safeNext(next: string | null | undefined, origin: string) {
  if (!next || !next.startsWith("/") || /[\\\u0000-\u001f]/.test(next))
    return "/"
  try {
    const url = new URL(next, origin)
    const path = `${url.pathname}${url.search}${url.hash}`
    if (url.origin !== origin || path.startsWith("//")) return "/"
    return path
  } catch {
    return "/"
  }
}
