import { Router } from 'express'
import { requireAuth } from '../middleware/requireAuth.js'
import { prisma } from '../lib/prisma.js'

const router = Router()

// POST /api/usuarios — chamado no frontend após login
// Cria ou atualiza o usuário no banco usando o clerkUserId
router.post('/', requireAuth, async (req, res) => {
  const { userId } = req.auth
  const { nome, email, telefone } = req.body

  if (!nome || !email) {
    return res.status(400).json({ error: 'Nome e e-mail são obrigatórios.' })
  }

  try {
    const usuario = await prisma.usuario.upsert({
      where:  { clerkUserId: userId },
      update: { nome, email, telefone },
      create: { clerkUserId: userId, nome, email, telefone },
    })
    res.json(usuario)
  } catch (err) {
    console.error('[Usuários]', err)
    res.status(500).json({ error: 'Erro ao salvar usuário.' })
  }
})

// GET /api/usuarios/me — retorna o usuário logado
router.get('/me', requireAuth, async (req, res) => {
  const { userId } = req.auth
  try {
    const usuario = await prisma.usuario.findUnique({ where: { clerkUserId: userId } })
    if (!usuario) return res.status(404).json({ error: 'Usuário não encontrado.' })
    res.json(usuario)
  } catch (err) {
    console.error('[Usuários]', err)
    res.status(500).json({ error: 'Erro ao buscar usuário.' })
  }
})

export default router
