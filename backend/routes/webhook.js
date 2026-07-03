import Stripe from 'stripe'
import { prisma } from '../lib/prisma.js'
import { reescreverCvCompleto } from '../services/gemini.js'
import { gerarPdf } from '../services/pdf.js'
import { enviarEmailCvPronto, enviarEmailErro } from '../services/email.js'
import { enviarWhatsApp } from '../services/whatsapp.js'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)

// Handler exportado diretamente (não como Router) para receber o raw body
// necessário para validação da assinatura Stripe
export async function webhookHandler(req, res) {
  const sig = req.headers['stripe-signature']

  let event
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET)
  } catch (err) {
    console.error('[Webhook] Assinatura inválida:', err.message)
    return res.status(400).send(`Webhook Error: ${err.message}`)
  }

  if (event.type !== 'checkout.session.completed') {
    return res.json({ received: true })
  }

  const session = event.data.object
  const pedidoId = session.metadata?.pedidoId

  if (!pedidoId) {
    console.error('[Webhook] pedidoId ausente nos metadata da session:', session.id)
    return res.status(400).json({ error: 'pedidoId não encontrado nos metadata.' })
  }

  // Responde 200 imediatamente para o Stripe não retentar
  res.json({ received: true })

  // Processamento assíncrono — falha aqui não afeta a confirmação ao Stripe
  processarPedido(pedidoId, session).catch(err =>
    console.error('[Webhook] Erro no processamento assíncrono:', err)
  )
}

async function processarPedido(pedidoId, session) {
  const pedido = await prisma.pedido.findUnique({ where: { id: pedidoId } })

  if (!pedido) {
    console.error('[Webhook] Pedido não encontrado:', pedidoId)
    return
  }

  // Idempotência: ignora se já foi processado
  if (pedido.status !== 'preview') {
    console.log('[Webhook] Pedido já processado, ignorando:', pedidoId)
    return
  }

  // Atualiza para "pago" — a geração completa começa agora
  await prisma.pedido.update({
    where: { id: pedidoId },
    data: { status: 'pago' },
  })

  try {
    if (!pedido.cvOriginalTexto) {
      throw new Error('Texto original do CV não encontrado no pedido.')
    }

    // a. Gera CV reescrito completo com Gemini
    const cvOtimizado = await reescreverCvCompleto(pedido.cvOriginalTexto)

    // b. Gera PDF com Puppeteer
    const pdfPath = await gerarPdf(cvOtimizado, pedidoId)

    // c. Salva resultado e limpa texto original (LGPD)
    await prisma.pedido.update({
      where: { id: pedidoId },
      data: {
        status: 'done',
        cvOtimizadoTexto: JSON.stringify(cvOtimizado),
        pdfPath,
        cvOriginalTexto: null, // LGPD: remove texto original após processar
      },
    })

    // d. Notifica por e-mail via Resend
    if (pedido.emailCliente) {
      await enviarEmailCvPronto({
        email: pedido.emailCliente,
        nome: cvOtimizado.nome,
        pedidoId,
      }).catch(err => console.error('[Webhook] Erro ao enviar e-mail:', err))
    }

    // e. Notifica por WhatsApp via WAHA (POST HTTP direto — sem n8n)
    if (pedido.whatsappCliente) {
      await enviarWhatsApp({
        whatsapp: pedido.whatsappCliente,
        mensagem: `✅ Olá, ${cvOtimizado.nome?.split(' ')[0] || ''}! Seu currículo otimizado por IA está pronto.\n\nBaixe agora: ${process.env.CLIENT_URL}/resultado?pedidoId=${pedidoId}`,
      }).catch(err => console.error('[Webhook] Erro ao enviar WhatsApp:', err))
    }

    console.log('[Webhook] Pedido processado com sucesso:', pedidoId)
  } catch (err) {
    console.error('[Webhook] Erro ao processar pedido:', pedidoId, err)

    await prisma.pedido.update({
      where: { id: pedidoId },
      data: { status: 'erro' },
    })

    if (pedido.emailCliente) {
      await enviarEmailErro({ email: pedido.emailCliente }).catch(() => {})
    }
  }
}
