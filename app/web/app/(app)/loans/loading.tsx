import { LoanRowSkeleton } from "@/components/trocai/skeletons"

export default function LoansLoading() {
  return (
    <div aria-busy="true" aria-label="Carregando">
      <LoanRowSkeleton />
      <LoanRowSkeleton />
      <LoanRowSkeleton />
    </div>
  )
}
