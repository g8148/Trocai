# Trocaí

Plataforma de empréstimo de ferramentas e serviços comunitários. Projeto acadêmico do curso de Análise e Desenvolvimento de Sistemas da UNOESC.

## Stack

| Camada   | Tecnologia                                                     |
| -------- | -------------------------------------------------------------- |
| Frontend | Next.js 16.1.6 · npm (package-lock.json)                       |
| Backend  | Python 3.12+, Django 6, Django REST Framework 3.16             |
| Banco    | PostgreSQL 18 (Docker)                                         |
| Auth     | JWT via SimpleJWT + dj-rest-auth                               |
| Infra    | Oracle Cloud (Ubuntu 24.04) · systemd · Cloudflare Tunnel      |
| CI/CD    | GitHub Actions (`.github/workflows/deploy.yml`)                |

## Arquitetura

```
[Next.js :3000]  ──JWT Bearer──  [Django API :8000]  ──  [PostgreSQL :5432]
```

API-First: o backend expõe uma REST API independente consumida pelo frontend.
As chamadas à API partem do servidor do Next.js (`app/web/lib/api.ts`, módulo
`server-only`), que anexa o token JWT guardado em cookie.

## Estrutura do repositório

```
app/
  api/          # Django — backend (+ docker-compose.yml do PostgreSQL)
  web/          # Next.js — frontend
infra/
  README.md     # Provisionamento da VPS e limitações conhecidas
  deploy.sh     # Script executado na VPS a cada deploy
  systemd/      # Units trocai-api, trocai-web e trocai-deadlines (service + timer)
  cloudflared/  # Configuração de exemplo do Cloudflare Tunnel
doc/            # Documentação das entregas (relatórios e diagramas)
.github/
  workflows/    # deploy.yml (GitHub Actions)
```

## Como rodar localmente

### Pré-requisitos

- Docker e Docker Compose
- Python 3.12 ou superior (exigência do Django 6) + venv
- Node.js 22 + npm

### Backend

```bash
cd app/api
cp .env.example .env        # preencha as variáveis
docker compose up -d        # sobe o PostgreSQL
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

API disponível em `http://localhost:8000`

Documentação da API (OpenAPI 3, gerada pelo drf-spectacular):

| Rota                  | Conteúdo                              |
| --------------------- | ------------------------------------- |
| `/api/docs/`          | Documentação interativa (Scalar)      |
| `/api/docs/swagger/`  | Swagger UI                            |
| `/api/redoc/`         | ReDoc                                 |
| `/api/schema/`        | Especificação OpenAPI (YAML)          |

Testes do backend:

```bash
python manage.py test
```

### Frontend

```bash
cd app/web
npm ci
npm run dev
```

Frontend disponível em `http://localhost:3000`

Variáveis de ambiente do frontend (opcionais em desenvolvimento):

| Variável              | Padrão                  | Uso                                                                 |
| --------------------- | ----------------------- | ------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | Endereço da API, usado pelo servidor do Next                        |
| `TROCAI_PROXY_TOKEN`  | vazio                   | Mesmo valor do `.env` da API; repassa o IP do visitante para o limite de requisições (ver `infra/README.md`) |

Verificações do frontend:

```bash
npm run lint
npm run typecheck
npm test              # testes unitários (Vitest)
npm run lint:colors   # falha se houver cor literal (hex/rgb) fora de app/globals.css
```

## Responsividade

A interface é mobile-first (Tailwind CSS 4), com um único breakpoint de layout
em `lg` (64rem / 1024 px), o mesmo usado no hook `lib/use-is-desktop.ts`:

| Elemento            | Celular                                        | Desktop (≥ 1024 px)                         |
| ------------------- | ---------------------------------------------- | ------------------------------------------- |
| Navegação           | Barra inferior (`components/shell/bottom-nav.tsx`) | Cabeçalho (`components/app-header.tsx`) |
| Trocas e conversas  | Lista ou detalhe, um de cada vez               | Lista e detalhe lado a lado (`split-shell.tsx`) |
| Filtros da busca    | Painel inferior                                | Painel lateral                              |
| Rodapé              | Oculto                                         | Visível                                     |

## PWA

O frontend é um Progressive Web App instalável (Android, iOS e desktop):

- **Manifesto:** `app/web/public/manifest.json` (modo `standalone`, ícones 192/512 e maskable, atalhos para Buscar e Empréstimos).
- **Service worker:** `app/web/app/sw.ts`, com [Serwist](https://serwist.pages.dev/), compilado para `public/sw.js` **somente no build de produção** (`npm run build`); em `npm run dev` fica desativado.
- **Cache:** API e páginas HTML nunca vão para o cache (dados da sessão); arquivos de `/_next/static/` usam cache-first e imagens de `/media/` usam stale-while-revalidate.
- **Offline:** sem conexão, a navegação cai na página `/offline`.
- **Ícones:** gerados de `public/icons/trocai-mark.svg` por `scripts/generate-pwa-icons.mjs`.

Para testar localmente: `npm run build && npm start` e abrir DevTools → Application → Manifest / Service workers.

## Autenticação

O Django gerencia toda a autenticação. O Next.js é apenas consumidor de tokens.

| Endpoint                        | Descrição               |
| ------------------------------- | ----------------------- |
| `POST /api/auth/login/`         | Login (retorna JWT)     |
| `POST /api/auth/registration/`  | Registro                |
| `POST /api/auth/token/refresh/` | Renovar access token    |
| `POST /api/auth/logout/`        | Logout                  |
| `POST /api/auth/token/verify/`  | Verificar um token      |
| `GET /api/auth/user/`           | Dados do usuário logado |
| `POST /api/auth/password/change/` | Trocar senha (exige a atual) |
| `POST /api/auth/password/reset/` | Pedir nova senha por e-mail |
| `POST /api/auth/password/reset/confirm/` | Confirmar nova senha |

A rota `POST /api/auth/social/google/` existe, mas o login com Google ainda não
está configurado (as credenciais OAuth não são lidas pelo `settings.py`).
A lista completa de endpoints está na documentação em `/api/docs/`.

## API

A API REST está publicada e tem documentação interativa gerada a partir do
schema OpenAPI (drf-spectacular):

- **Base URL:** https://api-trocai.gabrie.dev
- **Scalar:** https://api-trocai.gabrie.dev/api/docs/
- **Swagger UI:** https://api-trocai.gabrie.dev/api/docs/swagger/
- **Redoc:** https://api-trocai.gabrie.dev/api/redoc/
- **Schema OpenAPI:** https://api-trocai.gabrie.dev/api/schema/

### Principais endpoints

Todos exigem autenticação (JWT no header `Authorization: Bearer <token>`).

| App | Método | Endpoint | Descrição |
| --- | --- | --- | --- |
| Usuários | GET, PUT, PATCH | `/api/accounts/me/` | Consultar e atualizar o próprio perfil |
| Usuários | GET | `/api/accounts/me/badges/` | Contadores de avisos não lidos e de trocas que pedem ação |
| Usuários | GET | `/api/accounts/{id}/` | Perfil público de um usuário |
| Itens | GET, POST | `/api/items/` | Listar (com filtros e distância) e cadastrar itens |
| Itens | GET, PUT, PATCH, DELETE | `/api/items/{id}/` | Consultar, editar e excluir item |
| Itens | GET | `/api/items/categories/` | Categorias e subcategorias |
| Itens | POST | `/api/items/images/upload/` | Enviar foto do item |
| Itens | GET | `/api/items/recommended/` | Itens recomendados |
| Itens | GET | `/api/items/{id}/similar/` | Itens parecidos |
| Empréstimos | GET, POST | `/api/loans/` | Listar e solicitar empréstimos |
| Empréstimos | GET | `/api/loans/{id}/` | Consultar empréstimo |
| Empréstimos | POST | `/api/loans/{id}/approve/` | Dono aceita o pedido |
| Empréstimos | POST | `/api/loans/{id}/reject/` | Dono recusa o pedido |
| Empréstimos | POST | `/api/loans/{id}/cancel/` | Cancelar o pedido |
| Empréstimos | POST | `/api/loans/{id}/pickup/` | Registrar a retirada |
| Empréstimos | POST | `/api/loans/{id}/return/` | Registrar a devolução |
| Empréstimos | POST | `/api/loans/{id}/dispute/` | Abrir disputa |
| Avaliações | GET, POST | `/api/reviews/` | Listar e registrar avaliações |
| Notificações | GET | `/api/notifications/` | Listar notificações |
| Notificações | POST | `/api/notifications/{id}/read/` | Marcar uma como lida |
| Notificações | POST | `/api/notifications/read-all/` | Marcar todas como lidas |
| Denúncias | GET, POST | `/api/reports/` | Listar as próprias e registrar denúncias |
| Chat | GET, POST | `/api/chat/` | Listar e abrir conversas |
| Chat | GET | `/api/chat/{id}/` | Consultar conversa |
| Chat | GET, POST | `/api/chat/{id}/messages/` | Listar e enviar mensagens |

## Apps do backend

| App             | Responsabilidade                |
| --------------- | ------------------------------- |
| `accounts`      | Usuários, perfil e autenticação |
| `items`         | Itens e categorias              |
| `loans`         | Empréstimos                     |
| `reviews`       | Avaliações pós-empréstimo       |
| `notifications` | Notificações in-app             |
| `reports`       | Denúncias                       |
| `chat`          | Mensagens entre usuários        |

## Deploy

A aplicação roda em uma máquina virtual da camada **Always Free do Oracle Cloud** (Ampere A1 · ARM · Ubuntu 24.04), compartilhada com outros projetos:

- **trocai-web.service** (systemd) — Next.js em `127.0.0.1:3002`
- **trocai-api.service** (systemd) — Gunicorn (3 workers) + Django em `127.0.0.1:8000`
- **trocai-db** (Docker) — PostgreSQL 18 em `127.0.0.1:7510`
- **cloudflared.service** (systemd) — Cloudflare Tunnel; nenhuma porta HTTP/HTTPS aberta na VPS
- **trocai-deadlines.timer** (systemd) — de hora em hora roda `manage.py process_loan_deadlines`: lembrete de devolução 24 h antes, marcação de atrasos e expiração de aceites não retirados

Todo push na `main` (normalmente via merge de Pull Request) dispara o workflow `deploy.yml`, que acessa a VPS via SSH, sincroniza o código (`git reset --hard origin/main`) e executa o `infra/deploy.sh`: dependências → `pg_dump` (mantém os 5 últimos) → `migrate` → `createcachetable` → `collectstatic` → `npm ci` → `npm run build` → `systemctl restart`. Um step final do mesmo job verifica a saúde dos serviços.

Segredos usados pelo workflow (GitHub Secrets): `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`.

Guia de provisionamento, decisões de infraestrutura e limitações conhecidas: [infra/README.md](infra/README.md).
