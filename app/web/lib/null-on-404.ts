// Só "não existe" vira null (e a página mostra "não encontrada"). Limite de
// requisições, queda da API e afins sobem para o error.tsx com "Tentar de novo".
export async function nullOn404<T>(
  request: () => Promise<T>
): Promise<T | null> {
  try {
    return await request()
  } catch (error) {
    if ((error as { status?: number }).status === 404) return null
    throw error
  }
}
