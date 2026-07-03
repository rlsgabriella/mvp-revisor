import { GoogleGenerativeAI } from '@google/generative-ai'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY)

// Extrai o JSON do texto de forma robusta, ignorando qualquer coisa em volta
function extrairJson(text) {
  const inicio = text.indexOf('{')
  const fim = text.lastIndexOf('}')
  if (inicio === -1 || fim === -1) {
    throw new Error('Resposta do Gemini não contém JSON válido: ' + text.slice(0, 200))
  }
  return JSON.parse(text.slice(inicio, fim + 1))
}

// Tenta de novo em erros temporários (503/429/500), esperando mais a cada vez
async function comRetry(fn, tentativas = 4) {
  for (let i = 0; i < tentativas; i++) {
    try {
      return await fn()
    } catch (err) {
      const status = err?.status
      const temporario = status === 503 || status === 429 || status === 500
      const ultima = i === tentativas - 1
      if (!temporario || ultima) throw err
      const espera = 1000 * Math.pow(2, i) // 1s, 2s, 4s, 8s
      console.warn(`[Gemini] ${status} — tentativa ${i + 1} falhou, esperando ${espera}ms`)
      await new Promise(r => setTimeout(r, espera))
    }
  }
}

// Análise barata: score + pontos fracos + exemplo (roda ANTES do pagamento)
export async function analisarCvPreview(cvTexto) {
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.5-flash',
    generationConfig: { responseMimeType: 'application/json' },
  })

  const prompt = `Analise o currículo abaixo e retorne APENAS um JSON válido (sem markdown, sem blocos de código) com este formato exato:
{
  "score": <número de 0 a 100>,
  "pontosFracos": ["<ponto fraco 1>", "<ponto fraco 2>", "<ponto fraco 3>"],
  "exemploMelhoria": {
    "original": "<trecho original do CV>",
    "melhorado": "<versão melhorada do mesmo trecho>"
  },
  "resumo": "<1 frase de diagnóstico geral do currículo>"
}

Critérios de pontuação: clareza, objetividade, uso de verbos de ação, resultados quantificados, formatação e relevância das informações.

Currículo:
${cvTexto}`

  const result = await comRetry(() => model.generateContent(prompt))
  return extrairJson(result.response.text())
}

// Reescrita completa (roda SOMENTE após pagamento confirmado pelo webhook)
export async function reescreverCvCompleto(cvTexto) {
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.5-flash',
    generationConfig: { responseMimeType: 'application/json' },
  })

  const prompt = `Você é um especialista em recrutamento e desenvolvimento de carreira. Reescreva o currículo abaixo de forma completa, profissional e impactante. Use verbos de ação, quantifique conquistas quando possível e organize de forma clara.

Retorne APENAS um JSON válido (sem markdown) com este formato:
{
  "nome": "<nome completo>",
  "titulo": "<título profissional objetivo>",
  "resumo": "<resumo profissional em 3-4 linhas impactantes>",
  "experiencias": [
    {
      "cargo": "<cargo>",
      "empresa": "<empresa>",
      "periodo": "<mês/ano – mês/ano ou Atual>",
      "descricao": ["<conquista/responsabilidade 1 com verbo de ação>", "<conquista 2>", "<conquista 3>"]
    }
  ],
  "formacao": [
    {
      "curso": "<curso>",
      "instituicao": "<instituição>",
      "ano": "<ano de conclusão ou previsão>"
    }
  ],
  "habilidades": ["<habilidade técnica 1>", "<habilidade 2>", "<habilidade 3>"],
  "idiomas": ["<Idioma – Nível (ex: Inglês – Avançado)>"],
  "diferenciais": "<2-3 linhas sobre o que torna este profissional único>"
}

Currículo original:
${cvTexto}`

  const result = await comRetry(() => model.generateContent(prompt))
  return extrairJson(result.response.text())
}