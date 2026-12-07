import { useState } from 'react'
import './CoverArtwork.css'

function ArtworkPattern({ variant }) {
  switch (variant) {
    case 'monolith':
      return (
        <svg viewBox="0 0 120 120" className="cover-artwork-svg" aria-hidden="true">
          <rect width="120" height="120" fill="#E5E2E1" />
          <rect x="14" y="14" width="92" height="92" fill="#18181B" />
          <polygon points="44,96 52,32 68,26 76,96" fill="#353435" />
          <polygon points="52,32 68,26 68,96 52,96" fill="#474648" />
          <rect x="56" y="42" width="4" height="54" fill="#141313" />
        </svg>
      )
    case 'corridor':
      return (
        <svg viewBox="0 0 120 120" className="cover-artwork-svg" aria-hidden="true">
          <rect width="120" height="120" fill="#18181B" />
          <rect x="12" y="12" width="96" height="96" fill="none" stroke="#47464B" strokeWidth="1" />
          <rect x="26" y="26" width="68" height="68" fill="none" stroke="#6B6A6F" strokeWidth="1" />
          <rect x="40" y="40" width="40" height="40" fill="none" stroke="#919095" strokeWidth="1" />
          <rect x="52" y="52" width="16" height="16" fill="#E5E2E1" opacity="0.2" />
          <line x1="12" y1="12" x2="52" y2="52" stroke="#47464B" strokeWidth="1" />
          <line x1="108" y1="12" x2="68" y2="52" stroke="#47464B" strokeWidth="1" />
          <line x1="12" y1="108" x2="52" y2="68" stroke="#47464B" strokeWidth="1" />
          <line x1="108" y1="108" x2="68" y2="68" stroke="#47464B" strokeWidth="1" />
        </svg>
      )
    case 'vinyl':
      return (
        <svg viewBox="0 0 120 120" className="cover-artwork-svg" aria-hidden="true">
          <rect width="120" height="120" fill="#201F20" />
          <circle cx="60" cy="60" r="44" fill="none" stroke="#47464B" strokeWidth="1" />
          <circle cx="60" cy="60" r="36" fill="none" stroke="#68676B" strokeWidth="1" />
          <circle cx="60" cy="60" r="28" fill="none" stroke="#919095" strokeWidth="1" />
          <circle cx="60" cy="60" r="20" fill="none" stroke="#68676B" strokeWidth="1" />
          <circle cx="60" cy="60" r="12" fill="none" stroke="#C8C5CA" strokeWidth="1" />
          <circle cx="60" cy="60" r="4" fill="#E5E2E1" />
        </svg>
      )
    case 'mechanical':
      return (
        <svg viewBox="0 0 120 120" className="cover-artwork-svg" aria-hidden="true">
          <rect width="120" height="120" fill="#18181B" />
          <rect x="16" y="20" width="38" height="38" fill="#2B2A2A" />
          <rect x="64" y="20" width="40" height="22" fill="#353435" />
          <rect x="64" y="48" width="40" height="52" fill="#201F20" stroke="#47464B" strokeWidth="1" />
          <rect x="16" y="64" width="42" height="36" fill="#474648" />
          <line x1="16" y1="32" x2="54" y2="32" stroke="#919095" strokeWidth="1" />
          <line x1="72" y1="62" x2="96" y2="62" stroke="#C8C5CA" strokeWidth="1.5" />
          <line x1="72" y1="70" x2="96" y2="70" stroke="#919095" strokeWidth="1" />
        </svg>
      )
    case 'diagonal':
    default:
      return (
        <svg viewBox="0 0 120 120" className="cover-artwork-svg" aria-hidden="true">
          <rect width="120" height="120" fill="#1C1B1C" />
          <polygon points="0,0 120,0 0,120" fill="#2B2A2A" />
          <polygon points="120,0 120,120 0,120" fill="#A8A6AA" />
          <line x1="0" y1="120" x2="120" y2="0" stroke="#47464B" strokeWidth="1.5" />
        </svg>
      )
  }
}

export function CoverArtwork({
  src = null,
  mirrors = [],
  variant = 'vinyl',
  label = 'Portada de pista',
}) {
  const candidates = mirrors.length > 0 ? mirrors : src ? [src] : []
  const cacheKey = candidates.join('|')
  const [attempt, setAttempt] = useState({ key: cacheKey, index: 0, loaded: false })

  const activeIndex = attempt.key === cacheKey ? attempt.index : 0
  const isLoaded = attempt.key === cacheKey ? attempt.loaded : false
  const currentUrl = candidates[activeIndex] || null

  const handleLoad = () => {
    setAttempt({ key: cacheKey, index: activeIndex, loaded: true })
  }

  const handleError = () => {
    setAttempt({ key: cacheKey, index: activeIndex + 1, loaded: false })
  }

  return (
    <div className="cover-artwork" role={!currentUrl ? 'img' : undefined} aria-label={!currentUrl ? label : undefined}>
      <ArtworkPattern variant={variant} />
      {currentUrl && (
        <img
          src={currentUrl}
          alt={label}
          className={`cover-artwork-img ${isLoaded ? 'is-loaded' : ''}`}
          onLoad={handleLoad}
          onError={handleError}
        />
      )}
    </div>
  )
}
