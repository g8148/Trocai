import { redirect } from "next/navigation"

import { MyItemsTab } from "@/components/profile/my-items-tab"
import { ProfileHeader } from "@/components/profile/profile-header"
import { ReviewsTab } from "@/components/profile/reviews-tab"
import { SettingsList } from "@/components/profile/settings-list"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { getItems, getLoans, getMe, getReviews } from "@/lib/api"

export const metadata = { title: "Perfil" }

export default async function AccountPage() {
  const me = await getMe()
  if (!me) redirect("/login")
  const [items, loans, reviews] = await Promise.all([
    getItems({ owner: "me" }),
    getLoans(),
    getReviews({ reviewed_user: me.id }),
  ])
  const done = loans.filter((loan) => loan.status === "returned").length
  const location = [me.city, me.state].filter(Boolean).join(", ")

  return (
    <div className="flex flex-col gap-6 px-4 py-5 lg:grid lg:grid-cols-12 lg:gap-10 lg:px-0 lg:py-10">
      <div className="flex flex-col gap-6 lg:col-span-7">
        <ProfileHeader
          user={{
            id: me.id,
            first_name: me.first_name || me.username,
            last_initial: me.last_name?.charAt(0),
            avatar: me.avatar,
          }}
          location={location || undefined}
          verified={me.email_verified}
          editHref="/account/editar"
          stats={[
            {
              value: me.average_rating
                ? me.average_rating.toFixed(1).replace(".", ",")
                : "Novo",
              label: "nota como pessoa",
              star: Boolean(me.average_rating),
            },
            {
              value: String(done),
              label: done === 1 ? "troca feita" : "trocas feitas",
            },
            {
              value: String(items.length),
              label: items.length === 1 ? "item seu" : "itens seus",
            },
          ]}
        />
        <Tabs defaultValue="items">
          <TabsList>
            <TabsTrigger value="items">Meus itens ({items.length})</TabsTrigger>
            <TabsTrigger value="reviews">
              Avaliações ({reviews.length})
            </TabsTrigger>
          </TabsList>
          <TabsContent value="items">
            <MyItemsTab items={items} loans={loans} />
          </TabsContent>
          <TabsContent value="reviews">
            <ReviewsTab reviews={reviews} />
          </TabsContent>
        </Tabs>
      </div>
      <div className="lg:col-span-5 lg:pt-2">
        <h2 className="mb-2 hidden text-lg font-bold text-ink lg:block">
          Ajustes
        </h2>
        <SettingsList radius={me.search_radius_km} status={me.status} />
      </div>
    </div>
  )
}
