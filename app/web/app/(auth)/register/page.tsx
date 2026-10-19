import { Ficha } from "@/components/auth/ficha"
import { RegisterFlow } from "@/components/forms/register-flow"

export const metadata = { title: "Criar conta" }

export default function RegisterPage() {
  return (
    <Ficha label="CADASTRO DO VIZINHO">
      <div className="pt-4">
        <RegisterFlow />
      </div>
    </Ficha>
  )
}
