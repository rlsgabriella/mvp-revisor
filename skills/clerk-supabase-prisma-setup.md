# Skill: Integração Clerk + Supabase + Prisma

## 1. Resumo executivo

Esta skill documenta como conectar **Clerk** (autenticação de usuários), **Supabase** (banco PostgreSQL na nuvem) e **Prisma** (ORM) em um projeto fullstack com React no frontend e Node/Express no backend. É a stack ideal para quem quer autenticação pronta e sem dor de cabeça, banco de dados gerenciado e queries type-safe no servidor. Tempo estimado de setup: **30 a 60 minutos** dependendo da familiaridade com as ferramentas.

**Quando usar:**
- Projetos fullstack React + Node/Express que precisam de auth + banco de dados relacional
- MVPs e projetos de estudo que precisam de produção real sem configurar infraestrutura
- Quando você quer evitar implementar login do zero mas ainda controlar os dados no seu banco

---

## 2. Pré-requisitos

- [ ] Conta criada no [Supabase](https://supabase.com) e projeto existente
- [ ] Projeto React/Vite com backend Express rodando localmente
- [ ] Conta criada no [Clerk](https://clerk.com) com aplicação configurada
- [ ] Node.js 18+ instalado
- [ ] `npm` ou equivalente disponível

**Chaves que você vai precisar ter em mãos:**
```
Clerk:    CLERK_SECRET_KEY e VITE_CLERK_PUBLISHABLE_KEY
Supabase: DATABASE_URL (pooler) e DIRECT_URL (conexão direta)
```

---

## 3. Passo a passo

### 3.1 Instalar Prisma

Instale como dependência de produção (`@prisma/client`) e dev (`prisma` CLI):

```bash
npm install @prisma/client
npm install prisma --save-dev
```

> ⚠️ **Não use Prisma 7** — a v7 mudou radicalmente a configuração (sem `url` no schema). Use Prisma 6 para manter a abordagem padrão:
> ```bash
> npm install @prisma/client@^6
> npm install prisma@^6 --save-dev
> ```

---

### 3.2 Configurar as variáveis de ambiente

No painel do Supabase → **Settings → Database → Connection string**:

| Campo no Supabase | Aba a copiar | Variável no `.env` |
|---|---|---|
| Pooler (porta 6543) | "Transaction" | `DATABASE_URL` |
| Direto (porta 5432) | "Direct connection" | `DIRECT_URL` |

**`.env` completo:**
```env
# Clerk
CLERK_SECRET_KEY=sk_test_...
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...

# Banco de dados
DATABASE_URL=postgresql://postgres.SEU_REF:SENHA@aws-0-REGIAO.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1
DIRECT_URL=postgresql://postgres:SENHA@db.SEU_REF.supabase.co:5432/postgres

# Servidor
STRIPE_SECRET_KEY=sk_test_...   # se aplicável
CLIENT_URL=http://localhost:5173
PORT=3001
```

> 💡 `DATABASE_URL` é usado para queries em runtime. `DIRECT_URL` é usado pelo Prisma CLI nas migrações (ignora o pooler, que não suporta DDL).

---

### 3.3 Criar o schema Prisma

Se o Prisma está dentro de `back-end/`:

```
back-end/
└── prisma/
    ├── schema.prisma
    └── migrations/
```

**`back-end/prisma/schema.prisma`:**
```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}

// Dados do usuário vinculados ao Clerk
model Usuario {
  id          String    @id @default(cuid())
  clerkUserId String    @unique
  nome        String
  email       String    @unique
  telefone    String?
  criadoEm   DateTime  @default(now())
  reservas    Reserva[]
}

// Recurso do sistema (ex: mesa, produto, sala)
model Mesa {
  id          String    @id @default(cuid())
  numero      Int       @unique
  capacidade  Int
  localizacao String?
  descricao   String?
  ativa       Boolean   @default(true)
  reservas    Reserva[]
}

// Relação entre usuário e recurso
model Reserva {
  id            String   @id @default(cuid())
  usuarioId     String
  usuario       Usuario  @relation(fields: [usuarioId], references: [id])
  mesaId        String
  mesa          Mesa     @relation(fields: [mesaId], references: [id])
  data          String
  hora          String
  numeroPessoas Int
  observacoes   String?
  status        String   @default("pendente")
  criadoEm     DateTime @default(now())
  atualizadoEm DateTime @updatedAt
}
```

---

### 3.4 Rodar a primeira migração

Se o `prisma/` está dentro de `back-end/`, passe o `--schema`:

```bash
# Cria as tabelas no banco pela primeira vez
npx prisma migrate dev --name init --schema back-end/prisma/schema.prisma

# Alternativa sem histórico de migração (mais simples para dev)
npx prisma db push --schema back-end/prisma/schema.prisma
```

Adicione scripts no `package.json` da raiz para não precisar lembrar o caminho:

```json
"scripts": {
  "db:generate": "prisma generate --schema back-end/prisma/schema.prisma",
  "db:migrate":  "prisma migrate dev --schema back-end/prisma/schema.prisma",
  "db:push":     "prisma db push --schema back-end/prisma/schema.prisma",
  "db:studio":   "prisma studio --schema back-end/prisma/schema.prisma"
}
```

---

### 3.5 Conectar o backend

**`back-end/index.js` — setup inicial:**
```js
import { PrismaClient } from '@prisma/client'
import { requireAuth } from './middleware/requireAuth.js'

const prisma = new PrismaClient()

// Instancie prisma uma vez, no topo do arquivo.
// Não crie new PrismaClient() dentro de rotas — cada instância abre uma pool de conexões.
```

**Middleware Clerk (`back-end/middleware/requireAuth.js`):**
```js
import { ClerkExpressRequireAuth } from '@clerk/clerk-sdk-node'
export const requireAuth = ClerkExpressRequireAuth()
// Uso: app.get('/rota', requireAuth, handler)
// req.auth.userId estará disponível no handler após o middleware
```

---

### 3.6 Testar com Prisma Studio

Abre uma interface visual para ver e editar os dados do banco:

```bash
npm run db:studio
# Acesse: http://localhost:5555
```

---

## 4. Código completo (copiar e colar)

### Endpoint: salvar usuário ao logar

```js
// POST /api/usuarios
// Chamado no frontend logo após o login pelo Clerk
app.post('/api/usuarios', requireAuth, async (req, res) => {
  const { userId } = req.auth           // ID do Clerk
  const { nome, email, telefone } = req.body

  if (!nome || !email) {
    return res.status(400).json({ error: 'Nome e e-mail são obrigatórios.' })
  }

  try {
    const usuario = await prisma.usuario.upsert({
      where:  { clerkUserId: userId },
      update: { nome, email, telefone },
      create: { clerkUserId: userId, nome, email, telefone },
    })
    res.json(usuario)
  } catch (err) {
    console.error('[Usuários]', err)
    res.status(500).json({ error: 'Erro ao salvar usuário.' })
  }
})
```

### Endpoint: criar reserva

```js
// POST /api/reservas
app.post('/api/reservas', requireAuth, async (req, res) => {
  const { userId } = req.auth
  const { mesaId, data, hora, numeroPessoas, observacoes } = req.body

  if (!mesaId || !data || !hora || !numeroPessoas) {
    return res.status(400).json({ error: 'Campos obrigatórios faltando.' })
  }

  try {
    // Busca o Usuario pelo clerkUserId (a chave que conecta Clerk ao banco)
    const usuario = await prisma.usuario.findUnique({ where: { clerkUserId: userId } })
    if (!usuario) {
      return res.status(404).json({ error: 'Usuário não encontrado. Faça login novamente.' })
    }

    const reserva = await prisma.reserva.create({
      data: {
        usuarioId: usuario.id,
        mesaId,
        data,
        hora,
        numeroPessoas: Number(numeroPessoas),
        observacoes,
      },
      include: { mesa: true },  // retorna os dados da mesa junto
    })
    res.status(201).json(reserva)
  } catch (err) {
    console.error('[Reservas]', err)
    res.status(500).json({ error: 'Erro ao criar reserva.' })
  }
})
```

### Endpoint: buscar reservas do usuário

```js
// GET /api/reservas/minhas
app.get('/api/reservas/minhas', requireAuth, async (req, res) => {
  const { userId } = req.auth

  try {
    const usuario = await prisma.usuario.findUnique({ where: { clerkUserId: userId } })
    if (!usuario) return res.json([])

    const reservas = await prisma.reserva.findMany({
      where:   { usuarioId: usuario.id },
      include: { mesa: true },          // join com a tabela Mesa
      orderBy: { criadoEm: 'desc' },
    })
    res.json(reservas)
  } catch (err) {
    console.error('[Reservas]', err)
    res.status(500).json({ error: 'Erro ao buscar reservas.' })
  }
})
```

### Queries Prisma — referência rápida

```js
// Buscar um registro
const usuario = await prisma.usuario.findUnique({ where: { clerkUserId: 'user_123' } })

// Buscar vários com filtro
const reservas = await prisma.reserva.findMany({
  where:   { status: 'pendente' },
  include: { usuario: true, mesa: true },
  orderBy: { criadoEm: 'desc' },
  take:    10,   // limite
  skip:    0,    // offset (para paginação)
})

// Criar
const nova = await prisma.mesa.create({
  data: { numero: 5, capacidade: 4, localizacao: 'Varanda' }
})

// Atualizar
const atualizada = await prisma.reserva.update({
  where: { id: 'reserva_id_aqui' },
  data:  { status: 'confirmada' },
})

// Deletar
await prisma.reserva.delete({ where: { id: 'reserva_id_aqui' } })

// Upsert (cria se não existe, atualiza se existe)
const usuario = await prisma.usuario.upsert({
  where:  { clerkUserId: 'user_123' },
  update: { nome: 'Novo nome' },
  create: { clerkUserId: 'user_123', nome: 'Nome', email: 'email@ex.com' },
})

// Verificar conectividade com o banco
await prisma.$queryRaw`SELECT 1`
```

---

## 5. Troubleshooting

### ❌ `Can't reach database server at aws-0-R3:5432`

**Causa:** O hostname do pooler no `DATABASE_URL` está incompleto ou incorreto.

**Diagnóstico:**
```js
// Rode esse script para ver o que o Prisma está lendo
import dotenv from 'dotenv'
dotenv.config({ path: '.env' })
const u = new URL(process.env.DATABASE_URL)
console.log('host:', u.hostname)   // deve ser aws-0-REGIAO.pooler.supabase.com
console.log('port:', u.port)       // deve ser 6543
```

**Solução:** Copie a URL completa do Supabase → Settings → Database → Connection string → aba **"Transaction"**. O hostname correto tem o formato `aws-0-sa-east-1.pooler.supabase.com`.

---

### ❌ `tenant/user postgres.REF not found` (ENOTFOUND no pooler)

**Causa:** O pooler do Supabase pode estar desabilitado no plano gratuito ou a URL está com a região errada.

**Solução:** Use a URL direta (porta 5432) para `DATABASE_URL` também. Em desenvolvimento, o pooler não é necessário:

```env
# Simplificado para dev: uma URL só, sem pooler
DATABASE_URL=postgresql://postgres:SENHA@db.SEU_REF.supabase.co:5432/postgres
# Mantenha DIRECT_URL igual, para as migrações
DIRECT_URL=postgresql://postgres:SENHA@db.SEU_REF.supabase.co:5432/postgres
```

---

### ❌ `Drift detected` ou `migration modified after applied`

**Causa:** Existe uma migração registrada no banco (`_prisma_migrations`) mas o arquivo local não existe ou não bate o checksum.

**Solução sem perder dados:**
```bash
# 1. Gere o SQL da migração baseado no schema atual
npx prisma migrate diff \
  --from-empty \
  --to-schema-datamodel back-end/prisma/schema.prisma \
  --script

# 2. Copie o output para:
#    back-end/prisma/migrations/TIMESTAMP_nome/migration.sql

# 3. Crie também:
#    back-end/prisma/migrations/migration_lock.toml
#    com conteúdo: provider = "postgresql"

# 4. Verifique o sync
npx prisma db push --schema back-end/prisma/schema.prisma
```

---

### ❌ `Could not find Prisma Schema`

**Causa:** O schema está em `back-end/prisma/` mas o comando foi rodado da raiz sem o `--schema`.

**Solução:** Sempre use o flag ou os scripts do `package.json`:
```bash
npx prisma generate --schema back-end/prisma/schema.prisma
# ou
npm run db:generate
```

---

### ⚠️ Resetar banco (CUIDADO: apaga todos os dados)

> Só execute em banco de desenvolvimento. Nunca em produção.

Prisma bloqueia esse comando em contexto de IA. Execute você mesmo no terminal:

```bash
npx prisma migrate reset --schema back-end/prisma/schema.prisma
# Confirme digitando "y" quando solicitado
```

Isso apaga todas as tabelas, limpa o histórico de migrações e recria tudo do zero.

---

## 6. Variações

### Se usar TypeScript

Adicione ao `package.json`:
```json
"ts-node": "^10.9.2",
"@types/node": "^20"
```

E no `prisma/schema.prisma`, o client gerado já é type-safe:
```ts
import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

// Tipos inferidos automaticamente — usuario é do tipo Usuario
const usuario = await prisma.usuario.findUnique({ where: { email: 'a@b.com' } })
```

---

### Se usar apenas Supabase Auth (sem Clerk)

Troque o middleware de autenticação. O Supabase Auth retorna um JWT que pode ser validado:

```js
import { createClient } from '@supabase/supabase-js'
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

async function requireAuth(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '')
  const { data: { user }, error } = await supabase.auth.getUser(token)
  if (error || !user) return res.status(401).json({ error: 'Não autorizado.' })
  req.user = user
  next()
}
```

No schema Prisma, troque `clerkUserId` por `supabaseUserId`:
```prisma
model Usuario {
  supabaseUserId String @unique
  // ...
}
```

---

### Se usar MongoDB

O Prisma suporta MongoDB com uma sintaxe levemente diferente no schema:
```prisma
datasource db {
  provider = "mongodb"
  url      = env("MONGODB_URL")
}

model Usuario {
  id    String @id @default(auto()) @map("_id") @db.ObjectId
  // ...
}
```

As queries são idênticas — a mudança é só no datasource e nos tipos de ID.

---

## 7. Links úteis

| Recurso | URL |
|---|---|
| Prisma Docs | https://www.prisma.io/docs |
| Prisma com Supabase (guia oficial) | https://www.prisma.io/docs/guides/database/supabase |
| Supabase Connection Pooling | https://supabase.com/docs/guides/database/connection-pooling |
| Clerk SDK Node | https://clerk.com/docs/references/nodejs/overview |
| Clerk + Express | https://clerk.com/docs/quickstarts/nodejs |
| Prisma Studio (UI visual) | `npx prisma studio` |
| Schema Prisma Reference | https://www.prisma.io/docs/reference/api-reference/prisma-schema-reference |
