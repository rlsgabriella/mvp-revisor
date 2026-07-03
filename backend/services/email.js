import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

export async function enviarEmailCvPronto({ email, nome, pedidoId }) {
  const url = `${process.env.CLIENT_URL}/resultado?pedidoId=${pedidoId}`

  await resend.emails.send({
    from: process.env.RESEND_FROM || 'revisor@seudominio.com.br',
    to: email,
    subject: '✅ Seu CV otimizado está pronto!',
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">Seu currículo foi otimizado!</h2>
        <p>Olá${nome ? `, ${nome.split(' ')[0]}` : ''}!</p>
        <p>Seu currículo reescrito com IA está pronto para download. Clique no botão abaixo para acessar:</p>
        <a href="${url}" style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; margin: 16px 0;">
          Baixar meu CV otimizado
        </a>
        <p style="color: #6b7280; font-size: 14px;">Se o botão não funcionar, acesse: <a href="${url}">${url}</a></p>
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
        <p style="color: #9ca3af; font-size: 12px;">Revisor de Currículo IA</p>
      </div>
    `,
  })
}

export async function enviarEmailErro({ email }) {
  await resend.emails.send({
    from: process.env.RESEND_FROM || 'revisor@seudominio.com.br',
    to: email,
    subject: 'Problema ao processar seu CV',
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #dc2626;">Ocorreu um problema</h2>
        <p>Tivemos um problema ao processar seu currículo. Nossa equipe já foi notificada.</p>
        <p>Entre em contato pelo WhatsApp ou responda este e-mail para suporte.</p>
      </div>
    `,
  })
}
