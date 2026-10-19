import { LoanList } from "@/components/loan/loan-list"
import { SplitShell } from "@/components/shell/split-shell"
import { getLoans } from "@/lib/api"

export const metadata = { title: "Minhas trocas" }

export default async function LoansLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const loans = await getLoans()
  return <SplitShell list={<LoanList loans={loans} />}>{children}</SplitShell>
}
