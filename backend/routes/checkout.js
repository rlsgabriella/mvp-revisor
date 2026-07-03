import { Router } from 'express'
import Stripe from 'stripe'
import { prisma } from '../lib/prisma.js'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)
const router = Router()

// POST /api/checkout
// Coleta e-mail e WhatsApp, cria Stripe Checkout Session (card + pix), retorna URL
router.post('/checkout', async (req, res) => {
  const { pedidoId, email, whatsapp } = req.body

  if (!pedidoId || !email) {
    return res.status(400).json({ error: 'pedidoId e email são obrigatórios.' })
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: 'E-mail inválido.' })
  }

  try {
    const pedido = await prisma.pedido.findUnique({ where: { id: pedidoId } })
    if (!pedido) return res.status(404).json({ error: 'Pedido não encontrado.' })

    // Impede double-payment
    if (pedido.status !== 'preview') {
      return res.status(400).json({ error: 'Este pedido já foi processado ou está em andamento.' })
    }

    const valorCentavos = Math.round(
      parseFloat(process.env.STRIPE_PRICE_BRL || '29.90') * 100
    )

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      currency: 'brl',
      payment_method_types: ['card'],
      customer_email: email,
      line_items: [
        {
          price_data: {
            currency: 'brl',
            unit_amount: valorCentavos,
            product_data: {
              name: 'CV Otimizado por IA',
              description: 'Currículo completamente reescrito com inteligência artificial',
            },
          },
          quantity: 1,
        },
      ],
      success_url: `${process.env.CLIENT_URL}/resultado?pedidoId=${pedidoId}`,
      cancel_url: `${process.env.CLIENT_URL}/cancelado?pedidoId=${pedidoId}`,
      metadata: { pedidoId },
    })

    await prisma.pedido.update({
      where: { id: pedidoId },
      data: {
        emailCliente: email,
        whatsappCliente: whatsapp || null,
        stripeSessionId: session.id,
      },
    })

    res.json({ url: session.url })
  } catch (err) {
    console.error('[Checkout]', err)
    res.status(500).json({ error: 'Erro ao criar sessão de pagamento.' })
  }
})

export default router
