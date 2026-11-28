# Trocaí — frontend

Next.js 16 (App Router) com React 19, Tailwind CSS 4 e componentes shadcn/ui.
Instruções de execução, variáveis de ambiente, responsividade e PWA estão no
[README principal](../../README.md).

## Estrutura

```
app/
  (app)/        # telas autenticadas: início, busca, itens, trocas, conversas, avisos, perfil
  (auth)/       # entrar, cadastro, recuperação de senha
  (public)/     # sobre, contato, termos e privacidade
  offline/      # página exibida pelo service worker sem conexão
  sw.ts         # service worker do PWA (Serwist)
  globals.css   # tokens de cor e tipografia (única origem das cores)
components/
  ui/           # primitivos shadcn/ui re-estilizados pelos tokens
  trocai/       # componentes de domínio (card de item, status, etapas da troca...)
  shell/        # navegação: barra inferior (celular), menus e layout lista/detalhe
lib/            # acesso à API (server-only), server actions, formatação e regras de tela
public/         # manifest.json, ícones do PWA e imagens de demonstração
scripts/        # geração dos ícones do PWA e verificação de cores
proxy.ts        # proteção de rotas e renovação do token JWT
```

## Comandos

```bash
npm ci                # instala as dependências do package-lock.json
npm run dev           # desenvolvimento (service worker desativado)
npm run build         # build de produção (gera public/sw.js)
npm start             # serve o build de produção
npm run lint          # ESLint
npm run typecheck     # tsc --noEmit
npm test              # Vitest
npm run lint:colors   # falha se houver cor literal fora de app/globals.css
```

## Adicionar componentes shadcn/ui

```bash
npx shadcn@latest add button
```

Os componentes vão para `components/ui/`. Ajuste as cores pelos tokens de
`app/globals.css`, nunca com valores literais.
