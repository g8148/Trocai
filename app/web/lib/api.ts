import "server-only"

import { cache } from "react"

import { getAccessToken, getCurrentUser, type AuthUser } from "./auth"
import type { BookedRange } from "./booked"
import { nullOn404 } from "./null-on-404"
import { proxyHeaders } from "./proxy-headers"

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"

export interface AppUser extends AuthUser {
  cpf: string
  phone: string
  zip_code: string
  street: string
  neighborhood: string
  city: string
  state: string
  latitude: string | null
  longitude: string | null
  geocoding_failed: boolean
  search_radius_km: number
  status: "available" | "away" | "blocked"
  email_verified: boolean
  phone_verified: boolean
  average_rating: number | null
}

// Só o que o cabeçalho precisa mostrar: o layout serializa estas props no
// HTML de toda página, então nada além disso pode ir junto.
export type HeaderUser = Pick<
  AppUser,
  "id" | "first_name" | "avatar" | "status"
>

export interface Badges {
  notifications_unread: number
  loans_action_needed: number
}

export interface ApiListResponse<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export interface CategoryOption {
  id: string
  name: string
}

export interface CategoryGroup {
  id: string
  name: string
  type: "tool" | "service"
  icon: string
  subcategories: CategoryOption[]
}

export interface ItemOwner {
  id: string
  first_name: string
  last_initial: string
  avatar: string | null
  city: string
}

export interface ItemImage {
  id: string
  image: string
  is_cover: boolean
}

export interface ItemSummary {
  id: string
  name: string
  description: string
  owner: ItemOwner
  subcategory: string | null
  subcategory_name: string | null
  category_name: string | null
  category_type: "tool" | "service" | null
  segregation: string
  condition: string
  estimated_value: string | null
  availability: string
  allow_reservation: boolean
  is_active: boolean
  // Só no detalhe: períodos ocupados, para o calendário do pedido.
  booked_ranges?: BookedRange[]
  times_borrowed: number
  cover_image: string | null
  average_rating: number | null
  review_count: number
  // Só vêm preenchidos na listagem com nearby; nos demais casos são null.
  distance_km: number | null
  within_radius: boolean | null
  images: ItemImage[]
  created_at: string
  updated_at: string
}

export interface NotificationEntry {
  id: string
  type: string
  title: string
  message: string
  is_read: boolean
  related_object_type: string
  related_object_id: string | null
  created_at: string
}

export interface ChatParticipant {
  id: string
  first_name: string
  avatar: string | null
}

export interface MessageEntry {
  id: string
  conversation: string
  sender: ChatParticipant
  content: string
  is_read: boolean
  created_at: string
}

export interface ConversationEntry {
  id: string
  participants: ChatParticipant[]
  item: string | null
  item_name: string | null
  last_message: MessageEntry | null
  created_at: string
  updated_at: string
}

export type LoanAction =
  "approve" | "reject" | "pickup" | "return" | "review" | "cancel" | "dispute"

export interface LoanEntry {
  id: string
  item: string
  item_name: string | null
  item_cover: string | null
  item_owner_id: string
  borrower: ChatParticipant
  lender: ChatParticipant
  conversation: string | null
  available_actions: LoanAction[]
  my_role: "lender" | "borrower"
  status: string
  pickup_date: string
  expected_return_date: string | null
  actual_return_date: string | null
  borrower_notes: string
  lender_notes: string
  requested_at: string
  updated_at: string
}

export interface ReviewEntry {
  id: string
  loan: string
  reviewer: ChatParticipant
  reviewed_user: ChatParticipant
  item_rating: number
  user_rating: number
  description: string
  image: string | null
  created_at: string
}

type ApiRequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "DELETE"
  auth?: boolean
  body?: FormData | Record<string, unknown>
}

const FIELD_LABELS: Record<string, string> = {
  non_field_errors: "Formulário",
  name: "Nome",
  description: "Descrição",
  subcategory: "Subcategoria",
  condition: "Condição",
  segregation: "Segregação",
  estimated_value: "Valor estimado",
  allow_reservation: "Reservas",
  image_urls: "Fotos",
  email: "E-mail",
  username: "Usuário",
  password: "Senha",
  password1: "Senha",
  password2: "Confirmação de senha",
}

function formatFieldLabel(key: string) {
  if (FIELD_LABELS[key]) {
    return FIELD_LABELS[key]
  }

  return key
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ")
}

function collectErrorMessages(detail: unknown, path?: string): string[] {
  if (typeof detail === "string") {
    return [path ? `${path}: ${detail}` : detail]
  }

  if (Array.isArray(detail)) {
    return detail.flatMap((entry) => collectErrorMessages(entry, path))
  }

  if (detail && typeof detail === "object") {
    return Object.entries(detail as Record<string, unknown>).flatMap(
      ([key, value]) => collectErrorMessages(value, formatFieldLabel(key))
    )
  }

  return []
}

// Erro da API com as mensagens por campo, para os formulários mostrarem
// cada uma sob o campo certo.
export class ApiError extends Error {
  fields: Record<string, string>
  status: number

  constructor(message: string, detail: unknown, status = 0) {
    super(message)
    this.status = status
    this.fields = {}
    if (detail && typeof detail === "object" && !Array.isArray(detail)) {
      for (const [key, value] of Object.entries(
        detail as Record<string, unknown>
      )) {
        const [first] = collectErrorMessages(value)
        if (first) this.fields[key] = first
      }
    }
  }
}

function normalizeErrorMessage(detail: unknown) {
  const [firstMessage] = collectErrorMessages(detail)
  return firstMessage ?? "Não foi possível concluir a requisição."
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const { method = "GET", auth = true, body } = options
  const headers = new Headers()

  if (!(body instanceof FormData)) {
    headers.set("Content-Type", "application/json")
  }

  for (const [name, value] of Object.entries(await proxyHeaders())) {
    headers.set(name, value)
  }

  if (auth) {
    const accessToken = await getAccessToken()
    if (accessToken) {
      headers.set("Authorization", `Bearer ${accessToken}`)
    }
  }

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    cache: "no-store",
    body:
      method === "GET" || body === undefined
        ? undefined
        : body instanceof FormData
          ? body
          : JSON.stringify(body ?? {}),
  })

  if (!res.ok) {
    let detail: unknown = null
    try {
      detail = await res.json()
    } catch {
      detail = null
    }
    throw new ApiError(normalizeErrorMessage(detail), detail, res.status)
  }

  if (res.status === 204) {
    return null as T
  }

  // Algumas respostas 200 vêm sem corpo (ex.: transições de empréstimo).
  // Ler como texto e só parsear se houver conteúdo evita "Unexpected end of JSON input".
  const text = await res.text()
  return text ? (JSON.parse(text) as T) : (null as T)
}

async function safeRequest<T>(request: () => Promise<T>, fallback: T) {
  try {
    return await request()
  } catch {
    return fallback
  }
}

export const getMe = cache(async () => {
  const fallback = await getCurrentUser()
  return safeRequest<AppUser | null>(
    () => apiRequest<AppUser>("/api/accounts/me/"),
    (fallback as AppUser | null) ?? null
  )
})

export type ItemQuery = {
  search?: string
  type?: "tool" | "service"
  category?: string
  subcategory?: string
  owner?: string
  condition?: string
  availability?: string
  segregation?: string
  nearby?: boolean
  within?: boolean
}

// Lista paginada com o total, para contadores ("57 itens").
export async function getItemsPage(query: ItemQuery = {}, pageSize = 20) {
  const params = new URLSearchParams({ page_size: String(pageSize) })
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === "" || value === false) continue
    params.set(key, value === true ? "1" : String(value))
  }

  const response = await safeRequest<ApiListResponse<ItemSummary>>(
    () => apiRequest<ApiListResponse<ItemSummary>>(`/api/items/?${params}`),
    { count: 0, next: null, previous: null, results: [] }
  )

  return { results: response.results, count: response.count }
}

// Até 100 itens (o máximo da API): listas mostradas inteiras, como "Meus itens".
export async function getItems(query: ItemQuery = {}) {
  return (await getItemsPage(query, 100)).results
}

export type RecommendationCode =
  "because_borrowed" | "also_borrowed" | "similar_nearby" | "popular_nearby"

export type RecommendedItem = ItemSummary & {
  reason: { code: RecommendationCode; label: string }
}

export async function getRecommended() {
  return safeRequest<{
    mode: "personal" | "popular"
    results: RecommendedItem[]
  }>(() => apiRequest(`/api/items/recommended/`), {
    mode: "popular",
    results: [],
  })
}

export async function getSimilarItems(id: string) {
  const response = await safeRequest<{ results: RecommendedItem[] }>(
    () => apiRequest(`/api/items/${encodeURIComponent(id)}/similar/`),
    { results: [] }
  )
  return response.results
}

// Cacheado por requisição: layout, metadata e página pedem o mesmo objeto.
export const getItem = cache((id: string) =>
  nullOn404(() =>
    apiRequest<ItemSummary>(`/api/items/${encodeURIComponent(id)}/`)
  )
)

export async function getCategories(type?: "tool" | "service") {
  const query = type ? `?type=${type}` : ""
  const response = await safeRequest<
    ApiListResponse<CategoryGroup> | CategoryGroup[]
  >(
    () =>
      apiRequest<ApiListResponse<CategoryGroup> | CategoryGroup[]>(
        `/api/items/categories/${query}`
      ),
    []
  )

  if (Array.isArray(response)) {
    return response
  }

  return response.results ?? []
}

export async function getNotifications() {
  const response = await safeRequest<ApiListResponse<NotificationEntry>>(
    () =>
      apiRequest<ApiListResponse<NotificationEntry>>(
        "/api/notifications/?page_size=100"
      ),
    { count: 0, next: null, previous: null, results: [] }
  )
  return response.results
}

export async function getConversations() {
  const response = await safeRequest<ApiListResponse<ConversationEntry>>(
    () =>
      apiRequest<ApiListResponse<ConversationEntry>>(
        "/api/chat/?page_size=100"
      ),
    { count: 0, next: null, previous: null, results: [] }
  )
  return response.results
}

// Cacheado por requisição: layout, metadata e página pedem o mesmo objeto.
export const getConversation = cache((id: string) =>
  nullOn404(() =>
    apiRequest<ConversationEntry>(`/api/chat/${encodeURIComponent(id)}/`)
  )
)

// A conversa vem inteira (sem paginação), em ordem de envio.
export async function getMessages(conversationId: string) {
  return safeRequest<MessageEntry[]>(
    () => apiRequest<MessageEntry[]>(`/api/chat/${conversationId}/messages/`),
    []
  )
}

export async function getLoans() {
  const response = await safeRequest<ApiListResponse<LoanEntry>>(
    () => apiRequest<ApiListResponse<LoanEntry>>("/api/loans/?page_size=100"),
    { count: 0, next: null, previous: null, results: [] }
  )
  return response.results
}

export async function getReviews(params?: {
  item?: string
  reviewed_user?: string
  reviewer?: string
}) {
  const query = new URLSearchParams()
  if (params?.item) query.set("item", params.item)
  if (params?.reviewed_user) query.set("reviewed_user", params.reviewed_user)
  if (params?.reviewer) query.set("reviewer", params.reviewer)
  const qs = query.toString()
  const response = await safeRequest<ApiListResponse<ReviewEntry>>(
    () =>
      apiRequest<ApiListResponse<ReviewEntry>>(
        `/api/reviews/${qs ? `?${qs}` : ""}`
      ),
    { count: 0, next: null, previous: null, results: [] }
  )
  return response.results
}

export const getBadges = cache(async () => {
  return safeRequest<Badges>(
    () => apiRequest<Badges>("/api/accounts/me/badges/"),
    {
      notifications_unread: 0,
      loans_action_needed: 0,
    }
  )
})

export interface PublicUser {
  id: string
  first_name: string
  last_initial: string
  avatar: string | null
  city: string
  state: string
  date_joined: string
  status: AppUser["status"]
  lender_rating: number | null
  lender_review_count: number
  borrower_rating: number | null
  borrower_review_count: number
}

// Cacheado por requisição: layout, metadata e página pedem o mesmo objeto.
export const getPublicUser = cache((id: string) =>
  nullOn404(() =>
    apiRequest<PublicUser>(`/api/accounts/${encodeURIComponent(id)}/`)
  )
)

// Cacheado por requisição: layout, metadata e página pedem o mesmo objeto.
export const getLoan = cache((id: string) =>
  nullOn404(() =>
    apiRequest<LoanEntry>(`/api/loans/${encodeURIComponent(id)}/`)
  )
)
