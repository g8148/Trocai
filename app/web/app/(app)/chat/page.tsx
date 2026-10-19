import { MessageCircle } from "lucide-react"

import { EmptyState } from "@/components/trocai/empty-state"

export default function ChatIndexPage() {
  return (
    <div className="flex h-full items-center justify-center p-8">
      <EmptyState
        icon={MessageCircle}
        title="Escolha uma conversa"
        className="w-full max-w-lg"
      />
    </div>
  )
}
