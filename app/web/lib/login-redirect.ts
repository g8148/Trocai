// Para onde mandar quem chega sem sessão: o login, lembrando a página pedida.
export function loginRedirectPath(pathname: string, search: string) {
  if (pathname === "/") return "/login"
  return `/login?next=${encodeURIComponent(`${pathname}${search}`)}`
}
