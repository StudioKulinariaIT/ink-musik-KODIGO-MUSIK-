import { CoverArtwork } from '../common/CoverArtwork'
import {
  NextIcon,
  PauseIcon,
  PlayIcon,
  PrevIcon,
  VolumeIcon,
  VolumeMutedIcon,
} from '../common/Icons'
import { usePlayer } from '../../hooks/usePlayer'
import { formatDuration, formatPlaybackTime } from '../../services/audiusService'
import './MusicPlayer.css'

export function MusicPlayer() {
  const {
    currentTrack,
    hasNext,
    hasPrevious,
    playbackStatus,
    isPlaying,
    isLoading,
    currentTime,
    duration,
    volume,
    isMuted,
    errorMessage,
    togglePlayPause,
    playNext,
    playPrevious,
    seekTo,
    setVolume,
    toggleMute,
  } = usePlayer()

  const safeDuration = duration > 0 ? duration : 0
  const safeCurrentTime = safeDuration > 0 ? Math.min(currentTime, safeDuration) : 0
  const progressPercent = safeDuration > 0 ? (safeCurrentTime / safeDuration) * 100 : 0

  let subtitleText = 'Selecciona una pista para reproducir'
  if (playbackStatus === 'error' && errorMessage) {
    subtitleText = errorMessage
  } else if (currentTrack) {
    const artistLabel = currentTrack.artistName || 'Artista no especificado'
    subtitleText = isLoading ? `${artistLabel} · Cargando audio...` : artistLabel
  }

  return (
    <footer className="music-player" aria-label="Reproductor de audio">
      <div className="player-track">
        <div className="player-cover">
          <CoverArtwork
            src={currentTrack?.artwork || null}
            mirrors={currentTrack?.artworkMirrors || []}
            variant="vinyl"
            label={
              currentTrack
                ? `Portada de ${currentTrack.title}`
                : 'Portada neutral del reproductor en espera'
            }
          />
        </div>
        <div className="player-track-meta">
          <span className="player-track-title">
            {currentTrack ? currentTrack.title : 'Sin pista seleccionada'}
          </span>
          <span
            className={`player-track-artist ${playbackStatus === 'error' ? 'is-error' : ''}`}
            role={playbackStatus === 'error' ? 'alert' : undefined}
          >
            {subtitleText}
          </span>
        </div>
      </div>

      <div className="player-controls-area">
        <div className="player-buttons">
          <button
            type="button"
            className="player-icon-btn"
            disabled={!hasPrevious}
            onClick={playPrevious}
            aria-label="Canción anterior"
            title="Canción anterior"
          >
            <PrevIcon size={16} />
          </button>

          <button
            type="button"
            className={`player-play-btn ${isLoading ? 'is-loading' : ''}`}
            disabled={!currentTrack}
            onClick={togglePlayPause}
            aria-label={isPlaying ? 'Pausar reproducción' : 'Reproducir pista actual'}
            title={isPlaying ? 'Pausar' : 'Reproducir'}
          >
            {isPlaying ? <PauseIcon size={14} /> : <PlayIcon size={15} />}
          </button>

          <button
            type="button"
            className="player-icon-btn"
            disabled={!hasNext}
            onClick={playNext}
            aria-label="Siguiente canción"
            title="Siguiente canción"
          >
            <NextIcon size={16} />
          </button>
        </div>

        <div className="player-progress-row">
          <span className="player-time tabular-nums">
            {formatPlaybackTime(safeCurrentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={safeDuration || 100}
            step={0.5}
            value={safeDuration > 0 ? safeCurrentTime : 0}
            disabled={!currentTrack || safeDuration <= 0}
            onChange={(event) => seekTo(Number(event.target.value))}
            aria-label="Progreso de reproducción"
            className="player-range player-progress-range"
            style={{ '--range-progress': `${progressPercent}%` }}
          />
          <span className="player-time player-time-end tabular-nums">
            {safeDuration > 0 ? formatDuration(safeDuration) : '--:--'}
          </span>
        </div>
      </div>

      <div className="player-volume-area">
        <button
          type="button"
          className="player-icon-btn"
          onClick={toggleMute}
          aria-label={isMuted || volume === 0 ? 'Activar sonido' : 'Silenciar'}
          title={isMuted || volume === 0 ? 'Activar sonido' : 'Silenciar'}
        >
          {isMuted || volume === 0 ? <VolumeMutedIcon size={16} /> : <VolumeIcon size={16} />}
        </button>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={isMuted ? 0 : volume}
          onChange={(event) => setVolume(Number(event.target.value))}
          aria-label="Control de volumen"
          className="player-range player-volume-slider"
          style={{ '--range-progress': `${(isMuted ? 0 : volume) * 100}%` }}
        />
      </div>
    </footer>
  )
}
