import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { fetchWithRetry } from '../utils/fetchWithRetry.js'
import { motion } from 'framer-motion'
import {
  FileSearch, Target, Zap, TrendingUp, Award, Briefcase,
  Code, Database, Cloud, Cpu, Globe, GitBranch, Terminal, Layers,
  Upload, CheckCircle, AlertTriangle, FileCheck, Sparkles,
  ArrowDown, ChevronRight, Star,
} from 'lucide-react'
import Aurora     from '../components/Aurora.jsx'
import PixelTrail from '../components/PixelTrail.jsx'
import './Home.css'

// ── Dados ─────────────────────────────────────────────────────────────
const SLIDES = [
  { Icon: FileSearch, title: 'Análise de CV com IA',     desc: 'Score objetivo + pontos cegos que bloqueiam entrevistas' },
  { Icon: Briefcase,  title: 'Perfil LinkedIn auditado', desc: 'Headline, about e palavras-chave otimizados para recrutadores' },
  { Icon: Target,     title: 'Score ATS',                desc: 'Saiba se seu CV passa pelos filtros automáticos das empresas' },
  { Icon: Zap,        title: 'Reescrita profissional',   desc: 'CV reescrito com verbos de ação e resultados quantificados' },
  { Icon: TrendingUp, title: 'Plano de carreira',        desc: 'Dicas acionáveis para o próximo nível da sua trajetória' },
  { Icon: Award,      title: 'Benchmarking de mercado',  desc: 'Compare seu perfil com profissionais da sua área' },
]

const FEATURE_CARDS = [
  { Icon: Target,        title: 'Score ATS',       desc: 'Saiba se seu CV passa pelos filtros automáticos antes de chegar ao recrutador' },
  { Icon: AlertTriangle, title: 'Pontos críticos', desc: 'Identificamos exatamente o que está te custando entrevistas e como corrigir' },
  { Icon: FileCheck,     title: 'CV reescrito',    desc: 'Currículo completo reescrito com verbos de ação e resultados que impressionam' },
]

const TECH_LOGOS = [
  { name: 'React',      color: '#61DAFB', bg: 'rgba(97,218,251,.1)'  },
  { name: 'Node.js',    color: '#78BE20', bg: 'rgba(120,190,32,.1)'  },
  { name: 'Python',     color: '#3776AB', bg: 'rgba(55,118,171,.15)' },
  { name: 'TypeScript', color: '#3178C6', bg: 'rgba(49,120,198,.15)' },
  { name: 'Docker',     color: '#2496ED', bg: 'rgba(36,150,237,.1)'  },
]

const TESTIMONIALS = [
  {
    initial: 'C',
    quote:   '78 → 94 pontos em uma análise. Nunca pensei que meu CV estivesse tão longe do ideal.',
    role:    'Dev Frontend · SP',
  },
  {
    initial: 'M',
    quote:   'Fui chamado para 3 entrevistas na semana seguinte ao enviar o CV reescrito.',
    role:    'Engenheiro de Dados · RJ',
  },
  {
    initial: 'T',
    quote:   'Meu CV passava em 0 de 10 vagas no ATS. Agora passa em 8. Resultado imediato.',
    role:    'DevOps · RS',
  },
]

const HERO_FLOATS = [
  { Icon: Code,      style: { top: '12%', left: '3%'  }, dur: '9s',   delay: '0s'   },
  { Icon: Database,  style: { top: '18%', right: '4%' }, dur: '11s',  delay: '1.8s' },
  { Icon: Cloud,     style: { top: '42%', left: '2%'  }, dur: '8s',   delay: '3.2s' },
  { Icon: Cpu,       style: { top: '60%', right: '3%' }, dur: '12s',  delay: '.6s'  },
  { Icon: Globe,     style: { top: '76%', left: '5%'  }, dur: '7s',   delay: '2.4s' },
  { Icon: GitBranch, style: { top: '82%', right: '6%' }, dur: '10s',  delay: '4.1s' },
  { Icon: Terminal,  style: { top: '26%', left: '9%'  }, dur: '9.5s', delay: '1s'   },
  { Icon: Layers,    style: { top: '66%', right: '8%' }, dur: '8.5s', delay: '5s'   },
]

const wiv = (delay = 0) => ({
  initial:    { opacity: 0, y: 22 },
  whileInView: { opacity: 1, y: 0 },
  viewport:   { once: true },
  transition: { duration: .42, delay, ease: 'easeOut' },
})

// ── CV Mockup (héroe direito) ──────────────────────────────────────────
function CvMockup() {
  return (
    <div className="cv-mockup-wrap">
      <div className="cv-mockup-glow" />

      <motion.div
        className="cv-mockup-card glass"
        initial={{ opacity: 0, y: 28, rotate: -2 }}
        animate={{ opacity: 1, y: 0,  rotate: 0  }}
        transition={{ duration: .7, ease: [.34, 1.2, .64, 1], delay: .35 }}
        style={{ padding: '1.6rem' }}
      >
        {/* Header simulado */}
        <div style={{ height: 16, background: 'rgba(255,255,255,.22)', borderRadius: 4, width: '60%', marginBottom: '.4rem' }} />
        <div style={{ height: 11, background: 'rgba(99,102,241,.45)',  borderRadius: 4, width: '40%', marginBottom: '1.25rem' }} />
        <div style={{ height: 1,  background: 'rgba(255,255,255,.06)', marginBottom: '1.1rem' }} />

        {/* Linhas de experiência */}
        <div style={{ height: 9, background: 'rgba(255,255,255,.14)', borderRadius: 3, width: '38%', marginBottom: '.65rem' }} />
        {[88, 72, 82, 58].map((w, i) => (
          <div key={i} style={{
            height: 8, borderRadius: 3, marginBottom: '.35rem',
            background: i % 2 === 0 ? 'rgba(99,102,241,.22)' : 'rgba(168,85,247,.18)',
            width: `${w}%`,
          }} />
        ))}

        {/* Habilidades */}
        <div style={{ height: 9, background: 'rgba(255,255,255,.14)', borderRadius: 3, width: '32%', marginBottom: '.55rem', marginTop: '.9rem' }} />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.3rem' }}>
          {[52, 44, 58, 36, 50].map((w, i) => (
            <div key={i} style={{ height: 20, background: 'rgba(99,102,241,.28)', borderRadius: 20, width: w }} />
          ))}
        </div>

        {/* Badge score */}
        <motion.div
          className="cv-score-badge"
          initial={{ opacity: 0, scale: .65, x: 12 }}
          animate={{ opacity: 1, scale: 1,   x: 0  }}
          transition={{ delay: .9, duration: .45, ease: [.34, 1.4, .64, 1] }}
        >
          Score: 94/100
        </motion.div>

        {/* Badge ATS */}
        <motion.div
          className="cv-ats-badge"
          initial={{ opacity: 0, scale: .65, x: -12 }}
          animate={{ opacity: 1, scale: 1,   x: 0   }}
          transition={{ delay: 1.2, duration: .45, ease: [.34, 1.4, .64, 1] }}
        >
          ATS Aprovado
        </motion.div>
      </motion.div>
    </div>
  )
}

// ── Componente principal ───────────────────────────────────────────────
export default function Home() {
  const [file, setFile]       = useState(null)
  const [dragging, setDrag]   = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')
  const [slide, setSlide]     = useState(0)

  const inputRef    = useRef()
  const uploadRef   = useRef()
  const featuresRef = useRef()
  const navigate    = useNavigate()

  useEffect(() => {
    const id = setInterval(() => setSlide(s => (s + 1) % SLIDES.length), 3200)
    return () => clearInterval(id)
  }, [])

  function scrollToUpload()   { uploadRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }
  function scrollToFeatures() { featuresRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }

  function handleFile(f) {
    if (!f) return
    if (f.type !== 'application/pdf') { setError('Envie apenas arquivos PDF.'); return }
    if (f.size > 10 * 1024 * 1024)   { setError('Arquivo deve ter menos de 10 MB.'); return }
    setError(''); setFile(f)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!file) { setError('Selecione um arquivo PDF.'); return }
    setLoading(true); setError('')
    try {
      const form = new FormData()
      form.append('cv', file)
      const res  = await fetchWithRetry('/api/analyze', { method: 'POST', body: form })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Erro desconhecido')
      sessionStorage.setItem(`preview-${data.pedidoId}`, JSON.stringify(data.preview))
      navigate(`/preview?pedidoId=${data.pedidoId}`)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const zoneClass = ['upload-zone', dragging ? 'drag-over' : '', file ? 'has-file' : ''].filter(Boolean).join(' ')

  return (
    <div className="home-root">
      {/* Aurora — fundo fixo, atrás de tudo */}
      <Aurora />

      {/* Rastro de pixels no mouse */}
      <PixelTrail pixelSize={6} fadeDuration={600} />

      {/* ══════════════════════════════════════════════════════════
          SEÇÃO 1 — HERO (100vh)
      ══════════════════════════════════════════════════════════ */}
      <section className="hero-section">

        {/* Ícones tech flutuantes */}
        {HERO_FLOATS.map(({ Icon, style, dur, delay }, i) => (
          <div key={i} className="hero-float-icon" style={{ ...style, '--dur': dur, '--delay': delay }}>
            <Icon size={38} />
          </div>
        ))}

        <div className="container" style={{ position: 'relative', zIndex: 4 }}>
          <div className="hero-grid">

            {/* Texto esquerdo */}
            <motion.div
              className="hero-left"
              initial={{ opacity: 0, x: -28 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: .65, ease: 'easeOut' }}
            >
              <div className="hero-badge">
                <Sparkles size={12} />
                Análise profissional de currículo com IA
              </div>

              <h1 className="hero-h1">
                Seu próximo emprego começa com um{' '}
                <span style={{
                  background: 'linear-gradient(90deg, #818cf8 20%, #c084fc 80%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                }}>
                  currículo melhor
                </span>
              </h1>

              <p className="hero-sub">
                Análise ATS, reescrita profissional e diagnóstico completo. Em segundos.
              </p>

              <div className="hero-ctas">
                <motion.button
                  className="btn btn-cta btn-lg"
                  onClick={scrollToUpload}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: .97 }}
                  transition={{ duration: .12 }}
                >
                  Analisar meu CV grátis
                </motion.button>

                <button className="btn-hero-ghost" onClick={scrollToFeatures}>
                  Ver como funciona <ChevronRight size={14} />
                </button>
              </div>

              {/* Tech logos */}
              <div className="tech-logos-row">
                <span className="tech-label">Especializado em</span>
                {TECH_LOGOS.map(({ name, color, bg }) => (
                  <span key={name} className="tech-chip"
                    style={{ color, background: bg, border: `1px solid ${color}30` }}>
                    {name}
                  </span>
                ))}
              </div>
            </motion.div>

            {/* Mockup direito */}
            <div className="hero-right">
              <CvMockup />
            </div>

          </div>
        </div>

        {/* Indicador de scroll */}
        <div className="scroll-indicator" onClick={scrollToUpload} role="button" aria-label="Ir para o formulário">
          <ArrowDown size={20} />
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════
          SEÇÃO 2 — UPLOAD
      ══════════════════════════════════════════════════════════ */}
      <section className="upload-section" ref={uploadRef}>
        <div className="container">

          <motion.div style={{ textAlign: 'center', marginBottom: '2.25rem' }} {...wiv()}>
            <h2 className="dark-title" style={{ fontSize: 'clamp(1.45rem, 3vw, 2.1rem)' }}>
              Envie seu PDF e receba análise em segundos
            </h2>
            <p style={{ color: 'var(--text-lo)', marginTop: '.5rem', fontSize: '.95rem' }}>
              Grátis · Sem cadastro · Resultado imediato
            </p>
          </motion.div>

          {/* Carrossel */}
          <motion.div className="glass" style={{ marginBottom: '1.5rem' }} {...wiv(.08)}>
            <div style={{ fontSize: '.72rem', fontWeight: 600, color: 'var(--text-lo)', textTransform: 'uppercase', letterSpacing: '.06em', marginBottom: '.85rem' }}>
              O que você recebe
            </div>
            <div className="carousel-track">
              {SLIDES.map(({ Icon, title, desc }, i) => (
                <div key={i} className={`carousel-slide${i === slide ? ' active' : ''}`}>
                  <div className="carousel-icon"><Icon size={22} strokeWidth={1.8} /></div>
                  <div>
                    <div style={{ fontWeight: 600, color: 'var(--text-hi)', fontSize: '.97rem', marginBottom: '.25rem' }}>{title}</div>
                    <div style={{ color: 'var(--text-lo)', fontSize: '.85rem', lineHeight: 1.45 }}>{desc}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="carousel-dots">
              {SLIDES.map((_, i) => (
                <button key={i} className={`carousel-dot${i === slide ? ' active' : ''}`}
                  onClick={() => setSlide(i)} aria-label={`Slide ${i + 1}`} />
              ))}
            </div>
          </motion.div>

          {/* Upload card */}
          <motion.div className="glass" style={{ maxWidth: 620, margin: '0 auto' }} {...wiv(.16)}>
            <form onSubmit={handleSubmit}>
              <div
                className={zoneClass}
                onClick={() => inputRef.current.click()}
                onDragOver={e => { e.preventDefault(); setDrag(true) }}
                onDragLeave={() => setDrag(false)}
                onDrop={e => { e.preventDefault(); setDrag(false); handleFile(e.dataTransfer.files[0]) }}
              >
                <motion.div className="upload-icon"
                  key={file ? 'ok' : 'empty'}
                  initial={{ scale: .8, opacity: 0 }}
                  animate={{ scale: 1,  opacity: 1 }}
                  transition={{ duration: .3 }}
                >
                  {file
                    ? <CheckCircle size={38} color="#4ade80" strokeWidth={1.8} />
                    : <Upload size={38} strokeWidth={1.5} />
                  }
                </motion.div>

                {file ? (
                  <p style={{ color: '#4ade80', fontWeight: 600, marginTop: '.5rem', fontSize: '.9rem' }}>
                    {file.name}
                  </p>
                ) : (
                  <>
                    <p style={{ color: 'var(--text-lo)', fontSize: '.95rem', marginTop: '.35rem' }}>
                      Arraste seu PDF ou clique para selecionar
                    </p>
                    <p style={{ color: 'rgba(255,255,255,.25)', fontSize: '.8rem', marginTop: '.3rem' }}>
                      PDF · máx. 10 MB
                    </p>
                  </>
                )}

                <input ref={inputRef} type="file" accept="application/pdf" style={{ display: 'none' }}
                  onChange={e => handleFile(e.target.files[0])} />
              </div>

              {error && (
                <motion.div className="alert-dark" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}>
                  {error}
                </motion.div>
              )}

              <motion.button
                type="submit"
                className="btn btn-cta btn-full btn-lg"
                style={{ marginTop: '1.25rem' }}
                disabled={loading || !file}
                whileHover={!loading && file ? { scale: 1.015 } : {}}
                whileTap={!loading && file  ? { scale: .975  } : {}}
                transition={{ duration: .12 }}
              >
                {loading ? (
                  <span className="btn-loader"><span className="btn-spinner" /> Analisando seu currículo...</span>
                ) : (
                  <><FileSearch size={18} strokeWidth={2} /> Analisar meu CV gratuitamente</>
                )}
              </motion.button>
            </form>
          </motion.div>

        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════
          SEÇÃO 3 — FEATURES + PROVA SOCIAL
      ══════════════════════════════════════════════════════════ */}
      <section className="features-section" ref={featuresRef}>
        <div className="container">

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
            {FEATURE_CARDS.map(({ Icon, title, desc }, i) => (
              <motion.div key={title} className="glass glass-sm" style={{ textAlign: 'center' }}
                {...wiv(i * .1)}
                whileHover={{ y: -5, transition: { duration: .18 } }}
              >
                <div style={{ marginBottom: '.6rem', color: 'var(--indigo)' }}>
                  <Icon size={27} strokeWidth={1.7} />
                </div>
                <div style={{ fontWeight: 600, fontSize: '.88rem', color: 'var(--text-hi)', marginBottom: '.25rem' }}>{title}</div>
                <div style={{ fontSize: '.77rem', color: 'var(--text-lo)', lineHeight: 1.5 }}>{desc}</div>
              </motion.div>
            ))}
          </div>

          {/* Prova social */}
          <div className="social-header">
            <p className="social-eyebrow">Resultados reais</p>
            <h2 className="social-title">O que dizem nossos usuários</h2>
          </div>

          <div className="testimonials-grid">
            {TESTIMONIALS.map(({ initial, quote, role }, i) => (
              <motion.div key={i} className="glass testimonial-card"
                {...wiv(i * .1)}
                whileHover={{ y: -4, transition: { duration: .18 } }}
              >
                <div className="testimonial-stars">
                  {Array.from({ length: 5 }).map((_, si) => (
                    <Star key={si} size={14} strokeWidth={0} fill="#fbbf24" />
                  ))}
                </div>

                <p className="testimonial-quote">"{quote}"</p>

                <div className="testimonial-author">
                  <div className="testimonial-avatar">{initial}</div>
                  <span className="testimonial-role">{role}</span>
                </div>
              </motion.div>
            ))}
          </div>

        </div>
      </section>

    </div>
  )
}
