import { Link, useSearchParams } from 'react-router-dom'

export default function Cancelado() {
  const [params] = useSearchParams()
  const pedidoId = params.get('pedidoId')

  return (
    <main className="container page">
      <div className="processing-center">
        <div style={{ fontSize: '3rem', marginBottom: '.75rem' }}>😕</div>
        <h2 style={{ marginBottom: '.5rem' }}>Pagamento cancelado</h2>
        <p style={{ color: 'var(--gray-500)', marginBottom: '2rem', maxWidth: 360, margin: '0 auto 1.5rem' }}>
          Seu pagamento foi cancelado. Sua análise gratuita ainda está disponível — você pode tentar novamente quando quiser.
        </p>
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          {pedidoId && (
            <Link to={`/preview?pedidoId=${pedidoId}`} className="btn btn-primary">
              Tentar novamente
            </Link>
          )}
          <Link to="/" className="btn btn-outline">
            Analisar outro CV
          </Link>
        </div>
      </div>
    </main>
  )
}
