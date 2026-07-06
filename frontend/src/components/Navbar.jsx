import { SignInButton, SignedIn, SignedOut, UserButton } from '@clerk/clerk-react'
import { Link } from 'react-router-dom'
import { usePlano } from '../hooks/usePlano.js'

export default function Navbar() {
  const { assinaturaAtiva } = usePlano()

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="logo" style={{ textDecoration: 'none' }}>
          Revisor<span>IA</span>
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: '.75rem' }}>
          <SignedOut>
            <SignInButton mode="modal">
              <button className="btn" style={{
                padding: '.4rem 1rem',
                fontSize: '.88rem',
                background: 'rgba(255,255,255,.08)',
                color: 'rgba(255,255,255,.88)',
                border: '1px solid rgba(255,255,255,.18)',
                borderRadius: '8px',
                fontFamily: 'inherit',
              }}>
                Entrar
              </button>
            </SignInButton>
          </SignedOut>

          <SignedIn>
            <div style={{ display: 'flex', alignItems: 'center', gap: '.55rem' }}>
              {assinaturaAtiva && (
                <span style={{
                  fontSize: '.7rem', fontWeight: 700, letterSpacing: '.05em',
                  padding: '.18rem .6rem', borderRadius: '999px',
                  background: 'linear-gradient(135deg,#6366f1,#a855f7)',
                  color: '#fff',
                }}>
                  PRO
                </span>
              )}
              <UserButton afterSignOutUrl="/" />
            </div>
          </SignedIn>
        </div>
      </div>
    </nav>
  )
}
