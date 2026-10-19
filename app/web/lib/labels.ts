import type { LoanAction } from "./api"

export type { LoanAction }

export type LoanStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "in_progress"
  | "returned"
  | "overdue"
  | "cancelled"
  | "disputed"

export type StatusTone =
  | "pending"
  | "approved"
  | "progress"
  | "overdue"
  | "done"
  | "closed"
  | "disputed"

export const LOAN_STATUS_LABEL: Record<LoanStatus, string> = {
  pending: "Pedido enviado",
  approved: "Aceito",
  in_progress: "Com o vizinho",
  overdue: "Atrasado",
  returned: "Devolvido",
  rejected: "Recusado",
  cancelled: "Cancelado",
  disputed: "Em disputa",
}

export const LOAN_ACTION_LABEL: Record<LoanAction, string> = {
  approve: "Aceitar pedido",
  reject: "Recusar",
  pickup: "Já peguei o item",
  return: "Recebi o item de volta",
  review: "Avaliar a troca",
  cancel: "Cancelar pedido",
  dispute: "Abrir disputa",
}

export const CONDITION_LABEL: Record<string, string> = {
  new: "Novo",
  good: "Bom",
  used: "Usado",
  worn: "Desgastado",
}

export const SEGREGATION_LABEL: Record<string, string> = {
  hobby: "Uso doméstico",
  semi_professional: "Uso frequente",
  professional: "Uso profissional",
}

export const SEGREGATION_HINT: Record<string, string> = {
  hobby: "Para consertos e projetos em casa",
  semi_professional: "Aguenta uso regular",
  professional: "Para obra e trabalho pesado",
}

export const AVAILABILITY_LABEL: Record<string, string> = {
  available: "Disponível",
  borrowed: "Emprestado",
  reserved: "Reservado",
  unavailable: "Pausado",
}

export const NOTIFICATION_TYPE_LABEL: Record<string, string> = {
  loan_request: "Pedido recebido",
  loan_approved: "Pedido aceito",
  loan_rejected: "Pedido recusado",
  return_reminder: "Lembrete de devolução",
  return_overdue: "Devolução atrasada",
  reservation: "Nova reserva",
  new_message: "Nova mensagem",
  review: "Nova avaliação",
  system: "Aviso do Trocai",
}

export function loanStatusLabel(status: string) {
  return LOAN_STATUS_LABEL[status as LoanStatus] ?? status
}
