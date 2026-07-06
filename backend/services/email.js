import { Resend } from 'resend'
import { readFileSync, existsSync } from 'fs'

const resend = new Resend(process.env.RESEND_API_KEY)
const FROM   = process.env.RESEND_FROM || 'noreply@seudominio.com.br'

export async function enviarEmailCvPronto({ email, nome, pedidoId, pdfPath }) {
  const url        = `${process.env.CLIENT_URL}/resultado?pedidoId=${pedidoId}`
  const primeiroNome = nome ? nome.split(' ')[0] : ''

  const attachments = []
  if (pdfPath && existsSync(pdfPath)) {
    attachments.push({
      filename: 'curriculo-otimizado.pdf',
      content:  readFileSync(pdfPath),
    })
  }

  await resend.emails.send({
    from: FROM,
    to:   email,
    subject: 'Seu currículo reescrito está pronto para download',
    attachments,
    html: `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1f2937;">
        <div style="background: #2563eb; padding: 32px 40px; border-radius: 12px 12px 0 0;">
          <h1 style="color: #fff; margin: 0; font-size: 22px; font-weight: 700;">Currículo pronto! 🎉</h1>
        </div>

        <div style="background: #ffffff; padding: 32px 40px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 12px 12px;">
          <p style="margin: 0 0 16px;">Olá${primeiroNome ? `, <strong>${primeiroNome}</strong>` : ''}!</p>

          <p style="margin: 0 0 16px; line-height: 1.6;">
            Seu currículo foi reescrito e está em anexo neste e-mail em formato PDF,
            pronto para enviar para recrutadores.
          </p>

          <p style="margin: 0 0 24px; line-height: 1.6;">
            Você também pode acessar e baixar a qualquer momento pelo link abaixo:
          </p>

          <div style="text-align: center; margin: 0 0 28px;">
            <a href="${url}"
               style="display: inline-block; background: #2563eb; color: #ffffff;
                      padding: 14px 32px; border-radius: 8px; text-decoration: none;
                      font-weight: 600; font-size: 15px;">
              Acessar meu currículo
            </a>
          </div>

          <p style="margin: 0; color: #6b7280; font-size: 13px;">
            Se o botão não funcionar, copie e cole este link no navegador:<br>
            <a href="${url}" style="color: #2563eb;">${url}</a>
          </p>

          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 28px 0 20px;" />

          <p style="margin: 0; color: #9ca3af; font-size: 12px;">
            Este e-mail foi enviado automaticamente. Em caso de dúvidas, responda esta mensagem.
          </p>
        </div>
      </div>
    `,
  })
}

export async function enviarEmailErro({ email }) {
  await resend.emails.send({
    from: FROM,
    to:   email,
    subject: 'Problema ao processar seu currículo',
    html: `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1f2937;">
        <div style="background: #dc2626; padding: 32px 40px; border-radius: 12px 12px 0 0;">
          <h1 style="color: #fff; margin: 0; font-size: 22px; font-weight: 700;">Tivemos um problema</h1>
        </div>
        <div style="background: #ffffff; padding: 32px 40px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 12px 12px;">
          <p style="margin: 0 0 16px; line-height: 1.6;">
            Ocorreu um erro ao processar seu currículo. Nossa equipe já foi notificada.
          </p>
          <p style="margin: 0; line-height: 1.6;">
            Responda este e-mail ou entre em contato pelo suporte para que possamos ajudá-lo.
          </p>
        </div>
      </div>
    `,
  })
}
