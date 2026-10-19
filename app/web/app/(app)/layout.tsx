import { AppHeader } from "@/components/app-header"
import { Footer } from "@/components/footer"
import { BadgesProvider } from "@/components/shell/badges-context"
import { BottomNav } from "@/components/shell/bottom-nav"
import { getBadges, getMe } from "@/lib/api"

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [user, badges] = await Promise.all([getMe(), getBadges()])

  return (
    <BadgesProvider initial={badges}>
      <div className="relative flex min-h-svh flex-col">
        <AppHeader
          user={
            user
              ? {
                  id: user.id,
                  first_name: user.first_name,
                  avatar: user.avatar,
                  status: user.status,
                }
              : null
          }
        />
        <main className="mx-auto w-full max-w-295 flex-1 lg:px-6">
          {children}
        </main>
        <Footer className="hidden lg:block" />
        <BottomNav />
      </div>
    </BadgesProvider>
  )
}
