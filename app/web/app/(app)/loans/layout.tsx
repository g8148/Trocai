import { LoanList } from "@/components/loan/loan-list"
import { LoansShell } from "@/components/loan/loans-shell"
import { getLoans } from "@/lib/api"

export const metadata = { title: "Minhas trocas" }

export default async function LoansLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const loans = await getLoans()
  return <LoansShell list={<LoanList loans={loans} />}>{children}</LoansShell>
}
