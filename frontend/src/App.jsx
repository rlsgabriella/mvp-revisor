import { Routes, Route } from 'react-router-dom'
import { useUser } from '@clerk/clerk-react'
import Navbar from './components/Navbar.jsx'
import Home from './pages/Home.jsx'
import Preview from './pages/Preview.jsx'
import Resultado from './pages/Resultado.jsx'
import Cancelado from './pages/Cancelado.jsx'

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/"          element={<Home />} />
        <Route path="/preview"   element={<Preview />} />
        <Route path="/resultado" element={<Resultado />} />
        <Route path="/cancelado" element={<Cancelado />} />
      </Routes>
    </>
  )
}
