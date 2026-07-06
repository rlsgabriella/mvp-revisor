import { useState, useEffect, useRef } from 'react'
import { useSearchParams, useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  CreditCard, Brain, FileText, CheckCircle,
  Download, XCircle, Clock, RefreshCw,
} from 'lucide-react'
import Aurora from '../components/Aurora.jsx'

const POLL_INTERVAL_MS = 3000
const POLL_TIMEOUT_MS  = 5 * 60 * 1000

const STEPS = [
  {
    key:      'pago',
    label:    'Pagamento confirmado',
    Icon:     CreditCard,
    doneOn:   s => ['pago', 'done'].includes(s),
    activeOn: s => ['aguardando', 'preview'].includes(s),
  },
  {
    key:      'ia',
    label:    'Reescrevendo com IA',
    Icon:     Brain,
    doneOn:   s => s === 'done',
    activeOn: s => s === 'pago',
  },
  {
    key:      'pdf',
    label:    'Gerando PDF',
    Icon:     FileText,
    doneOn:   s => s === 'done',
    activeOn: s => false,
  },
]

const PAGE  = { position: 'relative', minHeight: '100vh', overflowX: 'hidden' }
const INNER = { position: 'relative', zIndex: 1 }

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: .4, delay, ease: 'easeOut' },
})

export default function Resultado() {
  const [params]  = useSearchParams()
  const pedidoId  = params.get('pedidoId')
  const navigate  = useNavigate()

  const [status,      setStatus]      = useState('aguardando')
  const [cvOtimizado, setCvOtimizado] = useState(null)
  const [downloadUrl, setDownloadUrl] = useState(null)
  const [timedOut,    setTimedOut]    = useState(false)

  const intervalRef  = useRef(null)
  const startTimeRef = useRef(Date.now())

  useEffect(() => {
    if (!pedidoId) { navigate('/'); return }
    startTimeRef.current = Date.now()
    poll()
    intervalRef.current = setInterval(poll, POLL_INTERVAL_MS)
    return () => clearInterval(intervalRef.current)
  }, [pedidoId])

  async function poll() {
    if (Date.now() - startTimeRef.current > POLL_TIMEOUT_MS) {
      clearInterval(intervalRef.current)
      setTimedOut(true)
      return
    }
    try {
      const res  = await fetch(`/api/result/${pedidoId}`)
      if (!res.ok) return
      const data = await res.json()
      setStatus(data.status)
      if (data.status === 'done') {
        clearInterval(intervalRef.current)
        setDownloadUrl(data.downloadUrl)
        if (data.cvOtimizado) setCvOtimizado(data.cvOtimizado)
      } else if (data.status === 'erro') {
        clearInterval(intervalRef.current)
      }
    } catch { /* rede indisponível temporariamente */ }
  }

  async function tentarNovamente() {
    setTimedOut(false)
    startTimeRef.current = Date.now()
    await poll()
    intervalRef.current = setInterval(poll, POLL_INTERVAL_MS)
  }

  const elapsed = Math.round((Date.now() - startTimeRef.current) / 1000)

  // ── Erro ─────────────────────────────────────────────────────────
  if (status === 'erro') {
    return (
      <div style={PAGE}>
        <Aurora />
        <div className="container page" style={INNER}>
          <motion.div className="glass" style={{ maxWidth: 460, margin: '4rem auto', textAlign: 'center', padding: '3rem 2rem' }}
            {...fadeUp()}>
            <XCircle size={56} strokeWidth={1.4} color="#f87171" style={{ margin: '0 auto 1.25rem', display: 'block' }} />
            <h2 style={{ color: 'var(--text-hi)', fontSize: '1.4rem', fontWeight: 700, marginBottom: '.75rem' }}>
              Ocorreu um problema
            </h2>
            <p style={{ color: 'var(--text-lo)', fontSize: '.92rem', lineHeight: 1.65, marginBottom: '2rem' }}>
              Não foi possível processar seu currículo. Nossa equipe foi notificada e você receberá um e-mail em breve.
            </p>
            <Link to="/" className="btn btn-cta">Tentar com outro arquivo</Link>
          </motion.div>
        </div>
      </div>
    )
  }

  // ── Timeout ───────────────────────────────────────────────────────
  if (timedOut) {
    return (
      <div style={PAGE}>
        <Aurora />
        <div className="container page" style={INNER}>
          <motion.div className="glass" style={{ maxWidth: 460, margin: '4rem auto', textAlign: 'center', padding: '3rem 2rem' }}
            {...fadeUp()}>
            <Clock size={56} strokeWidth={1.4} color="#fbbf24" style={{ margin: '0 auto 1.25rem', display: 'block' }} />
            <h2 style={{ color: 'var(--text-hi)', fontSize: '1.4rem', fontWeight: 700, marginBottom: '.75rem' }}>
              Está demorando mais que o esperado
            </h2>
            <p style={{ color: 'var(--text-lo)', fontSize: '.92rem', lineHeight: 1.65, marginBottom: '2rem' }}>
              O processamento pode ainda estar em andamento. Aguarde alguns minutos e verifique novamente.
            </p>
            <div style={{ display: 'flex', gap: '.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button className="btn btn-cta" onClick={tentarNovamente}>
                <RefreshCw size={15} /> Verificar status
              </button>
              <Link to="/" className="btn btn-dark-outline">Voltar ao início</Link>
            </div>
          </motion.div>
        </div>
      </div>
    )
  }

  // ── Done ──────────────────────────────────────────────────────────
  if (status === 'done' && cvOtimizado) {
    return (
      <div style={PAGE}>
        <Aurora />
        <div className="container page" style={INNER}>

          {/* Card principal */}
          <motion.div className="glass"
            style={{ maxWidth: 540, margin: '0 auto', textAlign: 'center', padding: '2.5rem 2rem' }}
            initial={{ opacity: 0, scale: .95 }} animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: .45, ease: [.34, 1.4, .64, 1] }}
          >
            <motion.div
              initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: .15, duration: .5, ease: [.34, 1.4, .64, 1] }}
              style={{ marginBottom: '1.25rem' }}
            >
              <CheckCircle size={64} strokeWidth={1.4} color="#4ade80" style={{ margin: '0 auto', display: 'block' }} />
            </motion.div>

            <h1 style={{ fontSize: '1.65rem', fontWeight: 700, color: 'var(--text-hi)', marginBottom: '.4rem' }}>
              Seu CV está pronto!
            </h1>

            {cvOtimizado.nome && (
              <p style={{
                fontWeight: 600, fontSize: '1rem', marginBottom: '.25rem',
                background: 'var(--grad)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
              }}>
                {cvOtimizado.nome}
              </p>
            )}
            {cvOtimizado.titulo && (
              <p style={{ color: 'var(--text-lo)', fontSize: '.88rem', marginBottom: '1.75rem' }}>
                {cvOtimizado.titulo}
              </p>
            )}

            <a href={downloadUrl} className="btn btn-cta btn-lg" download>
              <Download size={18} strokeWidth={2} /> Baixar CV em PDF
            </a>

            <p style={{ color: 'var(--text-lo)', fontSize: '.78rem', marginTop: '1rem', opacity: .65 }}>
              Enviamos também para o seu e-mail
            </p>
          </motion.div>

          {/* Prévia resumida (nome + título + resumo) */}
          {cvOtimizado.resumo && (
            <motion.div className="glass"
              style={{ maxWidth: 540, margin: '1.25rem auto 0', padding: '1.5rem 2rem' }}
              {...fadeUp(0.25)}
            >
              <p style={{ fontSize: '.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.06em', color: 'var(--text-lo)', marginBottom: '1rem' }}>
                Prévia do CV reescrito
              </p>
              <div style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-hi)', marginBottom: '.25rem' }}>
                {cvOtimizado.nome}
              </div>
              <div style={{ color: 'var(--indigo)', fontSize: '.88rem', fontWeight: 500, marginBottom: '.75rem' }}>
                {cvOtimizado.titulo}
              </div>
              <p style={{ color: 'var(--text-lo)', fontSize: '.87rem', lineHeight: 1.65 }}>
                {cvOtimizado.resumo}
              </p>
            </motion.div>
          )}

          <motion.div style={{ textAlign: 'center', marginTop: '1.5rem' }} {...fadeUp(0.35)}>
            <a href={downloadUrl} className="btn btn-cta btn-lg" download>
              <Download size={18} /> Baixar CV em PDF
            </a>
            <p style={{ color: 'rgba(255,255,255,.2)', fontSize: '.78rem', marginTop: '.6rem' }}>
              O arquivo ficará disponível nesta página enquanto você precisar.
            </p>
          </motion.div>
        </div>
      </div>
    )
  }

  // ── Processando ───────────────────────────────────────────────────
  return (
    <div style={PAGE}>
      <Aurora />
      <div className="container page" style={INNER}>
        <motion.div className="glass"
          style={{ maxWidth: 440, margin: '3rem auto', padding: '2.5rem 2rem', textAlign: 'center' }}
          {...fadeUp()}
        >
          {/* Spinner indigo */}
          <div style={{
            width: 52, height: 52, borderRadius: '50%',
            border: '3px solid rgba(99,102,241,.15)',
            borderTopColor: 'var(--indigo)',
            animation: 'spin .75s linear infinite',
            margin: '0 auto 1.5rem',
          }} />

          <h2 style={{ color: 'var(--text-hi)', fontSize: '1.2rem', fontWeight: 700, marginBottom: '.4rem' }}>
            Processando seu currículo...
          </h2>
          <p style={{ color: 'var(--text-lo)', fontSize: '.87rem', lineHeight: 1.6, marginBottom: '2rem' }}>
            {status === 'pago'
              ? 'A IA está reescrevendo seu currículo. Isso leva cerca de 30 segundos.'
              : 'Aguardando confirmação do pagamento...'}
          </p>

          {/* Steps */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '.55rem', maxWidth: 300, margin: '0 auto' }}>
            {STEPS.map(({ key, label, Icon, doneOn, activeOn }) => {
              const isDone   = doneOn(status)
              const isActive = !isDone && activeOn(status)
              return (
                <div key={key} style={{
                  display: 'flex', alignItems: 'center', gap: '.7rem',
                  padding: '.55rem .85rem', borderRadius: 10,
                  background: isDone ? 'rgba(74,222,128,.08)' : isActive ? 'rgba(99,102,241,.1)' : 'rgba(255,255,255,.03)',
                  border: `1px solid ${isDone ? 'rgba(74,222,128,.22)' : isActive ? 'rgba(99,102,241,.3)' : 'rgba(255,255,255,.05)'}`,
                  animation: isActive ? 'pulseStep 1.8s ease-in-out infinite' : 'none',
                  transition: 'all .35s',
                }}>
                  <Icon size={15} strokeWidth={2}
                    color={isDone ? '#4ade80' : isActive ? '#818cf8' : '#475569'} />
                  <span style={{
                    fontSize: '.86rem',
                    fontWeight: isActive ? 600 : 400,
                    color: isDone ? '#86efac' : isActive ? '#c7d2fe' : 'var(--text-lo)',
                    flex: 1, textAlign: 'left',
                  }}>
                    {label}
                  </span>
                  {isDone && <CheckCircle size={13} strokeWidth={2.5} color="#4ade80" />}
                </div>
              )
            })}
          </div>

          <p style={{ color: 'rgba(255,255,255,.18)', fontSize: '.72rem', marginTop: '1.5rem' }}>
            status: <code style={{ color: 'rgba(255,255,255,.28)', fontFamily: 'monospace' }}>{status}</code>
            {' · '}{elapsed}s
          </p>
        </motion.div>
      </div>
    </div>
  )
}
