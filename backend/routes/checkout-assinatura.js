import { Router } from 'express'

const router = Router()

// POST /api/checkout-assinatura
// STUB — implementar com Stripe Subscription (mode: 'subscription' + Price ID recorrente)
// Passos para implementar:
//   1. Criar um Price recorrente no Stripe Dashboard (Products > Add product > Recurring)
//   2. Instanciar Stripe e criar checkout.sessions.create({ mode: 'subscription', ... })
//   3. Criar tabela Assinatura no Prisma para rastrear status da subscription
//   4. Ouvir os eventos: customer.subscription.created / updated / deleted no webhook
router.post('/checkout-assinatura', async (req, res) => {
  res.status(501).json({
    error: 'Plano mensal ainda não implementado. Em breve!',
  })
})

export default router
