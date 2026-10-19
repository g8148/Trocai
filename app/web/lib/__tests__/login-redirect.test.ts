import { describe, expect, it } from "vitest"

import { loginRedirectPath } from "@/lib/login-redirect"

describe("loginRedirectPath", () => {
  it("guarda a página pedida em ?next=", () => {
    expect(loginRedirectPath("/loans/1", "?tab=a")).toBe(
      "/login?next=%2Floans%2F1%3Ftab%3Da"
    )
  })

  it("no início não precisa de next", () => {
    expect(loginRedirectPath("/", "")).toBe("/login")
  })

  it("início com busca guarda a busca", () => {
    expect(loginRedirectPath("/", "?q=furadeira")).toBe(
      "/login?next=%2F%3Fq%3Dfuradeira"
    )
  })
})
