import { useCallback, useEffect, useRef, useState } from 'react'
import { UNCLASSIFIED_SUBGENRE } from '../constants/musicTaxonomy'
import {
  deleteLocalTrack,
  getAllLocalTracks,
} from '../services/localMusicService'

function normalizeLocalRecord(record, coverUrl) {
  return {
    id: String(record.id),
    title: record.title || 'Sin título',
    artistName: record.artistName || null,
    artwork: coverUrl,
    artworkMirrors: [],
    duration:
      typeof record.duration === 'number' &&
      Number.isFinite(record.duration) &&
      record.duration > 0
        ? record.duration
        : null,
    genre: record.genre || record.genreGroupLabel || 'Electronic',
    genreGroup: record.genreGroup || 'ELECTRONIC',
    genreGroupLabel: record.genreGroupLabel || 'Electronic',
    subgenre: record.subgenre || UNCLASSIFIED_SUBGENRE,
    createdAt: record.createdAt || null,
    isStreamable: true,
    source: 'local',
  }
}

export function useLocalTracks() {
  const [reloadCount, setReloadCount] = useState(0)
  const [state, setState] = useState({
    loadedKey: -1,
    tracks: [],
    error: null,
  })
  const coverUrlsRef = useRef([])

  const revokeAllCoverUrls = useCallback(() => {
    for (const url of coverUrlsRef.current) {
      URL.revokeObjectURL(url)
    }
    coverUrlsRef.current = []
  }, [])

  useEffect(() => {
    let cancelled = false

    getAllLocalTracks()
      .then((records) => {
        if (cancelled) return

        const createdUrls = []
        const normalized = records.map((record) => {
          let coverUrl = null
          if (record.coverBlob instanceof Blob) {
            coverUrl = URL.createObjectURL(record.coverBlob)
            createdUrls.push(coverUrl)
          }
          return normalizeLocalRecord(record, coverUrl)
        })

        revokeAllCoverUrls()
        coverUrlsRef.current = createdUrls

        setState({
          loadedKey: reloadCount,
          tracks: normalized,
          error: null,
        })
      })
      .catch((error) => {
        if (cancelled) return
        setState({
          loadedKey: reloadCount,
          tracks: [],
          error: error?.message || 'No se pudieron leer las canciones locales desde IndexedDB.',
        })
      })

    return () => {
      cancelled = true
    }
  }, [reloadCount, revokeAllCoverUrls])

  useEffect(() => {
    return () => {
      revokeAllCoverUrls()
    }
  }, [revokeAllCoverUrls])

  const reloadLocalTracks = useCallback(() => {
    setReloadCount((count) => count + 1)
  }, [])

  const removeLocalTrack = useCallback(async (trackId) => {
    await deleteLocalTrack(trackId)
    setState((prev) => ({
      ...prev,
      tracks: prev.tracks.filter((track) => track.id !== String(trackId)),
    }))
  }, [])

  const localLoading = state.loadedKey !== reloadCount

  return {
    localTracks: state.tracks,
    localLoading,
    localError: state.error,
    reloadLocalTracks,
    removeLocalTrack,
  }
}
