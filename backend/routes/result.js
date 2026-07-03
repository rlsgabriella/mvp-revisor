import { Router } from 'express'
import { createReadStream, existsSync } from 'fs'
import { basename } from 'path'
import { prisma } from '../lib/prisma.js'

const router = Router()

// GET /api/result/:pedidoId
// Usado pelo frontend para polling — retorna status e dados do pedido
router.get('/result/:pedidoId', async (req, res) => {
  const { pedidoId } = req.params

  try {
    const pedido = await prisma.pedido.findUnique({
      where: { id: pedidoId },
      select: {
        id: true,
        status: true,
        previewJson: true,
        cvOtimizadoTexto: true,
        pdfPath: true,
        emailCliente: true,
      },
    })

    if (!pedido) return res.status(404).json({ error: 'Pedido não encontrado.' })

    const payload = {
      pedidoId: pedido.id,
      status: pedido.status,
      previewJson: pedido.previewJson,
    }

    if (pedido.status === 'done') {
      payload.downloadUrl = `/api/result/${pedidoId}/download`
      payload.cvOtimizado = pedido.cvOtimizadoTexto
        ? JSON.parse(pedido.cvOtimizadoTexto)
        : null
    }

    res.json(payload)
  } catch (err) {
    console.error('[Result]', err)
    res.status(500).json({ error: 'Erro ao buscar resultado.' })
  }
})

// GET /api/result/:pedidoId/download
// Stream do PDF gerado — disponível apenas quando status === "done"
router.get('/result/:pedidoId/download', async (req, res) => {
  const { pedidoId } = req.params

  try {
    const pedido = await prisma.pedido.findUnique({
      where: { id: pedidoId },
      select: { status: true, pdfPath: true },
    })

    if (!pedido) return res.status(404).json({ error: 'Pedido não encontrado.' })
    if (pedido.status !== 'done') {
      return res.status(402).json({ error: 'CV ainda não está pronto.' })
    }
    if (!pedido.pdfPath || !existsSync(pedido.pdfPath)) {
      return res.status(404).json({ error: 'Arquivo PDF não encontrado.' })
    }

    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Disposition', `attachment; filename="cv-otimizado-${pedidoId}.pdf"`)
    createReadStream(pedido.pdfPath).pipe(res)
  } catch (err) {
    console.error('[Download]', err)
    res.status(500).json({ error: 'Erro ao baixar PDF.' })
  }
})

export default router
