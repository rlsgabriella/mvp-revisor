# Revisor de Currículo IA

MVP de análise e otimização de currículos com IA + paywall one-time.

**Stack:** React + Vite · Node/Express ESM · Clerk · Supabase + Prisma 6 · Stripe · Gemini · Puppeteer · Resend · WAHA

---

## Fluxo

```
Upload PDF → Análise barata (Gemini) → Preview grátis
→ Formulário (email + whatsapp) → Stripe Checkout (card + Pix)
→ Webhook confirma → Gemini reescreve CV → PDF (Puppeteer)
→ E-mail (Resend) + WhatsApp (WAHA) → Download
```

A geração completa **nunca** roda antes do webhook confirmar o pagamento.

---

## Estrutura

```
mvp-revisor/
├── backend/
│   ├── index.js
│   ├── prisma/schema.prisma
│   ├── middleware/requireAuth.js
│   ├── lib/prisma.js
│   ├── routes/
│   │   ├── analyze.js       POST /api/analyze
│   │   ├── checkout.js      POST /api/checkout
│   │   ├── webhook.js       POST /api/webhook
│   │   ├── result.js        GET  /api/result/:id  |  GET /api/result/:id/download
│   │   └── usuarios.js      POST /api/usuarios  |  GET /api/usuarios/me
│   └── services/
│       ├── gemini.js        analisarCvPreview | reescreverCvCompleto
│       ├── pdf.js           gerarPdf (Puppeteer)
│       ├── email.js         Resend
│       └── whatsapp.js      WAHA HTTP
├── frontend/
│   ├── src/
│   │   ├── pages/           Home · Preview · Resultado · Cancelado
│   │   └── components/      Navbar (Clerk)
│   └── vite.config.js       proxy /api → localhost:3001
├── package.json             scripts db:*
└── .env.example
```

---

## Setup

### 1. Pré-requisitos

- Node.js 18+
- Conta no [Clerk](https://clerk.com) com aplicação criada
- Projeto no [Supabase](https://supabase.com)
- Conta no [Stripe](https://stripe.com) com Pix habilitado (opcional)
- API Key do [Gemini](https://aistudio.google.com)
- Conta no [Resend](https://resend.com)
- WAHA rodando localmente ou via Docker

### 2. Variáveis de ambiente

```bash
cp .env.example .env
```

Preencha **todas** as variáveis no `.env` (veja comentários no arquivo).

> **Supabase URLs:**
> - `DATABASE_URL` → Settings › Database › Connection string › aba "Transaction" (porta **6543**, pooler)
> - `DIRECT_URL` → mesma tela › aba "Direct connection" (porta **5432**)

### 3. Instalar dependências

```bash
npm run install:all
```

Ou manualmente:

```bash
npm install                          # root (prisma CLI)
npm install --prefix backend
npm install --prefix frontend
```

### 4. Banco de dados

```bash
# Gerar o Prisma Client
npm run db:generate

# Criar as tabelas (primeira vez)
npm run db:push

# Ou com histórico de migrations
npm run db:migrate
```

### 5. Rodar em desenvolvimento

**Terminal 1 — backend:**
```bash
npm run dev:backend
# → http://localhost:3001
```

**Terminal 2 — frontend:**
```bash
npm run dev:frontend
# → http://localhost:5173
```

**Terminal 3 — webhook Stripe local:**
```bash
stripe listen --forward-to localhost:3001/api/webhook
```
> Copie o `whsec_...` exibido no terminal e coloque em `STRIPE_WEBHOOK_SECRET` no `.env`.
> Reinicie o backend após alterar o `.env`.

---

## Rotas da API

| Método | Rota | Auth | Descrição |
|--------|------|------|-----------|
| POST | `/api/analyze` | ❌ | Upload PDF → análise prévia (Gemini barato) |
| POST | `/api/checkout` | ❌ | Cria Stripe Checkout Session |
| POST | `/api/webhook` | Stripe sig | Confirma pagamento e dispara geração |
| GET  | `/api/result/:id` | ❌ | Polling de status |
| GET  | `/api/result/:id/download` | ❌ | Download do PDF gerado |
| POST | `/api/usuarios` | Clerk | Upsert de usuário no banco |
| GET  | `/api/usuarios/me` | Clerk | Dados do usuário logado |

---

## Docker (WAHA)

Se estiver usando Docker Compose, o WAHA pode estar na mesma rede. Use o nome do serviço como host:

```yaml
# docker-compose.yml (exemplo)
services:
  waha:
    image: devlikeapro/waha
    ports:
      - "3000:3000"

  backend:
    build: ./backend
    environment:
      WAHA_URL: http://waha:3000   # nome do serviço, não localhost
      WAHA_SESSION: default
```

O `chatId` é sempre formatado como `5511999999999@c.us` (nunca `@lid`).

---

## Scripts disponíveis

```bash
npm run db:generate   # gera Prisma Client
npm run db:migrate    # migration com histórico
npm run db:push       # push sem migration (dev)
npm run db:studio     # Prisma Studio (http://localhost:5555)
npm run dev:backend   # node --watch backend/index.js
npm run dev:frontend  # vite frontend/
```

---

## Status dos Pedidos

| Status | Significado |
|--------|-------------|
| `preview` | Análise criada, aguardando pagamento |
| `pago` | Webhook confirmou — geração em andamento |
| `done` | CV e PDF prontos para download |
| `erro` | Falha na geração (usuário notificado por e-mail) |

---

## LGPD

- O PDF enviado pelo usuário é **apagado imediatamente** após a extração do texto
- O texto original do CV é **apagado do banco** após a reescrita ser concluída
