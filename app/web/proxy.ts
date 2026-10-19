import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

import { proxyHeadersFor } from "@/lib/client-ip"
import { loginRedirectPath } from "@/lib/login-redirect"

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"
const ACCESS_MAX_AGE = 30 * 60

const AUTH_ONLY = ["/login", "/register", "/forgot-password", "/reset-password"]
const PROTECTED_PREFIXES = [
  "/search",
  "/items",
  "/loans",
  "/chat",
  "/account",
  "/users",
  "/notifications",
  "/reports",
  "/reviews",
]

async function tryRefresh(
  refreshToken: string,
  request: NextRequest
): Promise<string | null> {
  try {
    const res = await fetch(`${API_URL}/api/auth/token/refresh/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...proxyHeadersFor(
          (name) => request.headers.get(name),
          process.env.TROCAI_PROXY_TOKEN
        ),
      },
      body: JSON.stringify({ refresh: refreshToken }),
    })
    if (!res.ok) return null
    const { access } = await res.json()
    return access ?? null
  } catch {
    return null
  }
}

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const accessToken = request.cookies.get("trocai_access")?.value
  const refreshToken = request.cookies.get("trocai_refresh")?.value

  const isProtectedRoute =
    pathname === "/" ||
    PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix))
  const isAuthOnly = AUTH_ONLY.some((path) => pathname.startsWith(path))

  if (isProtectedRoute && !accessToken) {
    const toLogin = new URL(
      loginRedirectPath(pathname, request.nextUrl.search),
      request.url
    )
    if (!refreshToken) {
      return NextResponse.redirect(toLogin)
    }

    const newAccess = await tryRefresh(refreshToken, request)
    if (!newAccess) {
      return NextResponse.redirect(toLogin)
    }

    const response = NextResponse.next()
    response.cookies.set("trocai_access", newAccess, {
      httpOnly: false,
      sameSite: "lax",
      maxAge: ACCESS_MAX_AGE,
      path: "/",
    })
    return response
  }

  if (isAuthOnly && accessToken) {
    return NextResponse.redirect(new URL("/", request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
}
