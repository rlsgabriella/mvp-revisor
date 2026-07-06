import { useState, useEffect } from 'react'
import { useAuth } from '@clerk/clerk-react'

export function usePlano() {
  const { isSignedIn, getToken } = useAuth()
  const [plano, setPlano] = useState('free')
  const [assinaturaAtiva, setAssinaturaAtiva] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isSignedIn) {
      setLoading(false)
      return
    }
    getToken()
      .then(token =>
        fetch('/api/plano', {
          headers: { Authorization: `Bearer ${token}` },
        })
      )
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then(d => {
        setPlano(d.plano ?? 'free')
        setAssinaturaAtiva(d.assinaturaAtiva ?? false)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [isSignedIn])

  return { plano, assinaturaAtiva, loading }
}
