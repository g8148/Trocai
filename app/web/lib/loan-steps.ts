import type { LoanEntry } from "./api"
import { formatShortDate, formatWeekdayDate } from "./format"
import {
  LOAN_STATUS_LABEL,
  type LoanAction,
  type LoanStatus,
  type StatusTone,
} from "./labels"

export type LoanBranch = "rejected" | "cancelled" | "overdue" | "disputed"

export interface LoanStep {
  pill: string
  tone: StatusTone
  title: string
  hint: string
  primary: LoanAction | null
  secondary: LoanAction[]
  stage: 0 | 1 | 2 | 3 | 4
  branch: LoanBranch | null
}

const PRIMARY_ORDER: LoanAction[] = ["approve", "pickup", "return", "review"]
const SECONDARY_ORDER: LoanAction[] = ["reject", "cancel", "dispute"]

export function loanStep(loan: LoanEntry): LoanStep {
  const actions = loan.available_actions ?? []
  const primary =
    PRIMARY_ORDER.find((action) => actions.includes(action)) ?? null
  const secondary = SECONDARY_ORDER.filter((action) => actions.includes(action))
  const isLender = loan.my_role === "lender"
  const otherName = (
    isLender ? loan.borrower.first_name : loan.lender.first_name
  )?.trim()
  const other = otherName || "o vizinho"
  const Other = otherName || "O vizinho"
  const item = loan.item_name ?? "o item"
  const pickup = formatShortDate(loan.pickup_date)
  const expected = loan.expected_return_date
  const returnBy = expected
    ? `devolver até ${formatWeekdayDate(expected)}`
    : "devolver o item"
  const base = { primary, secondary }

  switch (loan.status as LoanStatus) {
    case "pending":
      return {
        ...base,
        pill: LOAN_STATUS_LABEL.pending,
        tone: "pending",
        stage: 0,
        branch: null,
        ...(isLender
          ? {
              title: "Próximo passo: responder o pedido",
              hint: expected
                ? `${Other} quer pegar de ${pickup} a ${formatShortDate(expected)}.`
                : `${Other} quer pegar a partir de ${pickup}.`,
            }
          : {
              title: `Esperando ${other} responder`,
              hint: "Você recebe um aviso assim que houver resposta.",
            }),
      }
    case "approved":
      return {
        ...base,
        pill: `Aceito · buscar ${pickup}`,
        tone: "approved",
        stage: 2,
        branch: null,
        ...(isLender
          ? {
              title: `Esperando ${other} buscar`,
              hint: "Combine o horário pela conversa.",
            }
          : {
              title: "Próximo passo: buscar o item",
              hint: `Quando estiver com ${item} em mãos, confirme aqui.`,
            }),
      }
    case "in_progress":
    case "overdue": {
      const overdue = loan.status === "overdue"
      const title = isLender
        ? "quando receber de volta, confirme aqui"
        : returnBy
      const hint = isLender
        ? expected
          ? `Devolução combinada para ${formatWeekdayDate(expected)}.`
          : "Combine a devolução pela conversa."
        : "Combine a devolução pela conversa."
      return {
        ...base,
        pill: overdue
          ? expected
            ? `Atrasado desde ${formatShortDate(expected)}`
            : LOAN_STATUS_LABEL.overdue
          : expected
            ? `Devolver até ${formatShortDate(expected)}`
            : LOAN_STATUS_LABEL.in_progress,
        tone: overdue ? "overdue" : "progress",
        stage: 3,
        branch: overdue ? "overdue" : null,
        title: overdue
          ? `Atrasado: ${title}`
          : title.charAt(0).toUpperCase() + title.slice(1),
        hint,
      }
    }
    case "returned":
      return actions.includes("review")
        ? {
            ...base,
            pill: "Falta avaliar",
            tone: "done",
            stage: 4,
            branch: null,
            title: "Como foi a troca?",
            hint: "Sua avaliação ajuda outros vizinhos.",
          }
        : {
            ...base,
            pill: "Concluída",
            tone: "closed",
            stage: 4,
            branch: null,
            title: "Troca concluída",
            hint: "Obrigado por cuidar bem.",
          }
    case "disputed":
      return {
        ...base,
        pill: LOAN_STATUS_LABEL.disputed,
        tone: "disputed",
        stage: 3,
        branch: "disputed",
        title: "Em análise pela equipe",
        hint: "Vamos olhar a conversa e responder por aviso.",
      }
    case "rejected":
    case "cancelled": {
      const rejected = loan.status === "rejected"
      return {
        ...base,
        pill: rejected
          ? LOAN_STATUS_LABEL.rejected
          : LOAN_STATUS_LABEL.cancelled,
        tone: "closed",
        stage: 0,
        branch: rejected ? "rejected" : "cancelled",
        title: rejected ? "Pedido recusado" : "Pedido cancelado",
        hint: "",
      }
    }
    default:
      return {
        ...base,
        pill: loan.status,
        tone: "closed",
        stage: 0,
        branch: null,
        title: loan.status,
        hint: "",
      }
  }
}
