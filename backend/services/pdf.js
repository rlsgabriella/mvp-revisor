import puppeteer from 'puppeteer'
import { mkdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const PDF_DIR = join(__dirname, '../pdfs')
mkdirSync(PDF_DIR, { recursive: true })

function gerarHtml(cv) {
  const experienciasHtml = (cv.experiencias || []).map(exp => `
    <div class="exp-item">
      <div class="exp-header">
        <span class="exp-cargo">${exp.cargo}</span>
        <span class="exp-periodo">${exp.periodo}</span>
      </div>
      <div class="exp-empresa">${exp.empresa}</div>
      <ul class="exp-desc">
        ${(exp.descricao || []).map(d => `<li>${d}</li>`).join('')}
      </ul>
    </div>
  `).join('')

  const formacaoHtml = (cv.formacao || []).map(f => `
    <div class="form-item">
      <strong>${f.curso}</strong> — ${f.instituicao} (${f.ano})
    </div>
  `).join('')

  const habilidadesHtml = (cv.habilidades || []).map(h => `<span class="tag">${h}</span>`).join('')
  const idiomasHtml = (cv.idiomas || []).map(i => `<span class="tag">${i}</span>`).join('')

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #1f2937; font-size: 11pt; line-height: 1.5; }
    .page { max-width: 780px; margin: 0 auto; padding: 40px 48px; }
    header { border-bottom: 3px solid #2563eb; padding-bottom: 20px; margin-bottom: 24px; }
    .nome { font-size: 26pt; font-weight: 700; color: #111827; }
    .titulo { font-size: 13pt; color: #2563eb; font-weight: 500; margin-top: 4px; }
    .resumo { margin-top: 10px; color: #374151; font-size: 10.5pt; }
    section { margin-bottom: 22px; }
    h2 { font-size: 12pt; font-weight: 700; text-transform: uppercase; letter-spacing: 1px;
         color: #2563eb; border-bottom: 1px solid #dbeafe; padding-bottom: 4px; margin-bottom: 12px; }
    .exp-item { margin-bottom: 14px; }
    .exp-header { display: flex; justify-content: space-between; align-items: baseline; }
    .exp-cargo { font-weight: 600; font-size: 11pt; }
    .exp-periodo { font-size: 9.5pt; color: #6b7280; }
    .exp-empresa { color: #4b5563; font-size: 10pt; margin: 2px 0 6px; }
    .exp-desc { padding-left: 18px; color: #374151; }
    .exp-desc li { margin-bottom: 3px; font-size: 10.5pt; }
    .form-item { margin-bottom: 8px; font-size: 10.5pt; }
    .tags { display: flex; flex-wrap: wrap; gap: 6px; }
    .tag { background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe;
           border-radius: 4px; padding: 2px 10px; font-size: 9.5pt; }
    .diferenciais { background: #f0fdf4; border-left: 3px solid #16a34a;
                    padding: 10px 14px; border-radius: 4px; color: #166534; font-size: 10.5pt; }
    .badge { background: #2563eb; color: white; padding: 4px 12px; border-radius: 20px;
             font-size: 9pt; font-weight: 600; display: inline-block; margin-top: 8px; }
  </style>
</head>
<body>
  <div class="page">
    <header>
      <div class="nome">${cv.nome || ''}</div>
      <div class="titulo">${cv.titulo || ''}</div>
      <div class="resumo">${cv.resumo || ''}</div>
      <span class="badge">✦ CV Otimizado por IA</span>
    </header>

    ${cv.experiencias?.length ? `
    <section>
      <h2>Experiência Profissional</h2>
      ${experienciasHtml}
    </section>` : ''}

    ${cv.formacao?.length ? `
    <section>
      <h2>Formação Acadêmica</h2>
      ${formacaoHtml}
    </section>` : ''}

    ${cv.habilidades?.length ? `
    <section>
      <h2>Habilidades</h2>
      <div class="tags">${habilidadesHtml}</div>
    </section>` : ''}

    ${cv.idiomas?.length ? `
    <section>
      <h2>Idiomas</h2>
      <div class="tags">${idiomasHtml}</div>
    </section>` : ''}

    ${cv.diferenciais ? `
    <section>
      <h2>Diferenciais</h2>
      <div class="diferenciais">${cv.diferenciais}</div>
    </section>` : ''}
  </div>
</body>
</html>`
}

export async function gerarPdf(cvJson, pedidoId) {
  const html = gerarHtml(cvJson)
  const outputPath = join(PDF_DIR, `cv-${pedidoId}.pdf`)

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  })

  try {
    const page = await browser.newPage()
    await page.setContent(html, { waitUntil: 'networkidle0' })
    await page.pdf({
      path: outputPath,
      format: 'A4',
      printBackground: true,
      margin: { top: '0', right: '0', bottom: '0', left: '0' },
    })
  } finally {
    await browser.close()
  }

  return outputPath
}
