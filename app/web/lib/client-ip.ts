// IP de quem acessa, como o proxy da frente informou: CF-Connecting-IP (em
// produção o Next fica atrás do Cloudflare Tunnel), X-Real-IP ou, sem eles, a
// última entrada do X-Forwarded-For (a que o proxy acrescentou; as anteriores
// vêm do próprio visitante e podem ser falsas).
export function clientIpFrom(get: (name: string) => string | null) {
  const cloudflare = get("cf-connecting-ip")?.trim()
  if (cloudflare) return cloudflare
  const real = get("x-real-ip")?.trim()
  if (real) return real
  const forwarded = get("x-forwarded-for")
  const last = forwarded?.split(",").at(-1)?.trim()
  return last || null
}

// Cabeçalhos para a API limitar requisições por visitante, não pelo servidor
// do Next (ver core/throttling.py). Sem TROCAI_PROXY_TOKEN, não manda nada.
export function proxyHeadersFor(
  get: (name: string) => string | null,
  token: string | undefined
): Record<string, string> {
  const ip = token ? clientIpFrom(get) : null
  return ip && token
    ? { "X-Trocai-Proxy-Token": token, "X-Trocai-Client-IP": ip }
    : {}
}
