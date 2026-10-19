import "server-only"

import { headers } from "next/headers"

import { proxyHeadersFor } from "./client-ip"

export async function proxyHeaders(): Promise<Record<string, string>> {
  const token = process.env.TROCAI_PROXY_TOKEN
  if (!token) return {}
  try {
    const incoming = await headers()
    return proxyHeadersFor((name) => incoming.get(name), token)
  } catch {
    // Fora de uma requisição (build, por exemplo): sem IP para repassar.
    return {}
  }
}
