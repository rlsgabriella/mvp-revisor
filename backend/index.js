import './load-env.js'
import express from 'express'
import cors from 'cors'

import usuariosRouter from './routes/usuarios.js'
import analyzeRouter from './routes/analyze.js'
import checkoutRouter from './routes/checkout.js'
import checkoutAssinaturaRouter from './routes/checkout-assinatura.js'
import { webhookHandler } from './routes/webhook.js'
import resultRouter from './routes/result.js'
import planoRouter from './routes/plano.js'
import adminRouter from './routes/admin.js'

const app = express()

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}))

// Webhook Stripe: precisa de raw body ANTES do express.json global
app.post('/api/webhook', express.raw({ type: 'application/json' }), webhookHandler)

app.use(express.json())

app.use('/api/usuarios', usuariosRouter)
app.use('/api', analyzeRouter)
app.use('/api', checkoutRouter)
app.use('/api', checkoutAssinaturaRouter)
app.use('/api', resultRouter)
app.use('/api', planoRouter)
app.use('/api', adminRouter)

app.get('/api/health', (_, res) => res.json({ ok: true }))

const PORT = process.env.PORT || 3001
app.listen(PORT, () => {
  console.log(`Backend rodando em http://localhost:${PORT}`)
})
