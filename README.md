# Trocai

Plataforma de empréstimo de ferramentas e serviços comunitários. Projeto acadêmico — 3º semestre UNOESC.

## Stack

| Camada | Tecnologia |
|--------|-----------|
| Frontend | Next.js + Bun |
| Backend | Python 3.14, Django 6, Django REST Framework 3.16 |
| Banco | PostgreSQL 18.3 (Docker) |
| Auth | JWT via SimpleJWT + dj-rest-auth + django-allauth |

## Arquitetura

```
[Next.js :3000]  ──JWT Bearer──  [Django API :8000]  ──  [PostgreSQL :5432]
```

API-First: o backend expõe uma REST API independente consumida pelo frontend.

## Estrutura do repositório

```
app/
  api/        # Django — backend
  web/        # Next.js — frontend
doc/          # Documentação e diagramas
```

## Como rodar localmente

### Pré-requisitos

- Docker e Docker Compose
- Python 3.14 + virtualenv
- Bun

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

Documentação Scalar em `http://localhost:8000/api/docs/`

Swagger UI em `http://localhost:8000/api/docs/swagger/`

### Frontend

```bash
cd app/web
bun install
bun dev
```

Frontend disponível em `http://localhost:3000`

## Autenticação

O Django gerencia toda a autenticação. O Next.js é apenas consumidor de tokens.

| Endpoint | Descrição |
|----------|-----------|
| `POST /api/auth/login/` | Login (retorna JWT) |
| `POST /api/auth/registration/` | Registro |
| `POST /api/auth/token/refresh/` | Renovar access token |
| `POST /api/auth/logout/` | Logout |
| `POST /api/auth/social/google/` | Login via Google |
| `GET /api/auth/user/` | Dados do usuário logado |

## API

A API REST do Trocai está hospedada publicamente e possui documentação interativa gerada com OpenAPI (drf-spectacular).

- **Base URL:** https://api-trocai.gabrie.dev
- **Scalar:** https://api-trocai.gabrie.dev/api/docs/
- **Swagger UI:** https://api-trocai.gabrie.dev/api/docs/swagger/
- **Redoc:** https://api-trocai.gabrie.dev/api/redoc/
- **OpenAPI Schema:** https://api-trocai.gabrie.dev/api/schema/

### Principais endpoints

Os endpoints das aplicações listadas abaixo exigem autenticação, conforme as permissões definidas nas respectivas views.

| Aplicação | Método | Endpoint | Descrição |
|---|---|---|---|
| Itens | GET, POST | `/api/items/` | Listar e cadastrar itens |
| Itens | GET, PUT, PATCH, DELETE | `/api/items/{uuid}/` | Consultar, atualizar e excluir item |
| Itens | GET | `/api/items/categories/` | Listar categorias |
| Itens | POST | `/api/items/images/upload/` | Enviar imagem |
| Usuários | GET | `/api/accounts/me/` | Consultar próprio perfil |
| Usuários | PUT, PATCH | `/api/accounts/me/` | Atualizar próprio perfil |
| Usuários | GET | `/api/accounts/{uuid}/` | Consultar perfil de usuário |
| Empréstimos | GET, POST | `/api/loans/` | Listar e solicitar empréstimos |
| Empréstimos | GET | `/api/loans/{uuid}/` | Consultar empréstimo |
| Empréstimos | POST | `/api/loans/{uuid}/approve/` | Aprovar empréstimo |
| Empréstimos | POST | `/api/loans/{uuid}/return/` | Registrar devolução |
| Avaliações | GET, POST | `/api/reviews/` | Listar e registrar avaliações |
| Notificações | GET | `/api/notifications/` | Listar notificações |
| Notificações | POST | `/api/notifications/{uuid}/read/` | Marcar notificação como lida |
| Denúncias | GET, POST | `/api/reports/` | Listar e registrar denúncias |
| Chat | GET, POST | `/api/chat/` | Listar e criar conversas |
| Chat | GET | `/api/chat/{uuid}/` | Consultar conversa |
| Chat | GET, POST | `/api/chat/{uuid}/messages/` | Listar e enviar mensagens |

## Apps do backend

| App | Responsabilidade |
|-----|-----------------|
| `accounts` | Usuários, perfil, auth social |
| `items` | Itens e categorias |
| `loans` | Empréstimos e reservas |
| `reviews` | Avaliações pós-empréstimo |
| `notifications` | Notificações in-app |
| `reports` | Denúncias |
| `chat` | Mensagens entre usuários |