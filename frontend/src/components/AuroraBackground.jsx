// Aurora background — 4 blobs animados em CSS puro, sem dependência extra.
// Adaptado do padrão reactbits.dev: gradientes radiais com blur e movimento lento.
// position: fixed, z-index: 0 — fica atrás de todo o conteúdo.
export default function AuroraBackground() {
  return (
    <div className="aurora-bg" aria-hidden="true">
      <div className="aurora-blob aurora-blob-1" />
      <div className="aurora-blob aurora-blob-2" />
      <div className="aurora-blob aurora-blob-3" />
      <div className="aurora-blob aurora-blob-4" />
    </div>
  )
}
