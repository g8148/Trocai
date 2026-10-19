import { PasswordForm } from "@/components/profile/settings-forms"
import { SettingsPage } from "@/components/profile/settings-page"

export const metadata = { title: "Senha e segurança" }

export default function SecurityPage() {
  return (
    <SettingsPage
      title="Senha e segurança"
      description="Use pelo menos 8 caracteres, misturando letras e números."
    >
      <PasswordForm />
    </SettingsPage>
  )
}
