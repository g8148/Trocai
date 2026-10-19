import { redirect } from "next/navigation"

import { EditProfileForm } from "@/components/profile/settings-forms"
import { getMe } from "@/lib/api"
import { SettingsPage } from "@/components/profile/settings-page"

export const metadata = { title: "Editar perfil" }

export default async function EditProfilePage() {
  const me = await getMe()
  if (!me) redirect("/login")
  return (
    <SettingsPage
      title="Editar perfil"
      description="Vizinhos veem só seu primeiro nome e a inicial do sobrenome."
    >
      <EditProfileForm
        user={{
          id: me.id,
          first_name: me.first_name,
          last_name: me.last_name,
          username: me.username,
          email: me.email,
          phone: me.phone ?? "",
          avatar: me.avatar,
        }}
      />
    </SettingsPage>
  )
}
