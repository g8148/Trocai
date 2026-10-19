import { describe, expect, it } from "vitest"

import type { LoanEntry } from "@/lib/api"
import { loanStep } from "@/lib/loan-steps"

function loan(overrides: Partial<LoanEntry> = {}): LoanEntry {
  return {
    id: "loan-1",
    item: "item-1",
    item_name: "Furadeira Bosch",
    item_cover: null,
    item_owner_id: "u-marina",
    borrower: { id: "u-ana", first_name: "Ana", avatar: null },
    lender: {
      id: "u-marina",
      first_name: "Marina",
      avatar: null,
    },
    conversation: "conv-1",
    available_actions: [],
    my_role: "borrower",
    status: "pending",
    pickup_date: "2026-10-22",
    expected_return_date: "2026-10-25",
    actual_return_date: null,
    borrower_notes: "",
    lender_notes: "",
    requested_at: "2026-10-18T12:00:00Z",
    updated_at: "2026-10-18T12:00:00Z",
    ...overrides,
  }
}

describe("loanStep", () => {
  it("dono com pedido pendente responde", () => {
    const step = loanStep(
      loan({ my_role: "lender", available_actions: ["approve", "reject"] })
    )
    expect(step.primary).toBe("approve")
    expect(step.secondary).toEqual(["reject"])
    expect(step.title).toBe("Próximo passo: responder o pedido")
    expect(step.hint).toBe("Ana quer pegar de 22/10 a 25/10.")
    expect(step.pill).toBe("Pedido enviado")
    expect(step.stage).toBe(0)
  })

  it("tomador com pedido pendente espera", () => {
    const step = loanStep(loan({ available_actions: ["cancel"] }))
    expect(step.primary).toBeNull()
    expect(step.secondary).toEqual(["cancel"])
    expect(step.title).toBe("Esperando Marina responder")
  })

  it("aceito mostra a data de busca", () => {
    const step = loanStep(
      loan({ status: "approved", available_actions: ["pickup", "cancel"] })
    )
    expect(step.pill).toBe("Aceito · buscar 22/10")
    expect(step.primary).toBe("pickup")
    expect(step.tone).toBe("approved")
    expect(step.title).toBe("Próximo passo: buscar o item")
    expect(step.hint).toBe(
      "Quando estiver com Furadeira Bosch em mãos, confirme aqui."
    )
  })

  it("em andamento para o dono pede confirmar a devolução", () => {
    const step = loanStep(
      loan({
        status: "in_progress",
        my_role: "lender",
        available_actions: ["return", "dispute"],
      })
    )
    expect(step.pill).toBe("Devolver até 25/10")
    expect(step.primary).toBe("return")
    expect(step.secondary).toEqual(["dispute"])
    expect(step.hint).toBe("Devolução combinada para domingo, 25/10.")
  })

  it("devolvido com avaliação pendente", () => {
    const step = loanStep(
      loan({ status: "returned", available_actions: ["review"] })
    )
    expect(step.pill).toBe("Falta avaliar")
    expect(step.primary).toBe("review")
    expect(step.tone).toBe("done")
  })

  it("devolvido sem avaliação pendente está concluído", () => {
    const step = loanStep(loan({ status: "returned", available_actions: [] }))
    expect(step.pill).toBe("Concluída")
    expect(step.tone).toBe("closed")
    expect(step.primary).toBeNull()
  })

  it("disputa sem ações só mostra a espera", () => {
    const step = loanStep(loan({ status: "disputed", available_actions: [] }))
    expect(step.primary).toBeNull()
    expect(step.secondary).toEqual([])
    expect(step.branch).toBe("disputed")
    expect(step.title).toBe("Em análise pela equipe")
  })

  it("atrasado marca o ramo e a data", () => {
    const step = loanStep(
      loan({ status: "overdue", available_actions: ["dispute"] })
    )
    expect(step.branch).toBe("overdue")
    expect(step.pill).toBe("Atrasado desde 25/10")
    expect(step.title).toBe("Atrasado: devolver até domingo, 25/10")
  })

  it("recusado e cancelado fecham a troca", () => {
    expect(loanStep(loan({ status: "rejected" }))).toMatchObject({
      pill: "Recusado",
      tone: "closed",
      branch: "rejected",
      title: "Pedido recusado",
    })
    expect(loanStep(loan({ status: "cancelled" })).branch).toBe("cancelled")
  })

  it("sem data de devolução não quebra o texto", () => {
    const step = loanStep(
      loan({ status: "in_progress", expected_return_date: null })
    )
    expect(step.pill).toBe("Com o vizinho")
    expect(step.pill).not.toContain("null")
  })

  it("sem primeiro nome usa 'o vizinho' e não presume gênero", () => {
    const waiting = loanStep(
      loan({ lender: { id: "u-marina", first_name: "", avatar: null } })
    )
    expect(waiting.title).toBe("Esperando o vizinho responder")
    expect(waiting.hint).not.toMatch(/\bele\b/)

    const asked = loanStep(
      loan({
        my_role: "lender",
        borrower: { id: "u-ana", first_name: " ", avatar: null },
      })
    )
    expect(asked.hint.startsWith("O vizinho quer pegar")).toBe(true)
  })
})
