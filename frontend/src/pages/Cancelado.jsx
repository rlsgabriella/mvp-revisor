import { Link, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { XCircle, RotateCcw, Upload } from 'lucide-react'
import Aurora from '../components/Aurora.jsx'

export default function Cancelado() {
  const [params]  = useSearchParams()
  const pedidoId  = params.get('pedidoId')

  return (
    <div style={{ position: 'relative', minHeight: '100vh', overflowX: 'hidden' }}>
      <Aurora />
      <div className="container page" style={{ position: 'relative', zIndex: 1 }}>
        <motion.div
          className="glass"
          style={{ maxWidth: 440, margin: '4rem auto', textAlign: 'center', padding: '3rem 2rem' }}
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: .4, ease: 'easeOut' }}
        >
          <XCircle size={56} strokeWidth={1.4} color="#f87171" style={{ margin: '0 auto 1.25rem', display: 'block' }} />

          <h2 style={{ color: 'var(--text-hi)', fontSize: '1.4rem', fontWeight: 700, marginBottom: '.6rem' }}>
            Pagamento cancelado
          </h2>
          <p style={{ color: 'var(--text-lo)', fontSize: '.92rem', lineHeight: 1.65, marginBottom: '2rem' }}>
            Seu pagamento foi cancelado. Sua análise gratuita ainda está disponível — você pode tentar novamente quando quiser.
          </p>

          <div style={{ display: 'flex', gap: '.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            {pedidoId && (
              <Link to={`/preview?pedidoId=${pedidoId}`} className="btn btn-cta">
                <RotateCcw size={15} /> Tentar novamente
              </Link>
            )}
            <Link to="/" className="btn btn-dark-outline">
              <Upload size={15} /> Analisar outro CV
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
