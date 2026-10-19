import { ConversationList } from "@/components/chat/conversation-list"
import { SplitShell } from "@/components/shell/split-shell"
import { getConversations, getLoans, getMe } from "@/lib/api"

export const metadata = { title: "Conversas" }

export default async function ChatLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [conversations, me, loans] = await Promise.all([
    getConversations(),
    getMe(),
    getLoans(),
  ])
  // O backend não diz a troca de cada conversa: casa pela conversa da troca
  // mais recente, que é a que a tela da troca mostra.
  const loanByConversation: Record<string, string> = {}
  for (const loan of loans) {
    if (loan.conversation && !loanByConversation[loan.conversation])
      loanByConversation[loan.conversation] = loan.id
  }
  return (
    <SplitShell
      list={
        <ConversationList
          conversations={conversations}
          meId={me?.id ?? null}
          loanByConversation={loanByConversation}
        />
      }
    >
      {children}
    </SplitShell>
  )
}
