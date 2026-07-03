import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import AuroraBackground from '../components/AuroraBackground.jsx'

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.42, delay, ease: 'easeOut' },
})

const FEATURE_CARDS = [
  { icon: '🎯', title: 'Score 0–100',     desc: 'Pontuação objetiva baseada em clareza, impacto e formatação' },
  { icon: '⚠️', title: '3 pontos fracos', desc: 'Os erros mais críticos que prejudicam suas chances' },
  { icon: '✨', title: 'CV reescrito',    desc: 'Currículo profissional completo em PDF após pagamento único' },
]

export default function Home() {
  const [file, setFile]         = useState(null)
  const [dragging, setDragging] = useState(false)
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState('')
  const inputRef                = useRef()
  const navigate                = useNavigate()

  function handleFile(f) {
    if (!f) return
    if (f.type !== 'application/pdf') { setError('Por favor, envie apenas arquivos PDF.'); return }
    if (f.size > 10 * 1024 * 1024)   { setError('O arquivo deve ter menos de 10 MB.'); return }
    setError('')
    setFile(f)
  }

  function onDrop(e) {
    e.preventDefault()
    setDragging(false)
    handleFile(e.dataTransfer.files[0])
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!file) { setError('Selecione um arquivo PDF.'); return }
    setLoading(true)
    setError('')
    try {
      const form = new FormData()
      form.append('cv', file)
      const res  = await fetch('/api/analyze', { method: 'POST', body: form })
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

  const dropClass = ['dark-upload-area', dragging ? 'drag-over' : '', file ? 'has-file' : ''].join(' ').trim()

  return (
    <>
      <AuroraBackground />

      <main className="container page" style={{ position: 'relative', zIndex: 1 }}>

        {/* 1. Título — fade + slide up, "IA" com gradiente e glow */}
        <motion.div style={{ textAlign: 'center', marginBottom: '2.5rem' }} {...fadeUp(0)}>
          <h1 className="page-title" style={{ color: 'rgba(255,255,255,.95)', fontSize: '2.1rem' }}>
            Analise seu currículo com{' '}
            <span className="title-ia">IA</span>
          </h1>
          <p style={{ color: 'rgba(255,255,255,.6)', fontSize: '.97rem', maxWidth: 480, margin: '0 auto' }}>
            Envie seu PDF e receba uma análise gratuita em segundos.{' '}
            Desbloqueie o CV reescrito com apenas um pagamento.
          </p>
        </motion.div>

        {/* 2. Card de upload — glassmorphism */}
        <motion.div className="glass-card" {...fadeUp(0.1)}>
          <form onSubmit={handleSubmit}>
            <div
              className={dropClass}
              onClick={() => inputRef.current.click()}
              onDragOver={e => { e.preventDefault(); setDragging(true) }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
            >
              <motion.div
                className="upload-icon"
                key={file ? 'file' : 'empty'}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
              >
                {file ? '✅' : '📄'}
              </motion.div>

              {file ? (
                <p style={{ color: '#4ade80', fontWeight: 600, marginTop: '.5rem', fontSize: '.9rem' }}>
                  Arquivo selecionado: {file.name}
                </p>
              ) : (
                <>
                  <p style={{ color: 'rgba(255,255,255,.75)', fontSize: '.95rem' }}>
                    Clique para selecionar ou arraste seu PDF aqui
                  </p>
                  <p style={{ color: 'rgba(255,255,255,.35)', fontSize: '.82rem', marginTop: '.35rem' }}>
                    PDF • máx. 10 MB
                  </p>
                </>
              )}

              <input
                ref={inputRef}
                type="file"
                accept="application/pdf"
                onChange={e => handleFile(e.target.files[0])}
                style={{ display: 'none' }}
              />
            </div>

            {error && (
              <motion.div
                className="dark-alert-error"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22 }}
              >
                {error}
              </motion.div>
            )}

            {/* 4. Botão com gradiente, glow e micro-interação */}
            <motion.button
              type="submit"
              className="btn btn-hero btn-full btn-lg"
              style={{ marginTop: '1.25rem' }}
              disabled={loading || !file}
              whileHover={!loading && file ? { scale: 1.018 } : {}}
              whileTap={!loading && file  ? { scale: 0.975 } : {}}
              transition={{ duration: 0.14 }}
            >
              {loading ? (
                <span className="btn-loader">
                  <span className="btn-spinner" />
                  Analisando seu currículo...
                </span>
              ) : (
                '🔍 Analisar meu CV'
              )}
            </motion.button>
          </form>
        </motion.div>

        {/* 3. Feature cards — glassmorphism + stagger + hover */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginTop: '1.5rem' }}>
          {FEATURE_CARDS.map(({ icon, title, desc }, i) => (
            <motion.div
              key={title}
              className="glass-card glass-card-sm"
              style={{ textAlign: 'center' }}
              {...fadeUp(0.22 + i * 0.1)}
              whileHover={{ y: -4, transition: { duration: 0.18 } }}
            >
              <div style={{ fontSize: '1.5rem', marginBottom: '.4rem' }}>{icon}</div>
              <div style={{ fontWeight: 600, fontSize: '.88rem', marginBottom: '.3rem', color: 'rgba(255,255,255,.9)' }}>
                {title}
              </div>
              <div style={{ fontSize: '.78rem', color: 'rgba(255,255,255,.5)', lineHeight: 1.4 }}>
                {desc}
              </div>
            </motion.div>
          ))}
        </div>

      </main>
    </>
  )
}
