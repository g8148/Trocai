import { Figtree, IBM_Plex_Mono } from "next/font/google"
import type { Metadata, Viewport } from "next"

import "./globals.css"
import { Toaster } from "@/components/ui/sonner"
import { THEME_COLOR } from "@/lib/theme"
import { cn } from "@/lib/utils"

const fontSans = Figtree({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-figtree",
})
const fontMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: "600",
  variable: "--font-plex-mono",
})

const title = "Trocai — Empréstimo comunitário de ferramentas"
const description =
  "Conecte-se com sua comunidade para compartilhar ferramentas, serviços e conhecimento de forma colaborativa."

export const metadata: Metadata = {
  applicationName: "Trocai",
  title: {
    default: title,
    template: "%s — Trocai",
  },
  description,
  manifest: "/manifest.json",
  icons: {
    apple: "/icons/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Trocai",
  },
  formatDetection: {
    telephone: false,
  },
}

export const viewport: Viewport = {
  themeColor: THEME_COLOR,
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={cn(
        "antialiased",
        fontMono.variable,
        "font-sans",
        fontSans.variable
      )}
    >
      <body>
        {children}
        <Toaster />
      </body>
    </html>
  )
}
