// Destino depois do login: só caminhos da própria origem. Barra invertida e
// caracteres de controle são recusados porque o navegador trata "/\x" como "//x".
export function safeNext(next: string | null | undefined, origin: string) {
  if (!next || !next.startsWith("/") || /[\\\u0000-\u001f]/.test(next))
    return "/"
  try {
    const url = new URL(next, origin)
    return url.origin === origin
      ? `${url.pathname}${url.search}${url.hash}`
      : "/"
  } catch {
    return "/"
  }
}
