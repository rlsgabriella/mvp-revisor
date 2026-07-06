import { useState, useEffect } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { fetchWithRetry } from '../utils/fetchWithRetry.js'
import { motion } from 'framer-motion'
import { useAuth, useClerk } from '@clerk/clerk-react'
import {
  AlertTriangle, Edit3, CheckCircle, Target,
  CreditCard, Zap, Mail, Phone, Lock, ChevronRight, ShieldOff,
} from 'lucide-react'
import Aurora from '../components/Aurora.jsx'

const PRECO_AVULSO = 'R$ 19,90'
const PRECO_MENSAL = 'R$ 39,90'

function useCountUp(target, duration = 1400) {
  const [value, setValue] = useState(0)
  useEffect(() => {
    if (!target) return
    let start = null
    const step = ts => {
      if (!start) start = ts
      const p = Math.min((ts - start) / duration, 1)
      setValue(Math.round((1 - Math.pow(1 - p, 3)) * target))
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
      initial={{ scale: .65, opacity: 0 }}
      animate={{ scale: 1,   opacity: 1 }}
      transition={{ duration: .55, ease: [.34, 1.4, .64, 1] }}
    >
      <span style={{
        background: 'var(--grad)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        backgroundClip: 'text',
      }}>
        {display}
      </span>
      <span className="score-label" style={{ WebkitTextFillColor: 'inherit' }}>/100</span>
    </motion.div>
  )
}

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: .42, delay, ease: 'easeOut' },
})

export default function Preview() {
  const [params]  = useSearchParams()
  const pedidoId  = params.get('pedidoId')
  const navigate  = useNavigate()

  const { isSignedIn, getToken } = useAuth()
  const { openSignIn }           = useClerk()

  const [preview, setPreview]         = useState(null)
  const [email, setEmail]             = useState('')
  const [whatsapp, setWhatsapp]       = useState('')
  const [loadingPlan, setLoadingPlan] = useState(null)
  const [error, setError]             = useState('')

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

    if (plano === 'mensal' && !isSignedIn) {
      openSignIn({ afterSignInUrl: window.location.href })
      return
    }
    if (!email) {
      setError('Informe seu e-mail para continuar.')
      document.getElementById('campo-email')?.focus()
      return
    }

    setError(''); setLoadingPlan(plano)
    const endpoint = plano === 'mensal' ? '/api/checkout-assinatura' : '/api/checkout'

    try {
      const headers = { 'Content-Type': 'application/json' }
      if (plano === 'mensal') {
        const token = await getToken()
        if (token) headers['Authorization'] = `Bearer ${token}`
      }
      const res  = await fetchWithRetry(endpoint, { method: 'POST', headers, body: JSON.stringify({ pedidoId, email, whatsapp }) })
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
    preview.score >= 40 ? 'score-mid'  : 'score-low'

  const scoreMensagem = !preview ? '' :
    preview.score >= 70 ? 'Bom, mas ainda dá para melhorar' :
    preview.score >= 40 ? 'Médio — precisa de atenção' :
    'Crítico — melhoria urgente'

  if (!preview) {
    return (
      <div style={{ position: 'relative', minHeight: '100vh' }}>
        <Aurora />
        <div className="container page" style={{ position: 'relative', zIndex: 1 }}>
          <div className="processing-center" style={{ color: 'var(--text-lo)' }}>
            <div className="spinner" style={{ borderColor: 'rgba(255,255,255,.1)', borderTopColor: 'var(--indigo)' }} />
            <p>Carregando análise...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ position: 'relative', minHeight: '100vh', overflowX: 'hidden' }}>

      <Aurora />

      <div className="container page" style={{ position: 'relative', zIndex: 1 }}>

        {/* Título */}
        <motion.div style={{ textAlign: 'center', marginBottom: '2rem' }} {...fadeUp(0)}>
          <h1 className="dark-title" style={{ fontSize: 'clamp(1.5rem, 3vw, 2rem)' }}>
            Análise do seu <span className="ia-grad">currículo</span>
          </h1>
          <p style={{ color: 'var(--text-lo)', marginTop: '.4rem', fontSize: '.93rem' }}>{preview.resumo}</p>
        </motion.div>

        {/* Score */}
        <motion.div className="glass" style={{ textAlign: 'center' }} {...fadeUp(0.08)}>
          <ScoreCircle score={preview.score} scoreClass={scoreClass} />
          <p style={{ color: 'var(--text-lo)', fontSize: '.88rem' }}>{scoreMensagem}</p>
        </motion.div>

        {/* Pontos fracos */}
        {preview.pontosFracos?.length > 0 && (
          <motion.div className="glass" style={{ marginTop: '1.25rem' }} {...fadeUp(0.16)}>
            <h2 style={{ display: 'flex', alignItems: 'center', gap: '.6rem', fontSize: '1rem', fontWeight: 600, color: 'var(--text-hi)', marginBottom: '1rem' }}>
              <AlertTriangle size={18} color="#f87171" strokeWidth={2} />
              Pontos que estão te prejudicando
            </h2>
            <ul className="weak-list">
              {preview.pontosFracos.map((p, i) => (
                <motion.li
                  key={i}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: .26 + i * .09, duration: .34 }}
                >
                  <AlertTriangle size={14} strokeWidth={2} />
                  {p}
                </motion.li>
              ))}
            </ul>
          </motion.div>
        )}

        {/* Exemplo de melhoria */}
        {preview.exemploMelhoria?.original && (
          <motion.div className="glass" style={{ marginTop: '1.25rem' }} {...fadeUp(0.24)}>
            <h2 style={{ display: 'flex', alignItems: 'center', gap: '.6rem', fontSize: '1rem', fontWeight: 600, color: 'var(--text-hi)', marginBottom: '1rem' }}>
              <Edit3 size={17} color="var(--indigo)" strokeWidth={2} />
              Exemplo de melhoria
            </h2>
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
            {preview.exemploMelhoria.porqueEMelhor && (
              <p style={{ marginTop: '.75rem', fontSize: '.83rem', color: 'var(--text-lo)', fontStyle: 'italic' }}>
                {preview.exemploMelhoria.porqueEMelhor}
              </p>
            )}
          </motion.div>
        )}

        {/* CV reescrito — bloqueado (teaser) */}
        <motion.div className="glass" style={{ marginTop: '1.25rem', position: 'relative', overflow: 'hidden', minHeight: 140 }} {...fadeUp(0.30)}>
          {/* conteúdo fictício borrado */}
          <div style={{ filter: 'blur(5px)', opacity: .35, pointerEvents: 'none', userSelect: 'none' }}>
            <div style={{ height: 18, background: 'rgba(255,255,255,.2)', borderRadius: 4, width: '55%', marginBottom: '.5rem' }} />
            <div style={{ height: 12, background: 'rgba(99,102,241,.3)', borderRadius: 4, width: '38%', marginBottom: '1rem' }} />
            {[90, 75, 85, 60].map((w, i) => (
              <div key={i} style={{ height: 10, background: 'rgba(255,255,255,.1)', borderRadius: 4, width: `${w}%`, marginBottom: '.35rem' }} />
            ))}
            <div style={{ display: 'flex', gap: '.4rem', marginTop: '.8rem' }}>
              {[72, 60, 80, 55].map((w, i) => (
                <div key={i} style={{ height: 22, background: 'rgba(99,102,241,.25)', borderRadius: 20, width: w }} />
              ))}
            </div>
          </div>
          {/* overlay de bloqueio */}
          <div style={{
            position: 'absolute', inset: 0,
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            background: 'rgba(10,10,26,.55)', backdropFilter: 'blur(2px)',
          }}>
            <Lock size={22} color="var(--indigo)" style={{ marginBottom: '.55rem' }} />
            <p style={{ color: 'var(--text-hi)', fontWeight: 600, fontSize: '.97rem', marginBottom: '.2rem' }}>
              CV reescrito disponível após pagamento
            </p>
            <p style={{ color: 'var(--text-lo)', fontSize: '.82rem' }}>
              Selecione um plano abaixo para desbloquear
            </p>
          </div>
        </motion.div>

        {/* ── Seção de planos ──────────────────────────────────── */}
        <motion.div className="paywall-dark" {...fadeUp(0.34)}>
          <h3>
            <Target size={18} style={{ display: 'inline', marginRight: '.5rem', color: 'var(--indigo)', verticalAlign: 'text-bottom' }} />
            Escolha como desbloquear seu CV
          </h3>
          <p>Currículo profissional reescrito por IA, pronto para impressionar recrutadores.</p>

          {/* Contato */}
          <div className="glass" style={{ marginBottom: '0' }}>
            <div className="contact-row">
              <div>
                <label className="dark-label" htmlFor="campo-email">
                  <Mail size={11} style={{ display: 'inline', marginRight: '.3rem', verticalAlign: 'middle' }} />
                  E-mail *
                </label>
                <input
                  id="campo-email"
                  type="email"
                  className="dark-input"
                  placeholder="seu@email.com"
                  value={email}
                  onChange={e => { setEmail(e.target.value); setError('') }}
                />
              </div>
              <div>
                <label className="dark-label">
                  <Phone size={11} style={{ display: 'inline', marginRight: '.3rem', verticalAlign: 'middle' }} />
                  WhatsApp <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(opcional)</span>
                </label>
                <input
                  type="tel"
                  className="dark-input"
                  placeholder="(11) 99999-9999"
                  value={whatsapp}
                  onChange={e => setWhatsapp(e.target.value)}
                />
              </div>
            </div>

            {error && <div className="alert-dark">{error}</div>}

            {/* Cards */}
            <div className="plans-grid">

              {/* Avulso */}
              <div className="plan-card-dark">
                <div className="plan-name-dark">Avulso</div>
                <div className="plan-price-dark">{PRECO_AVULSO}</div>
                <div className="plan-desc-dark">Esta análise · pagamento único</div>
                <ul className="plan-features-dark">
                  <li><CheckCircle size={13} strokeWidth={2.5} /> 1 CV reescrito completo</li>
                  <li><CheckCircle size={13} strokeWidth={2.5} /> Download em PDF</li>
                  <li><CheckCircle size={13} strokeWidth={2.5} /> Envio por e-mail e WhatsApp</li>
                </ul>
                <button
                  className="btn btn-dark-outline btn-full"
                  onClick={e => handlePlan(e, 'avulso')}
                  disabled={!!loadingPlan}
                >
                  {loadingPlan === 'avulso' ? (
                    <span className="btn-loader"><span className="btn-spinner" /> Redirecionando...</span>
                  ) : (
                    <><CreditCard size={15} /> Comprar agora</>
                  )}
                </button>
              </div>

              {/* Mensal — destaque */}
              <div className="plan-card-dark featured">
                <div className="plan-badge-dark">Mais popular</div>
                <div className="plan-name-dark" style={{ color: '#a5b4fc' }}>Mensal</div>
                <div className="plan-price-dark">
                  {PRECO_MENSAL}
                  <span className="plan-period-dark"> /mês</span>
                </div>
                <div className="plan-desc-dark">Revisões ilimitadas todo mês</div>
                <ul className="plan-features-dark">
                  <li><CheckCircle size={13} strokeWidth={2.5} /> CVs ilimitados por mês</li>
                  <li><CheckCircle size={13} strokeWidth={2.5} /> Carta de apresentação</li>
                  <li><CheckCircle size={13} strokeWidth={2.5} /> Otimização de LinkedIn</li>
                  <li><CheckCircle size={13} strokeWidth={2.5} /> Suporte prioritário</li>
                </ul>
                <button
                  className="btn btn-cta btn-full"
                  onClick={e => handlePlan(e, 'mensal')}
                  disabled={!!loadingPlan}
                >
                  {loadingPlan === 'mensal' ? (
                    <span className="btn-loader"><span className="btn-spinner" /> Redirecionando...</span>
                  ) : (
                    <><Zap size={15} /> Assinar agora <ChevronRight size={14} /></>
                  )}
                </button>
              </div>

            </div>

            <p style={{ textAlign: 'center', fontSize: '.75rem', color: 'rgba(255,255,255,.25)', marginTop: '1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '.4rem' }}>
              <Lock size={11} /> Pagamento seguro via Stripe · Cartão de crédito
            </p>
          </div>
        </motion.div>

      </div>
    </div>
  )
}
