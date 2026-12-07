import { Link } from 'react-router-dom'
import { CoverArtwork } from '../components/common/CoverArtwork'
import {
  ArrowUpRightIcon,
  HeartIcon,
  PauseIcon,
  PlayIcon,
} from '../components/common/Icons'
import { StatusState } from '../components/common/StatusState'
import {
  GENRE_GROUPS,
  UNCLASSIFIED_SUBGENRE,
} from '../constants/musicTaxonomy'
import { useFavorites } from '../hooks/useFavorites'
import { usePlayer } from '../hooks/usePlayer'
import { useTrendingElectronic } from '../hooks/useElectronicCatalog'
import { formatDuration } from '../services/audiusService'
import './Home.css'

function extractUniqueArtists(tracks, max = 3) {
  const seen = new Set()
  const artists = []

  for (const track of tracks) {
    if (!track.artistName) continue
    const key = track.artistId || track.artistName.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)

    artists.push({
      id: key,
      name: track.artistName,
      artwork: track.artistArtwork || track.artwork,
      meta: track.artistLocation
        ? `${track.artistLocation.toUpperCase()} · ${track.genre.toUpperCase()}`
        : `${track.genre.toUpperCase()} · AUDIUS`,
      track,
    })

    if (artists.length >= max) break
  }

  return artists
}

function getRecentReleases(tracks, trendingIds, max = 5) {
  const remaining = tracks.filter((track) => !trendingIds.has(track.id))
  const pool = remaining.length > 0 ? remaining : tracks

  return [...pool]
    .sort((a, b) => {
      const timeA = a.releaseDate ? Date.parse(a.releaseDate) : 0
      const timeB = b.releaseDate ? Date.parse(b.releaseDate) : 0
      return (Number.isFinite(timeB) ? timeB : 0) - (Number.isFinite(timeA) ? timeA : 0)
    })
    .slice(0, max)
}

export function Home() {
  const { tracks, status, error, reload } = useTrendingElectronic({
    limitPerGenre: 4,
    time: 'week',
  })
  const { currentTrack, isPlaying, playTrack } = usePlayer()
  const { isFavorite, toggleFavorite } = useFavorites()

  const trendingCards = tracks.slice(0, 4)
  const trendingIds = new Set(trendingCards.map((track) => track.id))
  const releaseRows = getRecentReleases(tracks, trendingIds, 5)
  const featuredArtists = extractUniqueArtists(tracks, 3)

  const leadTrack = tracks[0] || null
  const isLeadPlaying = Boolean(leadTrack && currentTrack?.id === leadTrack.id && isPlaying)

  return (
    <div className="home-page">
      {/* Hero Banner */}
      <section className="hero-banner" aria-labelledby="hero-title">
        <div className="hero-architecture" aria-hidden="true">
          <svg viewBox="0 0 420 280" preserveAspectRatio="xMidYMid slice">
            <rect x="40" y="0" width="64" height="280" fill="#1C1B1C" />
            <rect x="130" y="0" width="44" height="280" fill="#141313" />
            <polygon points="210,0 285,0 245,280 175,280" fill="#201F20" opacity="0.7" />
            <rect x="295" y="0" width="38" height="280" fill="#1C1B1C" />
            <line x1="0" y1="72" x2="420" y2="72" stroke="#2B2A2A" strokeWidth="1" />
            <line x1="0" y1="208" x2="420" y2="208" stroke="#2B2A2A" strokeWidth="1" />
          </svg>
        </div>

        <div className="hero-content">
          <p className="eyebrow">INK MUSIK · ARCHIVO ELECTRÓNICO</p>
          <h1 id="hero-title" className="hero-title">
            ENTER THE
            <br />
            UNDERGROUND
          </h1>
          <p className="hero-description">
            Música electrónica underground sin concesiones. Explora House, Techno, Trance,
            Breaks &amp; Bass y sonidos experimentales directamente desde Audius.
          </p>
          <div className="hero-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={status !== 'success' || !leadTrack}
              onClick={() => leadTrack && playTrack(leadTrack, tracks)}
            >
              {isLeadPlaying ? <PauseIcon size={12} /> : <PlayIcon size={12} />}
              <span>{isLeadPlaying ? 'Pausar selección' : 'Reproducir selección'}</span>
            </button>
            <a href="#explorar-generos" className="btn btn-secondary">
              Explorar géneros
            </a>
          </div>
        </div>
      </section>

      {/* Explorar por género */}
      <section id="explorar-generos" className="home-section" aria-labelledby="categories-heading">
        <div className="section-header">
          <h2 id="categories-heading" className="section-heading">
            Explorar por género
          </h2>
          <span className="section-meta">{GENRE_GROUPS.length} AGRUPACIONES</span>
        </div>

        <div className="categories-grid">
          {GENRE_GROUPS.map((group) => (
            <Link
              key={group.id}
              to={`/biblioteca?genero=${encodeURIComponent(group.id)}`}
              className="category-card"
            >
              <div className="category-card-top">
                <span className="category-bpm tabular-nums">
                  {group.subgenres.length} SUBGÉNEROS
                </span>
                <ArrowUpRightIcon size={14} />
              </div>
              <div className="category-card-bottom">
                <h3 className="category-name">{group.label}</h3>
                <span className="category-note">{group.description}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Dynamic Audius Sections */}
      {status === 'loading' && (
        <section className="home-section" aria-label="Cargando tendencias">
          <StatusState
            variant="loading"
            title="Consultando tendencias electrónicas"
            message="Obteniendo pistas reales de múltiples géneros electrónicos desde Audius API v1."
          />
        </section>
      )}

      {status === 'error' && (
        <section className="home-section" aria-label="Error de conexión">
          <StatusState
            variant="error"
            title="No se pudo cargar el catálogo desde Audius"
            message={error}
            actionLabel="Reintentar"
            onAction={reload}
          />
        </section>
      )}

      {status === 'empty' && (
        <section className="home-section" aria-label="Sin resultados">
          <StatusState
            variant="empty"
            title="Sin pistas electrónicas disponibles"
            message="Audius no devolvió pistas electrónicas verificadas en este momento."
            actionLabel="Actualizar"
            onAction={reload}
          />
        </section>
      )}

      {status === 'success' && (
        <>
          {/* Tendencias electrónicas */}
          <section className="home-section" aria-labelledby="trending-heading">
            <div className="section-header">
              <div className="section-title-group">
                <h2 id="trending-heading" className="section-heading">
                  Tendencias electrónicas
                </h2>
                <span className="preview-tag">AUDIUS API</span>
              </div>
              <Link to="/biblioteca" className="section-meta section-meta-link">
                VER CATÁLOGO
              </Link>
            </div>

            <div className="albums-grid">
              {trendingCards.map((track) => {
                const isCurrent = currentTrack?.id === track.id
                const isTrackPlaying = isCurrent && isPlaying
                const trackFav = isFavorite(track.id)
                const badgeLabel =
                  track.subgenre !== UNCLASSIFIED_SUBGENRE
                    ? `${track.genre} · ${track.subgenre}`
                    : track.genre

                return (
                  <article
                    key={track.id}
                    className={`album-card ${isCurrent ? 'is-active-track' : ''}`}
                  >
                    <div className="album-cover-wrap">
                      <CoverArtwork
                        src={track.artwork}
                        mirrors={track.artworkMirrors}
                        variant="vinyl"
                        label={`Portada de ${track.title}`}
                      />
                      <button
                        type="button"
                        className={`album-fav-btn ${trackFav ? 'is-favorite' : ''}`}
                        onClick={() => toggleFavorite(track)}
                        aria-pressed={trackFav}
                        aria-label={
                          trackFav
                            ? `Quitar ${track.title} de favoritos`
                            : `Guardar ${track.title} en favoritos`
                        }
                        title={trackFav ? 'Quitar de favoritos' : 'Guardar en favoritos'}
                      >
                        <HeartIcon size={14} filled={trackFav} />
                      </button>
                      <button
                        type="button"
                        className={`album-play-btn ${isCurrent ? 'is-current' : ''}`}
                        onClick={() => playTrack(track, tracks)}
                        aria-label={
                          isTrackPlaying
                            ? `Pausar ${track.title}`
                            : `Reproducir ${track.title}`
                        }
                        title={isTrackPlaying ? 'Pausar' : 'Reproducir'}
                      >
                        {isTrackPlaying ? <PauseIcon size={13} /> : <PlayIcon size={13} />}
                      </button>
                    </div>
                    <div className="album-body">
                      <h3 className="album-title">{track.title}</h3>
                      <p className="album-artist">
                        {track.artistName || 'Artista no especificado'}
                      </p>
                    </div>
                    <div className="album-footer">
                      <span className="album-genre-text">{badgeLabel.toUpperCase()}</span>
                      <span className="tabular-nums">
                        {track.releaseYear || formatDuration(track.duration)}
                      </span>
                    </div>
                  </article>
                )
              })}
            </div>
          </section>

          {/* Artistas destacados & Lanzamientos recientes */}
          <section className="home-split-section" aria-label="Artistas y lanzamientos">
            <div className="home-split-col">
              <div className="section-header">
                <div className="section-title-group">
                  <h2 className="section-heading">Artistas destacados</h2>
                  <span className="preview-tag">AUDIUS API</span>
                </div>
                <span className="section-meta">EN TENDENCIA</span>
              </div>

              {featuredArtists.length === 0 ? (
                <StatusState
                  variant="empty"
                  title="Sin artistas disponibles"
                  message="Los registros devueltos no contienen metadatos de artista."
                />
              ) : (
                <div className="artists-list">
                  {featuredArtists.map((artist) => {
                    const isCurrent = currentTrack?.id === artist.track.id
                    const isArtistPlaying = isCurrent && isPlaying

                    return (
                      <div
                        key={artist.id}
                        className={`artist-row ${isCurrent ? 'is-active-track' : ''}`}
                      >
                        <div className="artist-avatar">
                          <CoverArtwork
                            src={artist.artwork}
                            variant="monolith"
                            label={`Imagen de ${artist.name}`}
                          />
                        </div>
                        <div className="artist-info">
                          <span className="artist-name">{artist.name}</span>
                          <span className="artist-meta">{artist.meta}</span>
                        </div>
                        <button
                          type="button"
                          className={`circle-play-btn ${isCurrent ? 'is-current' : ''}`}
                          onClick={() => playTrack(artist.track, tracks)}
                          aria-label={
                            isArtistPlaying
                              ? `Pausar pista de ${artist.name}`
                              : `Reproducir pista de ${artist.name}`
                          }
                          title={isArtistPlaying ? 'Pausar' : 'Reproducir'}
                        >
                          {isArtistPlaying ? <PauseIcon size={12} /> : <PlayIcon size={12} />}
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="home-split-col">
              <div className="section-header">
                <div className="section-title-group">
                  <h2 className="section-heading">Lanzamientos recientes</h2>
                  <span className="preview-tag">AUDIUS API</span>
                </div>
                <span className="section-meta">{releaseRows.length} PISTAS</span>
              </div>

              <div className="releases-list">
                {releaseRows.map((track) => {
                  const isCurrent = currentTrack?.id === track.id
                  const isTrackPlaying = isCurrent && isPlaying
                  const trackFav = isFavorite(track.id)

                  return (
                    <div
                      key={track.id}
                      className={`release-row ${isCurrent ? 'is-active-track' : ''}`}
                    >
                      <button
                        type="button"
                        className={`circle-play-btn circle-play-btn-sm ${isCurrent ? 'is-current' : ''}`}
                        onClick={() => playTrack(track, tracks)}
                        aria-label={
                          isTrackPlaying
                            ? `Pausar ${track.title}`
                            : `Reproducir ${track.title}`
                        }
                        title={isTrackPlaying ? 'Pausar' : 'Reproducir'}
                      >
                        {isTrackPlaying ? <PauseIcon size={11} /> : <PlayIcon size={11} />}
                      </button>
                      <div className="release-cover">
                        <CoverArtwork
                          src={track.artwork}
                          mirrors={track.artworkMirrors}
                          variant="corridor"
                          label={`Portada de ${track.title}`}
                        />
                      </div>
                      <div className="release-info">
                        <span className="release-title">{track.title}</span>
                        <span className="release-artist">
                          {track.artistName || 'Artista no especificado'}
                        </span>
                      </div>
                      <span className="release-subgenre">
                        {track.genre.toUpperCase()}
                      </span>
                      <span className="release-duration tabular-nums">
                        {formatDuration(track.duration)}
                      </span>
                      <button
                        type="button"
                        className={`row-fav-btn ${trackFav ? 'is-favorite' : ''}`}
                        onClick={() => toggleFavorite(track)}
                        aria-pressed={trackFav}
                        aria-label={
                          trackFav
                            ? `Quitar ${track.title} de favoritos`
                            : `Guardar ${track.title} en favoritos`
                        }
                        title={trackFav ? 'Quitar de favoritos' : 'Guardar en favoritos'}
                      >
                        <HeartIcon size={14} filled={trackFav} />
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
