import './StatusState.css'

export function StatusState({
  variant = 'empty',
  title,
  message,
  actionLabel,
  onAction,
}) {
  return (
    <div
      className={`status-state status-state-${variant}`}
      role={variant === 'error' ? 'alert' : 'status'}
      aria-live="polite"
    >
      <div className="status-state-header">
        <span className="status-state-code">
          {variant === 'loading'
            ? 'AUDIUS · CARGANDO'
            : variant === 'error'
              ? 'AUDIUS · ERROR'
              : 'AUDIUS · SIN RESULTADOS'}
        </span>
      </div>
      {title && <h3 className="status-state-title">{title}</h3>}
      {message && <p className="status-state-message">{message}</p>}
      {actionLabel && onAction && (
        <button type="button" className="btn btn-secondary status-state-btn" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  )
}
