import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { requireAuth } from '../middleware/requireAuth.js'

const router = Router()

// GET /api/plano — retorna { plano, assinaturaAtiva } do usuário logado
router.get('/plano', requireAuth, async (req, res) => {
  const { userId } = req.auth

  try {
    const usuario = await prisma.usuario.findUnique({
      where: { clerkUserId: userId },
      select: { plano: true, assinaturaAtiva: true },
    })

    // Usuário autenticado mas ainda não criado no banco (antes do primeiro login POST /api/usuarios)
    if (!usuario) return res.json({ plano: 'free', assinaturaAtiva: false })

    res.json({ plano: usuario.plano, assinaturaAtiva: usuario.assinaturaAtiva })
  } catch (err) {
    console.error('[Plano]', err)
    res.status(500).json({ error: 'Erro ao consultar plano.' })
  }
})

export default router
