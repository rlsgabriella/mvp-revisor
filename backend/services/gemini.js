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

  const prompt = `Você é um recrutador sênior especializado em tecnologia com 15 anos de experiência contratando para empresas como Nubank, iFood, Mercado Livre, e startups brasileiras de alto crescimento. Você conhece profundamente os algoritmos ATS usados no Brasil.

Analise o currículo abaixo com olhar crítico e HONESTO. Não elogie o que não merece elogio. Não invente informações que não estão no currículo.

REGRAS IMPORTANTES:
- Baseie a análise APENAS no que está escrito no currículo — nunca invente conquistas, métricas ou informações
- Seja específico: cite seções ou trechos reais do CV ao apontar problemas
- Score honesto: CVs sem métricas quantificadas NUNCA passam de 75. CVs com erros graves ficam abaixo de 50.
- NUNCA dê score acima de 88 — nenhum CV é perfeito

Retorne APENAS um JSON válido (sem markdown, sem texto fora do JSON):
{
  "score": <0-100>,
  "scorePorCriterio": {
    "impactoResultados": <0-25, peso maior: sem números/métricas perde muito aqui>,
    "clarezaObjetividade": <0-20>,
    "otimizacaoATS": <0-20, palavras-chave técnicas, formatação legível por máquina>,
    "progressaoCarreira": <0-20, trajetória lógica e crescimento visível>,
    "diferenciacaoMercado": <0-15, o que torna esse profissional único>
  },
  "nivelProfissional": "<Junior | Pleno | Sênior | Especialista> baseado no conteúdo real",
  "resumo": "<2-3 frases diretas: o que está bom E o que está custando oportunidades>",
  "pontosFracos": [
    "<problema específico citando trecho real do CV>",
    "<problema específico citando trecho real do CV>",
    "<problema específico citando trecho real do CV>"
  ],
  "alertasATS": [
    "<problema que faz o CV ser filtrado automaticamente antes de chegar ao humano — só inclua se realmente existir no CV>"
  ],
  "exemploMelhoria": {
    "original": "<trecho LITERAL copiado do CV que está fraco>",
    "melhorado": "<versão reescrita com verbo de ação + contexto + resultado mensurável — baseado no que JÁ ESTÁ no CV, sem inventar>",
    "porqueEMelhor": "<explicação em 1 linha do que mudou>"
  },
  "proximosPassos": [
    "<ação concreta e prioritária que o profissional deve fazer AGORA>",
    "<segunda ação>",
    "<terceira ação>"
  ]
}

Currículo para análise:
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

  const prompt = `REGRA CRÍTICA: Reescreva com base APENAS nas informações que já estão no currículo. NÃO invente métricas, números, conquistas ou responsabilidades que não foram mencionadas. Se não há números no original, use linguagem de impacto sem inventar percentuais. O objetivo é reescrever melhor o que existe, não criar um currículo fictício.

Você é um especialista em recrutamento e desenvolvimento de carreira. Reescreva o currículo abaixo de forma completa, profissional e impactante. Use verbos de ação, quantifique conquistas apenas quando os números JÁ ESTIVEREM no currículo original, e organize de forma clara.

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