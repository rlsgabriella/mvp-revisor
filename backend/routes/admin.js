import { Router } from 'express'
import { prisma } from '../lib/prisma.js'

const router = Router()

// GET /api/admin/pedido/:id
// Rota temporária de debug — retorna pedido completo do banco (incluindo campos LGPD sensíveis)
// REMOVER antes de ir para produção
router.get('/admin/pedido/:id', async (req, res) => {
  try {
    const pedido = await prisma.pedido.findUnique({
      where: { id: req.params.id },
    })
    if (!pedido) return res.status(404).json({ error: 'Pedido não encontrado.' })
    res.json(pedido)
  } catch (err) {
    console.error('[Admin]', err)
    res.status(500).json({ error: err.message })
  }
})

export default router
