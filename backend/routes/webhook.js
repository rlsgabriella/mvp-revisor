// DESENVOLVIMENTO: para receber eventos do Stripe localmente é OBRIGATÓRIO ter
// este comando rodando em terminal separado antes de testar pagamentos:
//   stripe listen --forward-to localhost:3001/api/webhook
// O STRIPE_WEBHOOK_SECRET no .env deve vir do whsec_... impresso pelo comando acima.

import Stripe from 'stripe'
import { prisma } from '../lib/prisma.js'
import { reescreverCvCompleto } from '../services/gemini.js'
import { gerarPdf } from '../services/pdf.js'
import { enviarEmailCvPronto, enviarEmailErro } from '../services/email.js'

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

  // Responde 200 imediatamente para TODOS os eventos — Stripe não retentará
  res.json({ received: true })

  // Despacha processamento assíncrono por tipo de evento
  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object
      if (session.mode === 'payment') {
        const pedidoId = session.metadata?.pedidoId
        if (pedidoId) {
          processarPedido(pedidoId, session).catch(err =>
            console.error('[Webhook] Erro processarPedido:', err)
          )
        } else {
          console.error('[Webhook] payment session sem pedidoId nos metadata:', session.id)
        }
      } else if (session.mode === 'subscription') {
        ativarAssinatura(session).catch(err =>
          console.error('[Webhook] Erro ativarAssinatura:', err)
        )
      }
      break
    }
    case 'customer.subscription.updated':
      atualizarAssinatura(event.data.object).catch(err =>
        console.error('[Webhook] Erro atualizarAssinatura:', err)
      )
      break
    case 'customer.subscription.deleted':
      cancelarAssinatura(event.data.object).catch(err =>
        console.error('[Webhook] Erro cancelarAssinatura:', err)
      )
      break
    default:
      // Eventos não tratados são ignorados silenciosamente
  }
}

// ── Pagamento avulso ──────────────────────────────────────────────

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

  await prisma.pedido.update({ where: { id: pedidoId }, data: { status: 'pago' } })

  try {
    if (!pedido.cvOriginalTexto) {
      throw new Error('cvOriginalTexto ausente no pedido — texto do CV não foi salvo no analyze.')
    }

    // a. Reescrita com Gemini
    const t0 = Date.now()
    console.log('[Webhook] Iniciando reescrita com Gemini...', new Date().toISOString())
    const cvOtimizado = await reescreverCvCompleto(pedido.cvOriginalTexto)
    console.log(`[Webhook] Reescrita concluida em ${Date.now() - t0}ms`)

    // b. Gera PDF com PDFKit
    const t1 = Date.now()
    console.log('[Webhook] Iniciando geracao do PDF...')
    const pdfPath = await gerarPdf(cvOtimizado, pedidoId)
    console.log(`[Webhook] PDF gerado em ${Date.now() - t1}ms — path: ${pdfPath}`)

    // c. Salva resultado e limpa texto original (LGPD)
    await prisma.pedido.update({
      where: { id: pedidoId },
      data: {
        status: 'done',
        cvOtimizadoTexto: JSON.stringify(cvOtimizado),
        pdfPath,
        cvOriginalTexto: null,
      },
    })

    // d. Notifica por e-mail via Resend (com PDF em anexo)
    if (pedido.emailCliente) {
      await enviarEmailCvPronto({
        email: pedido.emailCliente,
        nome:  cvOtimizado.nome,
        pedidoId,
        pdfPath,
      }).catch(err => console.error('[Webhook] Erro ao enviar e-mail:', err))
    }

    console.log(`[Webhook] Pedido ${pedidoId} processado com sucesso. Total: ${Date.now() - t0}ms`)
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

// ── Assinatura mensal ─────────────────────────────────────────────

async function ativarAssinatura(session) {
  const usuarioId = session.metadata?.usuarioId
  if (!usuarioId) {
    console.error('[Webhook] subscription session sem usuarioId nos metadata:', session.id)
    return
  }

  let assinaturaAteEm = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
  if (session.subscription) {
    try {
      const sub = await stripe.subscriptions.retrieve(session.subscription)
      assinaturaAteEm = new Date(sub.current_period_end * 1000)
    } catch (err) {
      console.error('[Webhook] Nao foi possivel buscar subscription, usando estimativa 30d:', err.message)
    }
  }

  await prisma.usuario.update({
    where: { id: usuarioId },
    data: { plano: 'pro', assinaturaAtiva: true, stripeCustomerId: session.customer, assinaturaAteEm },
  })
  console.log('[Webhook] Assinatura Pro ativada para usuario:', usuarioId)
}

async function atualizarAssinatura(subscription) {
  const customerId = subscription.customer
  if (!customerId) return

  const ativa = ['active', 'trialing'].includes(subscription.status)
  const assinaturaAteEm = subscription.current_period_end
    ? new Date(subscription.current_period_end * 1000)
    : null

  await prisma.usuario.updateMany({
    where: { stripeCustomerId: customerId },
    data: { plano: ativa ? 'pro' : 'free', assinaturaAtiva: ativa, assinaturaAteEm: ativa ? assinaturaAteEm : null },
  })
  console.log(`[Webhook] Assinatura atualizada: customer=${customerId} status=${subscription.status}`)
}

async function cancelarAssinatura(subscription) {
  const customerId = subscription.customer
  if (!customerId) return

  await prisma.usuario.updateMany({
    where: { stripeCustomerId: customerId },
    data: { plano: 'free', assinaturaAtiva: false, assinaturaAteEm: null },
  })
  console.log('[Webhook] Assinatura cancelada: customer=', customerId)
}
