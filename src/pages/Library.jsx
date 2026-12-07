import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CoverArtwork } from '../components/common/CoverArtwork'
import {
  ChevronDownIcon,
  CloseIcon,
  HeartIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
} from '../components/common/Icons'
import { StatusState } from '../components/common/StatusState'
import {
  GENRE_GROUPS,
  getSubgenreOptionsForGroup,
} from '../constants/musicTaxonomy'
import { useElectronicLibrary } from '../hooks/useElectronicCatalog'
import { useFavorites } from '../hooks/useFavorites'
import { useLocalTracks } from '../hooks/useLocalTracks'
import { usePlayer } from '../hooks/usePlayer'
import { formatDuration } from '../services/audiusService'
import './Library.css'

const VALID_GROUP_IDS = new Set(GENRE_GROUPS.map((group) => group.id))

function matchesLibraryFilters(track, { mainGenre, subgenre, query }) {
  if (mainGenre !== 'ALL' && track.genreGroup !== mainGenre) {
    return false
  }
  if (subgenre !== 'ALL' && track.subgenre !== subgenre) {
    return false
  }
  const normalizedQuery = query.trim().toLowerCase()
  if (normalizedQuery) {
    const titleMatch = track.title.toLowerCase().includes(normalizedQuery)
    const artistMatch = (track.artistName || '').toLowerCase().includes(normalizedQuery)
    return titleMatch || artistMatch
  }
  return true
}

export function Library() {
  const [searchParams, setSearchParams] = useSearchParams()

  const viewParam = searchParams.get('vista')
  const viewMode = viewParam === 'favoritos' ? 'favorites' : 'catalog'

  const paramGenre = searchParams.get('genero')
  const activeMainGenre =
    paramGenre && VALID_GROUP_IDS.has(paramGenre) ? paramGenre : 'ALL'

  const subgenreOptions = useMemo(
    () => (activeMainGenre === 'ALL' ? [] : getSubgenreOptionsForGroup(activeMainGenre)),
    [activeMainGenre],
  )

  const paramSubgenre = searchParams.get('subgenero')
  const activeSubgenre =
    paramSubgenre && subgenreOptions.includes(paramSubgenre) ? paramSubgenre : 'ALL'

  const [inputQuery, setInputQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [deleteError, setDeleteError] = useState('')

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(inputQuery)
    }, 350)
    return () => window.clearTimeout(timer)
  }, [inputQuery])

  const { tracks: audiusTracks, status, error, reload } = useElectronicLibrary({
    query: debouncedQuery,
    mainGenre: activeMainGenre,
    subgenre: activeSubgenre,
  })
  const {
    localTracks,
    localError,
    removeLocalTrack,
  } = useLocalTracks()
  const { currentTrack, isPlaying, playTrack, stopIfTrackMatches } = usePlayer()
  const {
    favorites,
    favoritesCount,
    isFavorite,
    toggleFavorite,
    removeFavoriteById,
  } = useFavorites()

  const localCoverById = useMemo(() => {
    const map = new Map()
    for (const track of localTracks) {
      if (track.artwork) map.set(track.id, track.artwork)
    }
    return map
  }, [localTracks])

  const filteredLocalTracks = useMemo(
    () =>
      localTracks.filter((track) =>
        matchesLibraryFilters(track, {
          mainGenre: activeMainGenre,
          subgenre: activeSubgenre,
          query: inputQuery,
        }),
      ),
    [localTracks, activeMainGenre, activeSubgenre, inputQuery],
  )

  const filteredFavorites = useMemo(
    () =>
      favorites
        .map((fav) =>
          fav.source === 'local' && !fav.artwork
            ? { ...fav, artwork: localCoverById.get(fav.id) || null }
            : fav,
        )
        .filter((track) =>
          matchesLibraryFilters(track, {
            mainGenre: activeMainGenre,
            subgenre: activeSubgenre,
            query: inputQuery,
          }),
        ),
    [favorites, localCoverById, activeMainGenre, activeSubgenre, inputQuery],
  )

  const combinedCatalogTracks = useMemo(
    () => [...filteredLocalTracks, ...audiusTracks],
    [filteredLocalTracks, audiusTracks],
  )

  const updateParams = (updates) => {
    const nextParams = new URLSearchParams(searchParams)
    Object.entries(updates).forEach(([key, value]) => {
      if (!value || value === 'ALL' || value === 'catalog') {
        nextParams.delete(key)
      } else {
        nextParams.set(key, value)
      }
    })
    setSearchParams(nextParams, { replace: true })
  }

  const handleSelectView = (nextView) => {
    setConfirmDeleteId(null)
    updateParams({ vista: nextView === 'favorites' ? 'favoritos' : null })
  }

  const handleSelectMainGenre = (groupId) => {
    setConfirmDeleteId(null)
    updateParams({
      genero: groupId === 'ALL' ? null : groupId,
      subgenero: null,
    })
  }

  const handleSelectSubgenre = (subgenreLabel) => {
    setConfirmDeleteId(null)
    updateParams({
      subgenero: subgenreLabel === 'ALL' ? null : subgenreLabel,
    })
  }

  const handleSearchSubmit = (event) => {
    event.preventDefault()
    setDebouncedQuery(inputQuery)
  }

  const handleResetFilters = () => {
    setInputQuery('')
    setDebouncedQuery('')
    updateParams({ genero: null, subgenero: null })
  }

  const handleConfirmDelete = async (trackId) => {
    setDeleteError('')
    try {
      stopIfTrackMatches(trackId)
      await removeLocalTrack(trackId)
      removeFavoriteById(trackId)
      setConfirmDeleteId(null)
    } catch (err) {
      setDeleteError(
        err?.message || 'No se pudo eliminar la canción local de IndexedDB.',
      )
    }
  }

  const displayedTracks =
    viewMode === 'favorites' ? filteredFavorites : combinedCatalogTracks

  const showCatalogLoadingOnly =
    viewMode === 'catalog' && status === 'loading' && filteredLocalTracks.length === 0
  const showCatalogEmpty =
    viewMode === 'catalog' &&
    status === 'empty' &&
    filteredLocalTracks.length === 0

  return (
    <div className="library-page">
      {/* Header */}
      <header className="library-header">
        <div>
          <p className="eyebrow">
            {viewMode === 'favorites'
              ? 'COLECCIÓN GUARDADA · PERSISTENCIA LOCAL'
              : 'CATÁLOGO ELECTRÓNICO · AUDIUS Y LOCAL'}
          </p>
          <h1 className="library-title">Mi biblioteca</h1>
        </div>
        <Link to="/agregar" className="btn btn-outline">
          <PlusIcon size={15} />
          <span>Agregar canción</span>
        </Link>
      </header>

      {/* View Switcher & Filters */}
      <section className="library-toolbar" aria-label="Vistas, filtros y búsqueda">
        <div className="library-views" role="tablist" aria-label="Vistas de biblioteca">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'catalog'}
            className={`view-tab ${viewMode === 'catalog' ? 'is-active' : ''}`}
            onClick={() => handleSelectView('catalog')}
          >
            Catálogo electrónico
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'favorites'}
            className={`view-tab ${viewMode === 'favorites' ? 'is-active' : ''}`}
            onClick={() => handleSelectView('favorites')}
          >
            <HeartIcon size={13} filled={viewMode === 'favorites'} />
            <span>Mis favoritos</span>
            <span className="view-tab-count tabular-nums">{favoritesCount}</span>
          </button>
        </div>

        <div className="library-filters-row">
          <div className="filter-chips" role="group" aria-label="Filtrar por género principal">
            <button
              type="button"
              onClick={() => handleSelectMainGenre('ALL')}
              aria-pressed={activeMainGenre === 'ALL'}
              className={`filter-chip ${activeMainGenre === 'ALL' ? 'is-active' : ''}`}
            >
              TODOS
            </button>
            {GENRE_GROUPS.map((group) => (
              <button
                key={group.id}
                type="button"
                onClick={() => handleSelectMainGenre(group.id)}
                aria-pressed={activeMainGenre === group.id}
                className={`filter-chip ${activeMainGenre === group.id ? 'is-active' : ''}`}
              >
                {group.label.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="library-controls-group">
            <div className="subgenre-select-wrap">
              <select
                value={activeSubgenre}
                disabled={activeMainGenre === 'ALL'}
                onChange={(event) => handleSelectSubgenre(event.target.value)}
                aria-label="Filtrar por subgénero"
                className="subgenre-select"
              >
                <option value="ALL">
                  {activeMainGenre === 'ALL'
                    ? 'Subgénero (elige género)'
                    : 'Todos los subgéneros'}
                </option>
                {subgenreOptions.map((subgenre) => (
                  <option key={subgenre} value={subgenre}>
                    {subgenre}
                  </option>
                ))}
              </select>
              <span className="subgenre-select-icon" aria-hidden="true">
                <ChevronDownIcon size={15} />
              </span>
            </div>

            <form className="library-search" onSubmit={handleSearchSubmit} role="search">
              <SearchIcon size={15} />
              <input
                type="search"
                value={inputQuery}
                onChange={(event) => setInputQuery(event.target.value)}
                placeholder="Buscar canción o artista..."
                aria-label="Buscar por nombre de canción o artista"
                className="library-search-input"
              />
              {inputQuery && (
                <button
                  type="button"
                  className="library-search-clear"
                  aria-label="Limpiar búsqueda"
                  onClick={() => {
                    setInputQuery('')
                    setDebouncedQuery('')
                  }}
                >
                  <CloseIcon size={14} />
                </button>
              )}
            </form>
          </div>
        </div>
      </section>

      {(localError || deleteError) && (
        <StatusState
          variant="error"
          title="Error en almacenamiento local"
          message={deleteError || localError}
        />
      )}

      {showCatalogLoadingOnly && (
        <StatusState
          variant="loading"
          title="Consultando catálogo electrónico"
          message="Cargando pistas verificadas desde Audius API v1."
        />
      )}

      {viewMode === 'catalog' && status === 'error' && (
        <StatusState
          variant="error"
          title="Error al consultar Audius"
          message={error}
          actionLabel="Reintentar"
          onAction={reload}
        />
      )}

      {showCatalogEmpty && (
        <StatusState
          variant="empty"
          title="Sin coincidencias electrónicas"
          message="No se encontraron pistas en Audius ni en tu almacenamiento local para los filtros actuales."
          actionLabel="Restablecer filtros"
          onAction={handleResetFilters}
        />
      )}

      {viewMode === 'favorites' && favorites.length === 0 && (
        <StatusState
          variant="empty"
          title="No tienes canciones favoritas guardadas"
          message="Marca pistas con el icono de corazón desde Inicio o Catálogo electrónico para conservarlas aquí."
          actionLabel="Explorar catálogo"
          onAction={() => handleSelectView('catalog')}
        />
      )}

      {viewMode === 'favorites' &&
        favorites.length > 0 &&
        filteredFavorites.length === 0 && (
          <StatusState
            variant="empty"
            title="Sin favoritos que coincidan"
            message="Ninguna pista favorita coincide con los filtros o búsqueda aplicados."
            actionLabel="Restablecer filtros"
            onAction={handleResetFilters}
          />
        )}

      {displayedTracks.length > 0 && (
        <section
          className="library-table-section"
          aria-label={
            viewMode === 'favorites'
              ? 'Lista de canciones favoritas'
              : 'Lista de pistas electrónicas'
          }
        >
          <div className="library-results-bar">
            <span className="section-meta tabular-nums">
              {displayedTracks.length}{' '}
              {displayedTracks.length === 1 ? 'PISTA' : 'PISTAS'} ·{' '}
              {viewMode === 'favorites'
                ? 'FAVORITOS GUARDADOS'
                : `${filteredLocalTracks.length} LOCALES · ${audiusTracks.length} AUDIUS`}
            </span>
            <div className="library-source-legend">
              {filteredLocalTracks.length > 0 && (
                <span className="source-badge-local">LOCAL · INDEXEDDB</span>
              )}
              {viewMode === 'catalog' && status === 'loading' && (
                <span className="preview-tag">AUDIUS · CARGANDO...</span>
              )}
              {audiusTracks.length > 0 && (
                <span className="preview-tag">AUDIUS API</span>
              )}
            </div>
          </div>

          <div className="library-table-head">
            <span>#</span>
            <span>PISTA / ARTISTA</span>
            <span className="col-album">SUBGÉNERO</span>
            <span className="col-genre">GÉNERO / ORIGEN</span>
            <span className="col-duration">DURACIÓN</span>
            <span className="sr-only">Acciones</span>
          </div>

          <div className="library-table-body">
            {displayedTracks.map((track) => {
              const isCurrent = currentTrack?.id === track.id
              const isTrackPlaying = isCurrent && isPlaying
              const trackFav = isFavorite(track.id)
              const isLocal = track.source === 'local'
              const isConfirmingDelete = confirmDeleteId === track.id

              return (
                <div
                  key={track.id}
                  className={`library-row ${isCurrent ? 'is-active-track' : ''}`}
                >
                  <button
                    type="button"
                    className={`circle-play-btn circle-play-btn-sm ${isCurrent ? 'is-current' : ''}`}
                    onClick={() => playTrack(track, displayedTracks)}
                    aria-label={
                      isTrackPlaying ? `Pausar ${track.title}` : `Reproducir ${track.title}`
                    }
                    title={isTrackPlaying ? 'Pausar' : 'Reproducir'}
                  >
                    {isTrackPlaying ? <PauseIcon size={11} /> : <PlayIcon size={11} />}
                  </button>

                  <div className="library-track-cell">
                    <div className="library-track-cover">
                      <CoverArtwork
                        src={track.artwork}
                        mirrors={track.artworkMirrors}
                        variant={isLocal ? 'diagonal' : 'vinyl'}
                        label={`Portada de ${track.title}`}
                      />
                    </div>
                    <div className="library-track-meta">
                      <div className="library-title-line">
                        <span className="library-track-title">{track.title}</span>
                        {isLocal && <span className="source-badge-local">LOCAL</span>}
                      </div>
                      <span className="library-track-artist">
                        {track.artistName || 'Artista no especificado'}
                      </span>
                    </div>
                  </div>

                  <span className="library-album col-album">{track.subgenre}</span>
                  <span className="library-genre col-genre">
                    {track.genre.toUpperCase()} · {isLocal ? 'LOCAL' : 'AUDIUS'}
                  </span>
                  <span className="library-duration col-duration tabular-nums">
                    {formatDuration(track.duration)}
                  </span>

                  <div className="library-row-actions">
                    <button
                      type="button"
                      className={`library-fav-btn ${trackFav ? 'is-favorite' : ''}`}
                      onClick={() => toggleFavorite(track)}
                      aria-pressed={trackFav}
                      aria-label={
                        trackFav
                          ? `Quitar ${track.title} de favoritos`
                          : `Guardar ${track.title} en favoritos`
                      }
                      title={trackFav ? 'Quitar de favoritos' : 'Guardar en favoritos'}
                    >
                      <HeartIcon size={15} filled={trackFav} />
                    </button>

                    {isLocal && !isConfirmingDelete && (
                      <button
                        type="button"
                        className="library-delete-btn"
                        onClick={() => setConfirmDeleteId(track.id)}
                        aria-label={`Eliminar ${track.title} de la biblioteca local`}
                        title="Eliminar canción local"
                      >
                        <TrashIcon size={15} />
                      </button>
                    )}

                    {isLocal && isConfirmingDelete && (
                      <div
                        className="delete-confirm-group"
                        role="group"
                        aria-label={`Confirmar eliminación de ${track.title}`}
                      >
                        <button
                          type="button"
                          className="delete-confirm-btn"
                          onClick={() => handleConfirmDelete(track.id)}
                        >
                          Eliminar
                        </button>
                        <button
                          type="button"
                          className="delete-cancel-btn"
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Cancelar
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* Playlists editorial placeholder */}
      <section className="playlists-section" aria-labelledby="playlists-heading">
        <div className="section-header">
          <div className="section-title-group">
            <h2 id="playlists-heading" className="section-heading">
              Mis playlists
            </h2>
            <span className="preview-tag">ETAPA POSTERIOR</span>
          </div>
          <span className="section-meta">COLECCIONES PERSONALES</span>
        </div>

        <div className="playlists-empty-box">
          <p className="playlist-description">
            La creación y persistencia de listas personales se habilitarán en una etapa
            posterior, sin utilizar colecciones simuladas.
          </p>
        </div>
      </section>
    </div>
  )
}
