import { useState, useEffect, useRef } from 'react'
import { useSearchParams, useNavigate, Link } from 'react-router-dom'

const POLL_INTERVAL_MS = 3000

export default function Resultado() {
  const [params] = useSearchParams()
  const pedidoId = params.get('pedidoId')
  const navigate = useNavigate()

  const [status, setStatus] = useState('aguardando') // aguardando | pago | done | erro
  const [cvOtimizado, setCvOtimizado] = useState(null)
  const [downloadUrl, setDownloadUrl] = useState(null)
  const intervalRef = useRef(null)

  useEffect(() => {
    if (!pedidoId) { navigate('/'); return }
    poll()
    intervalRef.current = setInterval(poll, POLL_INTERVAL_MS)
    return () => clearInterval(intervalRef.current)
  }, [pedidoId])

  async function poll() {
    try {
      const res = await fetch(`/api/result/${pedidoId}`)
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
    } catch {
      // rede momentaneamente indisponível — continua polling
    }
  }

  if (status === 'erro') {
    return (
      <main className="container page">
        <div className="processing-center">
          <div style={{ fontSize: '3rem', marginBottom: '.75rem' }}>❌</div>
          <h2 style={{ marginBottom: '.5rem' }}>Ocorreu um problema</h2>
          <p style={{ color: 'var(--gray-500)', marginBottom: '1.5rem' }}>
            Não foi possível processar seu currículo. Nossa equipe foi notificada e você receberá um e-mail em breve.
          </p>
          <Link to="/" className="btn btn-outline">Tentar novamente</Link>
        </div>
      </main>
    )
  }

  if (status === 'done' && cvOtimizado) {
    return (
      <main className="container page">
        <div className="result-hero">
          <div className="check">🎉</div>
          <h1 className="page-title">Seu CV otimizado está pronto!</h1>
          <p style={{ color: 'var(--gray-500)', marginBottom: '1.5rem' }}>
            Seu currículo foi completamente reescrito pela IA. Baixe o PDF abaixo.
          </p>
          <a
            href={downloadUrl}
            className="btn btn-success btn-lg"
            download
          >
            ⬇️ Baixar CV em PDF
          </a>
        </div>

        {/* Preview do CV otimizado */}
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <h2 className="section-title">Prévia do CV reescrito</h2>
          <div className="cv-preview">
            <div style={{ marginBottom: '1rem' }}>
              <div style={{ fontSize: '1.2rem', fontWeight: 700 }}>{cvOtimizado.nome}</div>
              <div style={{ color: 'var(--blue)', fontWeight: 500 }}>{cvOtimizado.titulo}</div>
              <p style={{ marginTop: '.5rem', fontSize: '.9rem', color: 'var(--gray-700)' }}>{cvOtimizado.resumo}</p>
            </div>

            {cvOtimizado.experiencias?.length > 0 && (
              <div className="cv-section">
                <h4>Experiência</h4>
                {cvOtimizado.experiencias.slice(0, 2).map((exp, i) => (
                  <div key={i} style={{ marginBottom: '.75rem' }}>
                    <strong>{exp.cargo}</strong> — {exp.empresa}
                    <span style={{ color: 'var(--gray-400)', fontSize: '.82rem', marginLeft: '.5rem' }}>{exp.periodo}</span>
                    <ul style={{ paddingLeft: '1.2rem', marginTop: '.25rem' }}>
                      {exp.descricao?.slice(0, 2).map((d, j) => (
                        <li key={j} style={{ fontSize: '.88rem', color: 'var(--gray-700)' }}>{d}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            {cvOtimizado.habilidades?.length > 0 && (
              <div className="cv-section">
                <h4>Habilidades</h4>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.4rem' }}>
                  {cvOtimizado.habilidades.map((h, i) => (
                    <span key={i} style={{
                      background: 'var(--blue-light)',
                      color: 'var(--blue-dark)',
                      borderRadius: '4px',
                      padding: '2px 8px',
                      fontSize: '.82rem',
                    }}>{h}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
          <a href={downloadUrl} className="btn btn-success btn-lg" download>
            ⬇️ Baixar CV em PDF
          </a>
          <p style={{ color: 'var(--gray-400)', fontSize: '.8rem', marginTop: '.6rem' }}>
            O arquivo ficará disponível nesta página.
          </p>
        </div>
      </main>
    )
  }

  // Status: aguardando, preview ou pago — exibe tela de processamento
  const steps = [
    { key: 'preview', label: 'Pagamento recebido', done: ['pago', 'done'].includes(status) },
    { key: 'pago',    label: 'Reescrevendo CV com IA', done: status === 'done' },
    { key: 'done',    label: 'Gerando PDF', done: status === 'done' },
  ]

  return (
    <main className="container page">
      <div className="processing-center">
        <div className="spinner" />
        <h2 style={{ marginBottom: '.5rem' }}>Processando seu currículo...</h2>
        <p style={{ color: 'var(--gray-500)', fontSize: '.9rem', marginBottom: '.5rem' }}>
          {status === 'pago'
            ? 'A IA está reescrevendo seu currículo. Isso leva cerca de 30 segundos.'
            : 'Aguardando confirmação do pagamento...'}
        </p>
        <p style={{ color: 'var(--gray-400)', fontSize: '.8rem' }}>
          Se pagou via Pix, aguarde alguns instantes para a confirmação bancária.
        </p>

        <div className="status-steps">
          {steps.map(step => (
            <div
              key={step.key}
              className={`step${step.done ? ' done' : (status === step.key ? ' active' : '')}`}
            >
              <span>{step.done ? '✅' : (status === step.key ? '⏳' : '○')}</span>
              <span>{step.label}</span>
            </div>
          ))}
        </div>
      </div>
    </main>
  )
}
