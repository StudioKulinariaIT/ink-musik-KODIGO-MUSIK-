import { useCallback, useEffect, useState } from 'react'
import {
  getAudiusGenresForGroup,
  getGenreGroupById,
} from '../constants/musicTaxonomy'
import {
  getTrendingElectronicTracks,
  searchElectronicTracks,
} from '../services/audiusService'

function matchesQueryTokens(track, query) {
  const tokens = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
  if (tokens.length === 0) return true
  const haystack = `${track.title} ${track.artistName || ''}`.toLowerCase()
  return tokens.every((token) => haystack.includes(token))
}

function deduplicateTracks(tracks) {
  const seen = new Set()
  return tracks.filter((track) => {
    if (!track?.id || seen.has(track.id)) return false
    seen.add(track.id)
    return true
  })
}

function resolveStatus({ isLoading, error, tracks }) {
  if (isLoading) return 'loading'
  if (error) return 'error'
  if (tracks.length === 0) return 'empty'
  return 'success'
}

/**
 * Loads trending electronic tracks across recognized Audius genres.
 * @param {{ limitPerGenre?: number, time?: 'week' | 'month' | 'allTime' }} [options]
 */
export function useTrendingElectronic({ limitPerGenre = 4, time = 'week' } = {}) {
  const [reloadCount, setReloadCount] = useState(0)
  const activeKey = `trending-electronic:${limitPerGenre}:${time}:${reloadCount}`

  const [state, setState] = useState({
    key: null,
    tracks: [],
    error: null,
  })

  useEffect(() => {
    const controller = new AbortController()

    getTrendingElectronicTracks({ limitPerGenre, time, signal: controller.signal })
      .then((tracks) => {
        if (!controller.signal.aborted) {
          setState({ key: activeKey, tracks, error: null })
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted && err?.name !== 'AbortError') {
          setState({
            key: activeKey,
            tracks: [],
            error: err?.message || 'Error al consultar tendencias electrónicas en Audius.',
          })
        }
      })

    return () => controller.abort()
  }, [activeKey, limitPerGenre, time])

  const reload = useCallback(() => {
    setReloadCount((count) => count + 1)
  }, [])

  const isLoading = state.key !== activeKey
  const tracks = isLoading ? [] : state.tracks
  const error = isLoading ? null : state.error

  return {
    tracks,
    error,
    status: resolveStatus({ isLoading, error, tracks }),
    reload,
  }
}

/**
 * Loads and filters the electronic catalog in Mi biblioteca via Audius API.
 * Supports combined search query, main genre group, and dependent subgenre.
 * @param {{ query: string, mainGenre: string, subgenre: string }} params
 */
export function useElectronicLibrary({ query, mainGenre, subgenre }) {
  const [reloadCount, setReloadCount] = useState(0)
  const trimmedQuery = query.trim()
  const activeKey = `library:${trimmedQuery}:${mainGenre}:${subgenre}:${reloadCount}`

  const [state, setState] = useState({
    key: null,
    tracks: [],
    error: null,
  })

  useEffect(() => {
    const controller = new AbortController()

    const fetchCatalog = async () => {
      if (trimmedQuery) {
        const directResults = await searchElectronicTracks({
          query: trimmedQuery,
          limit: 40,
          signal: controller.signal,
        })

        const filterTrack = (track) => {
          if (mainGenre !== 'ALL' && track.genreGroup !== mainGenre) return false
          if (subgenre !== 'ALL' && track.subgenre !== subgenre) return false
          return true
        }

        const directFiltered = directResults.filter(filterTrack)
        if (mainGenre === 'ALL' || directFiltered.length >= 5) {
          return directFiltered
        }

        const group = getGenreGroupById(mainGenre)
        const contextTerm = subgenre !== 'ALL' ? subgenre : group?.label || ''
        if (!contextTerm) return directFiltered

        const contextualResults = await searchElectronicTracks({
          query: `${trimmedQuery} ${contextTerm}`,
          limit: 40,
          signal: controller.signal,
        })

        const contextualFiltered = contextualResults.filter(
          (track) => filterTrack(track) && matchesQueryTokens(track, trimmedQuery),
        )

        return deduplicateTracks([...directFiltered, ...contextualFiltered])
      }

      if (mainGenre !== 'ALL' && subgenre !== 'ALL') {
        const group = getGenreGroupById(mainGenre)
        const subMeta = group?.subgenres.find((item) => item.label === subgenre)

        if (subMeta && subMeta.audiusGenres.length > 0) {
          const results = await getTrendingElectronicTracks({
            genres: subMeta.audiusGenres,
            limitPerGenre: 20,
            time: 'month',
            signal: controller.signal,
          })
          return results.filter(
            (track) => track.genreGroup === mainGenre && track.subgenre === subgenre,
          )
        }

        const results = await searchElectronicTracks({
          query: subgenre,
          limit: 40,
          signal: controller.signal,
        })
        return results.filter(
          (track) => track.genreGroup === mainGenre && track.subgenre === subgenre,
        )
      }

      if (mainGenre !== 'ALL') {
        const groupGenres = getAudiusGenresForGroup(mainGenre)
        const results = await getTrendingElectronicTracks({
          genres: groupGenres,
          limitPerGenre: groupGenres.length <= 2 ? 20 : 6,
          time: 'month',
          signal: controller.signal,
        })
        return results.filter((track) => track.genreGroup === mainGenre)
      }

      return getTrendingElectronicTracks({
        limitPerGenre: 4,
        time: 'month',
        signal: controller.signal,
      })
    }

    fetchCatalog()
      .then((tracks) => {
        if (!controller.signal.aborted) {
          setState({ key: activeKey, tracks, error: null })
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted && err?.name !== 'AbortError') {
          setState({
            key: activeKey,
            tracks: [],
            error: err?.message || 'Error al consultar el catálogo electrónico en Audius.',
          })
        }
      })

    return () => controller.abort()
  }, [activeKey, mainGenre, subgenre, trimmedQuery])

  const reload = useCallback(() => {
    setReloadCount((count) => count + 1)
  }, [])

  const isLoading = state.key !== activeKey
  const tracks = isLoading ? [] : state.tracks
  const error = isLoading ? null : state.error

  return {
    tracks,
    error,
    status: resolveStatus({ isLoading, error, tracks }),
    reload,
  }
}
