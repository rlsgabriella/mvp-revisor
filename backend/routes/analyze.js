import { Router } from 'express'
import multer from 'multer'
import { createRequire } from 'module'
import { unlink, readFileSync, mkdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { prisma } from '../lib/prisma.js'
import { analisarCvPreview } from '../services/gemini.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const UPLOAD_DIR = join(__dirname, '../uploads')
mkdirSync(UPLOAD_DIR, { recursive: true })

// pdf-parse é CJS — createRequire evita o carregamento de arquivos de teste do pacote
const require  = createRequire(import.meta.url)
const pdfParse = require('pdf-parse/lib/pdf-parse.js')

const upload = multer({
  dest: UPLOAD_DIR,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') return cb(null, true)
    cb(new Error('Apenas arquivos PDF são aceitos.'))
  },
})

const router = Router()

// POST /api/analyze
// Extrai texto do PDF, analisa com Gemini (preview), cria Pedido {status:"preview"}
// Não requer auth — fluxo anônimo permitido antes do pagamento
router.post('/analyze', upload.single('cv'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Nenhum arquivo enviado.' })
  }

  const filePath = req.file.path
  const apagar   = () => unlink(filePath, () => {})

  try {
    const dataBuffer = readFileSync(filePath)
    const pdfData    = await pdfParse(dataBuffer)
    const cvTexto    = pdfData.text?.trim()

    if (!cvTexto || cvTexto.length < 100) {
      apagar()
      return res.status(422).json({
        error: 'Não foi possível extrair texto do PDF. O arquivo pode estar escaneado como imagem.',
      })
    }

    const previewJson = await analisarCvPreview(cvTexto)

    const pedido = await prisma.pedido.create({
      data: {
        status:         'preview',
        previewJson,
        cvOriginalTexto: cvTexto, // salvo para reescrita após pagamento (LGPD: apagado no webhook após reescrita)
      },
    })

    // LGPD: apaga o PDF do upload imediatamente após processar
    apagar()

    res.json({ pedidoId: pedido.id, preview: previewJson })
  } catch (err) {
    apagar()
    console.error('[Analyze]', err)
    res.status(500).json({ error: 'Erro ao analisar currículo. Tente novamente.' })
  }
})

export default router
