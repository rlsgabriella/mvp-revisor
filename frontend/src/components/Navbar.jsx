import { SignInButton, SignedIn, SignedOut, UserButton } from '@clerk/clerk-react'
import { Link, useLocation } from 'react-router-dom'

export default function Navbar() {
  const { pathname } = useLocation()
  const isDark = pathname === '/'

  return (
    <nav className={`navbar ${isDark ? 'navbar-dark' : ''}`}>
      <div className="navbar-inner">
        <Link to="/" className={`logo ${isDark ? 'logo-dark' : ''}`} style={{ textDecoration: 'none' }}>
          📄 Revisor<span>IA</span>
        </Link>
        <div>
          <SignedOut>
            <SignInButton mode="modal">
              <button
                className="btn"
                style={isDark ? {
                  padding: '.45rem 1rem',
                  fontSize: '.88rem',
                  background: 'rgba(255,255,255,.1)',
                  color: 'rgba(255,255,255,.9)',
                  border: '1px solid rgba(255,255,255,.2)',
                  borderRadius: '8px',
                } : {
                  padding: '.45rem 1rem',
                  fontSize: '.88rem',
                  background: 'white',
                  color: 'var(--blue)',
                  border: '2px solid var(--blue)',
                  borderRadius: '8px',
                }}
              >
                Entrar
              </button>
            </SignInButton>
          </SignedOut>
          <SignedIn>
            <UserButton afterSignOutUrl="/" />
          </SignedIn>
        </div>
      </div>
    </nav>
  )
}
