import { Flag } from "lucide-react"

import { ReportForm, type ReportTarget } from "@/components/forms/report-form"
import { EmptyState } from "@/components/trocai/empty-state"
import { getItem, getLoan, getPublicUser } from "@/lib/api"
import { firstNameWithInitial } from "@/lib/format"

export const metadata = { title: "Denunciar" }

async function resolveTarget(
  params: Record<string, string | undefined>
): Promise<[ReportTarget, string] | null> {
  if (params.item) {
    const item = await getItem(params.item)
    return item
      ? [{ kind: "item", id: item.id, label: item.name }, `/items/${item.id}`]
      : null
  }
  if (params.loan) {
    const loan = await getLoan(params.loan)
    return loan
      ? [
          { kind: "loan", id: loan.id, label: `Troca de ${loan.item_name}` },
          `/loans/${loan.id}`,
        ]
      : null
  }
  if (params.user) {
    const user = await getPublicUser(params.user)
    return user
      ? [
          {
            kind: "user",
            id: user.id,
            label: firstNameWithInitial(user.first_name, user.last_initial),
          },
          `/users/${user.id}`,
        ]
      : null
  }
  return null
}

export default async function NewReportPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>
}) {
  const resolved = await resolveTarget(await searchParams)
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-5 lg:px-0 lg:py-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold tracking-tight text-ink">
          Denunciar um problema
        </h1>
        <p className="text-base text-ink-2">
          A equipe analisa cada caso com cuidado e sigilo.
        </p>
      </div>
      {resolved ? (
        <ReportForm target={resolved[0]} back={resolved[1]} />
      ) : (
        <EmptyState
          icon={Flag}
          title="Comece pela página certa"
          description="Use “Denunciar” no item, no perfil ou na troca para sabermos do que se trata."
          action={{ label: "Voltar ao início", href: "/" }}
        />
      )}
    </div>
  )
}
