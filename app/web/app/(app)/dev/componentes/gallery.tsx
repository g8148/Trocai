"use client"

import { Inbox, Plus, Search } from "lucide-react"
import { useState } from "react"

import { DistanceChip } from "@/components/trocai/distance-chip"
import { EmptyState } from "@/components/trocai/empty-state"
import { ItemCard } from "@/components/trocai/item-card"
import { LoanTimeline } from "@/components/trocai/loan-timeline"
import { NeighborBadge } from "@/components/trocai/neighbor-badge"
import { NextStepCard } from "@/components/trocai/next-step-card"
import { NotificationRow } from "@/components/trocai/notification-row"
import { Rating } from "@/components/trocai/rating"
import {
  ItemCardSkeleton,
  LoanRowSkeleton,
  NotificationRowSkeleton,
} from "@/components/trocai/skeletons"
import { StatusPill } from "@/components/trocai/status-pill"
import { Wordmark } from "@/components/trocai/wordmark"
import { UserAvatar } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import type { ItemSummary, LoanEntry, NotificationEntry } from "@/lib/api"
import type { LoanAction } from "@/lib/labels"

const NOW = new Date().toISOString()

function loan(overrides: Partial<LoanEntry>): LoanEntry {
  return {
    id: "loan",
    item: "item",
    item_name: "Furadeira de impacto Bosch 700 W",
    item_cover: null,
    item_owner_id: "u-marina",
    borrower: { id: "u-ana", username: "ana", first_name: "Ana", avatar: null },
    lender: {
      id: "u-marina",
      username: "marina",
      first_name: "Marina",
      avatar: null,
    },
    conversation: null,
    available_actions: [],
    my_role: "borrower",
    status: "pending",
    pickup_date: "2026-10-22",
    expected_return_date: "2026-10-25",
    actual_return_date: null,
    borrower_notes: "",
    lender_notes: "",
    requested_at: NOW,
    updated_at: NOW,
    ...overrides,
  }
}

const LOANS: { label: string; loan: LoanEntry }[] = [
  {
    label: "pendente · dono",
    loan: loan({ my_role: "lender", available_actions: ["approve", "reject"] }),
  },
  {
    label: "pendente · tomador",
    loan: loan({ available_actions: ["cancel"] }),
  },
  {
    label: "aceito · tomador",
    loan: loan({ status: "approved", available_actions: ["pickup", "cancel"] }),
  },
  {
    label: "aceito · dono",
    loan: loan({
      status: "approved",
      my_role: "lender",
      available_actions: ["cancel"],
    }),
  },
  {
    label: "em andamento · dono",
    loan: loan({
      status: "in_progress",
      my_role: "lender",
      available_actions: ["return", "dispute"],
    }),
  },
  {
    label: "em andamento · tomador",
    loan: loan({ status: "in_progress", available_actions: ["dispute"] }),
  },
  {
    label: "atrasado · tomador",
    loan: loan({ status: "overdue", available_actions: ["dispute"] }),
  },
  {
    label: "atrasado · dono",
    loan: loan({
      status: "overdue",
      my_role: "lender",
      available_actions: ["return", "dispute"],
    }),
  },
  {
    label: "devolvido · falta avaliar",
    loan: loan({ status: "returned", available_actions: ["review"] }),
  },
  { label: "devolvido · concluída", loan: loan({ status: "returned" }) },
  { label: "recusado", loan: loan({ status: "rejected" }) },
  { label: "cancelado", loan: loan({ status: "cancelled" }) },
  { label: "disputa", loan: loan({ status: "disputed" }) },
]

const NOTIFICATION_TYPES = [
  ["loan_request", "Joel quer pegar seu cortador de grama de 25 a 27/10"],
  ["loan_approved", "Marina aceitou seu pedido da furadeira"],
  ["loan_rejected", "Rita não pode emprestar a esmerilhadeira nessas datas"],
  ["return_reminder", "Devolva a escada do Joel até quinta, 23/10"],
  ["return_overdue", "A devolução da escada está atrasada"],
  ["reservation", "O nível a laser do Tiago está disponível de novo"],
  ["new_message", "Nova mensagem de Marina"],
  ["review", "Joel avaliou a troca"],
  ["system", "Empréstimo em disputa"],
] as const

function notification(index: number, read: boolean): NotificationEntry {
  const [type, title] = NOTIFICATION_TYPES[index]
  return {
    id: `${type}-${read}`,
    type,
    title,
    message: read ? "" : "Toque para ver a troca.",
    is_read: read,
    related_object_type: "loan",
    related_object_id: "loan",
    created_at: new Date(Date.now() - index * 3_600_000 * 7).toISOString(),
  }
}

const OWNER = {
  id: "u-marina",
  username: "marina",
  first_name: "Marina",
  last_initial: "S",
  city: "Joaçaba",
  avatar: null,
}

function item(overrides: Partial<ItemSummary>): ItemSummary {
  return {
    id: "item",
    name: "Furadeira de impacto",
    description: "",
    owner: OWNER,
    subcategory: null,
    subcategory_name: null,
    category_name: null,
    category_type: "tool",
    segregation: "hobby",
    condition: "good",
    estimated_value: null,
    availability: "available",
    allow_reservation: true,
    is_active: true,
    times_borrowed: 0,
    cover_image: null,
    average_rating: 4.7,
    review_count: 12,
    distance_km: 0.5,
    within_radius: true,
    images: [],
    created_at: NOW,
    updated_at: NOW,
    ...overrides,
  }
}

const ITEMS: ItemSummary[] = [
  item({ id: "a", cover_image: "/demo-items/furadeira-bosch-usada.png" }),
  item({
    id: "b",
    name: "Escada de alumínio, 7 degraus",
    distance_km: 1.5,
    availability: "borrowed",
  }),
  item({
    id: "c",
    name: "Kit completo de pintura residencial com rolos, bandejas, extensor e lona de proteção grande",
    distance_km: 6,
    within_radius: false,
    average_rating: null,
    review_count: 0,
  }),
  item({
    id: "d",
    name: "Esmerilhadeira angular",
    distance_km: null,
    within_radius: null,
    availability: "unavailable",
  }),
]

function Section({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-4 border-t border-line pt-6">
      <h2 className="text-2xl font-bold text-ink">{title}</h2>
      {children}
    </section>
  )
}

function LoanDemo({ label, loan }: { label: string; loan: LoanEntry }) {
  const [pending, setPending] = useState<LoanAction | null>(null)
  const onAction = (action: LoanAction) => {
    setPending(action)
    window.setTimeout(() => setPending(null), 1500)
  }
  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-lg border border-line p-4">
      <p className="text-sm font-semibold text-ink-3">{label}</p>
      <StatusPill loan={loan} />
      <NextStepCard loan={loan} onAction={onAction} pendingAction={pending}>
        <LoanTimeline loan={loan} variant="bar" />
      </NextStepCard>
      <LoanTimeline loan={loan} variant="full" />
    </div>
  )
}

export function ComponentGallery() {
  const [pending, setPending] = useState(false)

  return (
    <div className="flex flex-col gap-10 px-4 py-8 lg:px-0">
      <div className="flex flex-col gap-2">
        <Wordmark size="lg" />
        <h1 className="text-3xl font-extrabold tracking-tight text-ink">
          Componentes
        </h1>
      </div>

      <Section title="Botões">
        <div className="flex flex-wrap gap-3">
          <Button>Primário</Button>
          <Button variant="secondary">Secundário</Button>
          <Button variant="ghost">Fantasma</Button>
          <Button variant="danger">Perigo</Button>
          <Button variant="link">Link</Button>
          <Button size="lg">
            <Plus aria-hidden />
            Emprestar um item
          </Button>
          <Button size="icon" variant="secondary" aria-label="Buscar">
            <Search aria-hidden />
          </Button>
          <Button
            size="lg"
            pending={pending}
            pendingLabel="Aceitando..."
            onClick={() => {
              setPending(true)
              window.setTimeout(() => setPending(false), 2000)
            }}
          >
            Aceitar pedido
          </Button>
        </div>
      </Section>

      <Section title="Campos">
        <div className="grid gap-6 lg:grid-cols-2">
          <Field label="Nome do item" hint="Ex.: Furadeira de impacto Bosch">
            <Input placeholder="O que você vai emprestar?" />
          </Field>
          <Field label="CEP" error="Informe um CEP válido.">
            <Input defaultValue="8960" />
          </Field>
        </div>
      </Section>

      <Section title="Distância, nota e vizinho">
        <div className="flex flex-wrap items-center gap-6">
          <DistanceChip km={0.5} within />
          <DistanceChip km={1.5} within />
          <DistanceChip km={6} within={false} />
          <DistanceChip km={null} within={null} />
          <Rating avg={4.66} count={12} />
          <Rating avg={4.66} count={12} size="lg" />
          <Rating avg={null} count={0} />
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {["a1", "b2", "c3", "d4", "e5", "f6"].map((id, index) => (
            <UserAvatar
              key={id}
              user={{
                id,
                first_name: ["Ana", "Bruno", "Clara", "Davi", "Eva", "Fábio"][
                  index
                ],
                avatar: null,
              }}
            />
          ))}
          <UserAvatar
            user={{ id: "x", first_name: "Marina", avatar: null }}
            size="lg"
          />
        </div>
        <div className="max-w-md">
          <NeighborBadge
            user={{
              id: "u-marina",
              first_name: "Marina",
              last_initial: "S",
              avatar: null,
              city: "Joaçaba",
            }}
            rating={4.8}
            href="#"
          />
        </div>
      </Section>

      <Section title="Trocas: etapa, próximo passo e linha do tempo">
        <div className="grid gap-4 lg:grid-cols-3">
          {LOANS.map(({ label, loan }) => (
            <LoanDemo key={label} label={label} loan={loan} />
          ))}
        </div>
      </Section>

      <Section title="Avisos">
        <div className="grid gap-2 lg:grid-cols-2">
          {NOTIFICATION_TYPES.map((_, index) => (
            <NotificationRow
              key={index}
              notification={notification(index, index % 2 === 1)}
              actions={
                index === 0 ? (
                  <>
                    <Button size="sm">Aceitar</Button>
                    <Button size="sm" variant="secondary">
                      Recusar
                    </Button>
                  </>
                ) : undefined
              }
            />
          ))}
        </div>
      </Section>

      <Section title="Itens">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
          {ITEMS.map((entry, index) => (
            <ItemCard
              key={entry.id}
              item={entry}
              reason={index === 0 ? "Você já pegou furadeiras" : undefined}
            />
          ))}
        </div>
        <div className="flex max-w-md flex-col divide-y divide-line">
          {ITEMS.map((entry, index) => (
            <ItemCard
              key={entry.id}
              item={entry}
              variant="row"
              reason={index === 1 ? "Perto de você" : undefined}
            />
          ))}
        </div>
      </Section>

      <Section title="Vazio e carregando">
        <EmptyState
          icon={Inbox}
          title="Você ainda não tem trocas"
          action={{ label: "Procurar itens perto de você", href: "/" }}
        />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <ItemCardSkeleton />
          <ItemCardSkeleton />
        </div>
        <LoanRowSkeleton />
        <NotificationRowSkeleton />
      </Section>
    </div>
  )
}
