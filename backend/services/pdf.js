import PDFDocument from 'pdfkit'
import { createWriteStream, mkdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const PDF_DIR   = join(__dirname, '../uploads/pdfs')
mkdirSync(PDF_DIR, { recursive: true })

// ── helpers de layout ─────────────────────────────────────────────
function secao(doc, titulo) {
  doc.moveDown(0.7)
  doc
    .fontSize(9).font('Helvetica-Bold')
    .fillColor('#2563eb')
    .text(titulo.toUpperCase(), { characterSpacing: 0.9 })
  const y = doc.y + 3
  doc
    .moveTo(50, y).lineTo(545, y)
    .strokeColor('#bfdbfe').lineWidth(0.7).stroke()
  doc.moveDown(0.45)
}

function tagLine(doc, items = []) {
  if (!items.length) return
  const tags = items.join('  ·  ')
  doc.fontSize(9.5).font('Helvetica').fillColor('#1d4ed8').text(tags)
}

// ── exportação principal ──────────────────────────────────────────
export function gerarPdf(cvJson, pedidoId) {
  const outputPath = join(PDF_DIR, `cv-${pedidoId}.pdf`)

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size:    'A4',
      margins: { top: 48, bottom: 48, left: 52, right: 52 },
      info:    { Title: `CV — ${cvJson.nome || 'Profissional'}` },
    })

    const stream = createWriteStream(outputPath)
    doc.pipe(stream)
    stream.on('error', reject)
    stream.on('finish', () => resolve(outputPath))

    // ── Cabeçalho ──────────────────────────────────────────────────
    doc
      .fontSize(22).font('Helvetica-Bold').fillColor('#111827')
      .text(cvJson.nome || '', { lineGap: 2 })

    doc
      .fontSize(12).font('Helvetica').fillColor('#2563eb')
      .text(cvJson.titulo || '', { lineGap: 1 })

    if (cvJson.resumo) {
      doc.moveDown(0.3)
      doc.fontSize(9.8).font('Helvetica').fillColor('#374151').text(cvJson.resumo, { lineGap: 2 })
    }

    // linha separadora azul
    doc.moveDown(0.5)
    doc.moveTo(52, doc.y).lineTo(543, doc.y).strokeColor('#2563eb').lineWidth(2).stroke()

    // ── Experiência ────────────────────────────────────────────────
    if (cvJson.experiencias?.length) {
      secao(doc, 'Experiencia Profissional')

      for (const exp of cvJson.experiencias) {
        // cargo + periodo na mesma linha
        const cargoY = doc.y
        doc.fontSize(10.5).font('Helvetica-Bold').fillColor('#111827')
           .text(exp.cargo || '', 52, cargoY, { continued: false, width: 340 })

        if (exp.periodo) {
          doc.fontSize(9).font('Helvetica').fillColor('#6b7280')
             .text(exp.periodo, 52, cargoY, { align: 'right', width: 491 })
        }

        doc.fontSize(9.5).font('Helvetica').fillColor('#4b5563')
           .text(exp.empresa || '', { lineGap: 1 })

        if (exp.descricao?.length) {
          doc.moveDown(0.15)
          for (const d of exp.descricao) {
            doc.fontSize(9.5).font('Helvetica').fillColor('#374151')
               .text(`• ${d}`, { indent: 8, lineGap: 1.5 })
          }
        }
        doc.moveDown(0.4)
      }
    }

    // ── Formação ───────────────────────────────────────────────────
    if (cvJson.formacao?.length) {
      secao(doc, 'Formacao Academica')

      for (const f of cvJson.formacao) {
        doc.fontSize(10).font('Helvetica-Bold').fillColor('#111827')
           .text(`${f.curso || ''}`, { continued: true })
        doc.font('Helvetica').fillColor('#4b5563')
           .text(`  —  ${f.instituicao || ''}  (${f.ano || ''})`)
        doc.moveDown(0.2)
      }
    }

    // ── Habilidades ────────────────────────────────────────────────
    if (cvJson.habilidades?.length) {
      secao(doc, 'Habilidades')
      tagLine(doc, cvJson.habilidades)
    }

    // ── Idiomas ────────────────────────────────────────────────────
    if (cvJson.idiomas?.length) {
      secao(doc, 'Idiomas')
      tagLine(doc, cvJson.idiomas)
    }

    // ── Diferenciais ───────────────────────────────────────────────
    if (cvJson.diferenciais) {
      secao(doc, 'Diferenciais')
      const dx = 52, dy = doc.y
      const dw = 491, dh = doc.heightOfString(cvJson.diferenciais, { width: dw - 20 }) + 16
      doc.roundedRect(dx, dy, dw, dh, 4).fill('#f0fdf4')
      doc.fontSize(9.5).font('Helvetica').fillColor('#166534')
         .text(cvJson.diferenciais, dx + 10, dy + 8, { width: dw - 20, lineGap: 2 })
    }

    doc.end()
  })
}
