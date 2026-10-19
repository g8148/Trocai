import { notFound } from "next/navigation"

import { LoanDetail } from "@/components/loan/loan-detail"
import { getLoan, getMe, getMessages } from "@/lib/api"

export default async function LoanPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const [me, loan] = await Promise.all([getMe(), getLoan(id)])
  if (!loan) notFound()
  const messages = loan.conversation ? await getMessages(loan.conversation) : []
  return (
    <LoanDetail
      key={loan.id}
      initialLoan={loan}
      messages={messages}
      meId={me?.id ?? null}
    />
  )
}
