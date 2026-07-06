import { Router } from 'express'
import Stripe from 'stripe'
import { prisma } from '../lib/prisma.js'
import { requireAuth } from '../middleware/requireAuth.js'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)
const router = Router()

// POST /api/checkout-assinatura
// Cria Stripe Checkout Session em modo subscription para o plano mensal Pro.
// Requer autenticação Clerk — usuário precisa existir no banco (criado via /api/usuarios).
router.post('/checkout-assinatura', requireAuth, async (req, res) => {
  const { userId } = req.auth

  try {
    const usuario = await prisma.usuario.findUnique({ where: { clerkUserId: userId } })
    if (!usuario) {
      return res.status(404).json({
        error: 'Usuário não encontrado. Faça login e tente novamente.',
      })
    }

    if (usuario.assinaturaAtiva) {
      return res.status(400).json({ error: 'Você já possui uma assinatura ativa.' })
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      customer_email: usuario.email,
      line_items: [{ price: process.env.STRIPE_PRICE_MENSAL, quantity: 1 }],
      success_url: `${process.env.CLIENT_URL}/resultado?tipo=assinatura`,
      cancel_url: `${process.env.CLIENT_URL}/cancelado`,
      metadata: { usuarioId: usuario.id, clerkUserId: userId },
    })

    res.json({ url: session.url })
  } catch (err) {
    console.error('[Checkout Assinatura]', err)
    res.status(500).json({ error: 'Erro ao criar sessão de assinatura.' })
  }
})

export default router
