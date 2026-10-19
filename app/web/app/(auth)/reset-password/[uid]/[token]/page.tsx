import { ResetPasswordForm } from "@/components/auth/reset-password-form"

export const metadata = { title: "Nova senha" }

export default async function ResetPasswordPage({
  params,
}: {
  params: Promise<{ uid: string; token: string }>
}) {
  const { uid, token } = await params
  return <ResetPasswordForm uid={uid} token={token} />
}
