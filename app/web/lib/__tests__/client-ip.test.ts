import { describe, expect, it } from "vitest"

import { clientIpFrom, proxyHeadersFor } from "@/lib/client-ip"

const from = (values: Record<string, string>) => (name: string) =>
  values[name] ?? null

describe("clientIpFrom", () => {
  it("prefere o CF-Connecting-IP do Cloudflare Tunnel", () => {
    expect(
      clientIpFrom(
        from({ "cf-connecting-ip": "198.51.100.7", "x-real-ip": "10.0.0.1" })
      )
    ).toBe("198.51.100.7")
  })

  it("prefere o X-Real-IP do proxy da frente", () => {
    expect(
      clientIpFrom(
        from({ "x-real-ip": "203.0.113.9", "x-forwarded-for": "1.1.1.1" })
      )
    ).toBe("203.0.113.9")
  })

  it("sem X-Real-IP, usa o último do X-Forwarded-For (o que o proxy viu)", () => {
    expect(
      clientIpFrom(from({ "x-forwarded-for": "6.6.6.6, 203.0.113.9" }))
    ).toBe("203.0.113.9")
  })

  it("sem cabeçalho, nada", () => {
    expect(clientIpFrom(from({}))).toBeNull()
  })
})

describe("proxyHeadersFor", () => {
  it("manda token e IP quando há token", () => {
    expect(
      proxyHeadersFor(from({ "x-real-ip": "203.0.113.9" }), "segredo")
    ).toEqual({
      "X-Trocai-Proxy-Token": "segredo",
      "X-Trocai-Client-IP": "203.0.113.9",
    })
  })

  it("sem token ou sem IP, nada", () => {
    expect(
      proxyHeadersFor(from({ "x-real-ip": "1.1.1.1" }), undefined)
    ).toEqual({})
    expect(proxyHeadersFor(from({}), "segredo")).toEqual({})
  })
})
