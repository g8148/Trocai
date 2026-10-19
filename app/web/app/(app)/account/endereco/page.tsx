import { redirect } from "next/navigation"

import { AddressForm } from "@/components/profile/settings-forms"
import { getMe } from "@/lib/api"
import { SettingsPage } from "@/components/profile/settings-page"

export const metadata = { title: "Endereço e distância" }

export default async function AddressPage() {
  const me = await getMe()
  if (!me) redirect("/login")
  return (
    <SettingsPage
      title="Endereço e distância"
      description="Usamos o endereço só para calcular a distância até os itens. Ninguém vê sua rua."
    >
      <AddressForm
        initial={{
          zip_code: me.zip_code ?? "",
          street: me.street ?? "",
          neighborhood: me.neighborhood ?? "",
          city: me.city ?? "",
          state: me.state ?? "",
          search_radius_km: me.search_radius_km,
        }}
        geocodingFailed={me.geocoding_failed}
      />
    </SettingsPage>
  )
}
