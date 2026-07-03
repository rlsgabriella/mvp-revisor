// Integração WAHA (WhatsApp HTTP API) — sem n8n, chamada HTTP direta
// chatId deve estar no formato 5511999999999@c.us (NUNCA @lid)
export async function enviarWhatsApp({ whatsapp, mensagem }) {
  if (!whatsapp || !process.env.WAHA_URL) return

  const numero = whatsapp.replace(/\D/g, '')
  if (!numero) return

  const chatId = `${numero}@c.us`

  const res = await fetch(`${process.env.WAHA_URL}/api/sendText`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      session: process.env.WAHA_SESSION || 'default',
      chatId,
      text: mensagem,
    }),
  })

  if (!res.ok) {
    const body = await res.text()
    console.error('[WAHA] Erro ao enviar mensagem:', res.status, body)
  }
}
