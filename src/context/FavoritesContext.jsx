import { useCallback, useEffect, useMemo, useState } from 'react'
import { UNCLASSIFIED_SUBGENRE } from '../constants/musicTaxonomy'
import { FavoritesContext } from './favoritesContextDef'

const STORAGE_KEY = 'ink_musik_favorites_v1'

function sanitizeFavoriteTrack(raw) {
  if (!raw || typeof raw !== 'object') return null
  if (!raw.id || typeof raw.title !== 'string' || !raw.title.trim()) {
    return null
  }

  const safeArtwork =
    typeof raw.artwork === 'string' && raw.artwork && !raw.artwork.startsWith('blob:')
      ? raw.artwork
      : null

  return {
    id: String(raw.id),
    title: raw.title.trim(),
    artistName:
      typeof raw.artistName === 'string' && raw.artistName.trim()
        ? raw.artistName.trim()
        : null,
    artwork: safeArtwork,
    artworkMirrors: Array.isArray(raw.artworkMirrors)
      ? raw.artworkMirrors.filter((url) => typeof url === 'string' && !url.startsWith('blob:')).slice(0, 3)
      : [],
    duration:
      typeof raw.duration === 'number' &&
      Number.isFinite(raw.duration) &&
      raw.duration > 0
        ? Math.round(raw.duration)
        : null,
    genre:
      typeof raw.genre === 'string' && raw.genre.trim()
        ? raw.genre.trim()
        : 'Electronic',
    genreGroup:
      typeof raw.genreGroup === 'string' && raw.genreGroup.trim()
        ? raw.genreGroup.trim()
        : 'ELECTRONIC',
    genreGroupLabel:
      typeof raw.genreGroupLabel === 'string' && raw.genreGroupLabel.trim()
        ? raw.genreGroupLabel.trim()
        : 'Electronic',
    subgenre:
      typeof raw.subgenre === 'string' && raw.subgenre.trim()
        ? raw.subgenre.trim()
        : UNCLASSIFIED_SUBGENRE,
    isStreamable: raw.isStreamable !== false,
    source: raw.source === 'local' ? 'local' : 'audius',
  }
}

function readFavoritesFromStorage() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return []
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []

    const seen = new Set()
    const valid = []
    for (const item of parsed) {
      const clean = sanitizeFavoriteTrack(item)
      if (!clean || seen.has(clean.id)) continue
      seen.add(clean.id)
      valid.push(clean)
    }
    return valid
  } catch {
    return []
  }
}

export function FavoritesProvider({ children }) {
  const [favorites, setFavorites] = useState(() => readFavoritesFromStorage())

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites))
    } catch {
      // Ignore storage quota or private-browsing errors without crashing UI
    }
  }, [favorites])

  const favoriteIds = useMemo(
    () => new Set(favorites.map((track) => track.id)),
    [favorites],
  )

  const isFavorite = useCallback(
    (trackId) => (trackId ? favoriteIds.has(String(trackId)) : false),
    [favoriteIds],
  )

  const toggleFavorite = useCallback((track) => {
    const clean = sanitizeFavoriteTrack(track)
    if (!clean) return

    setFavorites((prev) => {
      const exists = prev.some((item) => item.id === clean.id)
      if (exists) {
        return prev.filter((item) => item.id !== clean.id)
      }
      return [clean, ...prev]
    })
  }, [])

  const removeFavoriteById = useCallback((trackId) => {
    if (!trackId) return
    const targetId = String(trackId)
    setFavorites((prev) => prev.filter((item) => item.id !== targetId))
  }, [])

  const value = useMemo(
    () => ({
      favorites,
      favoritesCount: favorites.length,
      isFavorite,
      toggleFavorite,
      removeFavoriteById,
    }),
    [favorites, isFavorite, toggleFavorite, removeFavoriteById],
  )

  return (
    <FavoritesContext.Provider value={value}>
      {children}
    </FavoritesContext.Provider>
  )
}
