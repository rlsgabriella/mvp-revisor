import { useState, useEffect } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'

// ─── PREÇOS — troque os valores aqui ──────────────────────────────
const PRECO_AVULSO = 'R$ 19,90'
const PRECO_MENSAL = 'R$ 39,90'
// ──────────────────────────────────────────────────────────────────

// Contador animado (0 → valor final) sem depender de API do framer-motion
function useCountUp(target, duration = 1400) {
  const [value, setValue] = useState(0)
  useEffect(() => {
    if (!target) return
    let start = null
    const step = ts => {
      if (!start) start = ts
      const p = Math.min((ts - start) / duration, 1)
      const eased = 1 - Math.pow(1 - p, 3) // easeOutCubic
      setValue(Math.round(eased * target))
      if (p < 1) requestAnimationFrame(step)
    }
    const id = requestAnimationFrame(step)
    return () => cancelAnimationFrame(id)
  }, [target, duration])
  return value
}

function ScoreCircle({ score, scoreClass }) {
  const display = useCountUp(score)
  return (
    <motion.div
      className={`score-circle ${scoreClass}`}
      initial={{ scale: 0.65, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.55, ease: [0.34, 1.4, 0.64, 1] }}
    >
      <span>{display}</span>
      <span className="score-label">/100</span>
    </motion.div>
  )
}

// Variantes de animação reutilizáveis
const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.42, delay, ease: 'easeOut' },
})

export default function Preview() {
  const [params] = useSearchParams()
  const pedidoId = params.get('pedidoId')
  const navigate = useNavigate()

  const [preview, setPreview]       = useState(null)
  const [email, setEmail]           = useState('')
  const [whatsapp, setWhatsapp]     = useState('')
  const [loadingPlan, setLoadingPlan] = useState(null) // 'avulso' | 'mensal' | null
  const [error, setError]           = useState('')

  useEffect(() => {
    if (!pedidoId) { navigate('/'); return }
    const cached = sessionStorage.getItem(`preview-${pedidoId}`)
    if (cached) { setPreview(JSON.parse(cached)); return }
    fetch(`/api/result/${pedidoId}`)
      .then(r => r.json())
      .then(d => { if (d.previewJson) setPreview(d.previewJson) })
      .catch(() => navigate('/'))
  }, [pedidoId])

  async function handlePlan(e, plano) {
    e.preventDefault()
    if (!email) {
      setError('Informe seu e-mail para continuar.')
      document.getElementById('campo-email')?.focus()
      return
    }
    setError('')
    setLoadingPlan(plano)

    const endpoint = plano === 'mensal' ? '/api/checkout-assinatura' : '/api/checkout'

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pedidoId, email, whatsapp }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Erro ao criar checkout')
      window.location.href = data.url
    } catch (err) {
      setError(err.message)
      setLoadingPlan(null)
    }
  }

  const scoreClass = !preview ? '' :
    preview.score >= 70 ? 'score-high' :
    preview.score >= 40 ? 'score-mid' : 'score-low'

  const scoreMensagem = !preview ? '' :
    preview.score >= 70 ? 'Bom, mas ainda dá para melhorar' :
    preview.score >= 40 ? 'Médio — precisa de atenção' :
    'Crítico — melhoria urgente'

  if (!preview) {
    return (
      <main className="container page">
        <div className="processing-center">
          <div className="spinner" />
          <p style={{ color: 'var(--gray-500)' }}>Carregando análise...</p>
        </div>
      </main>
    )
  }

  return (
    <main className="container page">

      {/* Título */}
      <motion.div style={{ textAlign: 'center', marginBottom: '2rem' }} {...fadeUp(0)}>
        <h1 className="page-title">Análise do seu currículo</h1>
        <p style={{ color: 'var(--gray-500)' }}>{preview.resumo}</p>
      </motion.div>

      {/* Score */}
      <motion.div className="card" style={{ textAlign: 'center' }} {...fadeUp(0.08)}>
        <ScoreCircle score={preview.score} scoreClass={scoreClass} />
        <p style={{ color: 'var(--gray-500)', fontSize: '.9rem' }}>{scoreMensagem}</p>
      </motion.div>

      {/* Pontos Fracos */}
      {preview.pontosFracos?.length > 0 && (
        <motion.div className="card" {...fadeUp(0.18)}>
          <h2 className="section-title">⚠️ Pontos que estão te prejudicando</h2>
          <ul className="weak-list">
            {preview.pontosFracos.map((p, i) => (
              <motion.li
                key={i}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.28 + i * 0.09, duration: 0.35, ease: 'easeOut' }}
              >
                {p}
              </motion.li>
            ))}
          </ul>
        </motion.div>
      )}

      {/* Exemplo de Melhoria */}
      {preview.exemploMelhoria && (
        <motion.div className="card" {...fadeUp(0.28)}>
          <h2 className="section-title">✏️ Exemplo de melhoria</h2>
          <div className="diff-box">
            <div className="diff-before">
              <div className="diff-label">Original</div>
              {preview.exemploMelhoria.original}
            </div>
            <div className="diff-after">
              <div className="diff-label">Versão melhorada</div>
              {preview.exemploMelhoria.melhorado}
            </div>
          </div>
        </motion.div>
      )}

      {/* ── Seção de Planos ───────────────────────────────────────── */}
      <motion.div className="paywall-section" {...fadeUp(0.38)}>
        <h3>🚀 Escolha como desbloquear seu CV</h3>
        <p className="paywall-subtitle">
          Currículo profissional reescrito por IA, pronto para impressionar recrutadores.
        </p>

        {/* Formulário de contato — compartilhado entre os dois planos */}
        <div className="contact-row">
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label" htmlFor="campo-email">E-mail *</label>
            <input
              id="campo-email"
              type="email"
              className="form-input"
              placeholder="seu@email.com"
              value={email}
              onChange={e => { setEmail(e.target.value); setError('') }}
            />
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">
              WhatsApp{' '}
              <span style={{ color: 'var(--gray-400)', fontWeight: 400 }}>(opcional)</span>
            </label>
            <input
              type="tel"
              className="form-input"
              placeholder="(11) 99999-9999"
              value={whatsapp}
              onChange={e => setWhatsapp(e.target.value)}
            />
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {/* Cards de plano */}
        <div className="plans-grid">

          {/* AVULSO */}
          <div className="plan-card">
            <div className="plan-name">Avulso</div>
            <div className="plan-price">{PRECO_AVULSO}</div>
            <div className="plan-desc">Esta análise · pagamento único</div>
            <ul className="plan-features">
              <li>1 CV reescrito completo</li>
              <li>Download em PDF</li>
              <li>Envio por e-mail e WhatsApp</li>
            </ul>
            <button
              className="btn btn-outline btn-full"
              onClick={e => handlePlan(e, 'avulso')}
              disabled={!!loadingPlan}
            >
              {loadingPlan === 'avulso' ? '⏳ Redirecionando...' : 'Comprar agora'}
            </button>
          </div>

          {/* MENSAL — destacado */}
          <div className="plan-card featured">
            <div className="plan-badge">⭐ Mais popular</div>
            <div className="plan-name" style={{ color: 'var(--blue)' }}>Mensal</div>
            <div className="plan-price">
              {PRECO_MENSAL}
              <span className="plan-price-period">/mês</span>
            </div>
            <div className="plan-desc">Revisões ilimitadas todo mês</div>
            <ul className="plan-features">
              <li>CVs ilimitados por mês</li>
              <li>Carta de apresentação</li>
              <li>Otimização de LinkedIn</li>
              <li>Suporte prioritário</li>
            </ul>
            <button
              className="btn btn-primary btn-full"
              onClick={e => handlePlan(e, 'mensal')}
              disabled={!!loadingPlan}
            >
              {loadingPlan === 'mensal' ? '⏳ Redirecionando...' : 'Assinar agora'}
            </button>
          </div>

        </div>

        <p style={{ textAlign: 'center', fontSize: '.78rem', color: 'var(--gray-400)', marginTop: '1.25rem' }}>
          🔒 Pagamento seguro via Stripe · Cartão e Pix
        </p>
      </motion.div>
    </main>
  )
}
