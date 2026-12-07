import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getTrackStreamUrl } from '../services/audiusService'
import { getLocalTrackById } from '../services/localMusicService'
import { PlayerContext } from './playerContextDef'

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

export function PlayerProvider({ children }) {
  const audioRef = useRef(null)
  const attemptIdRef = useRef(0)
  const currentTrackRef = useRef(null)
  const activeAudioObjectUrlRef = useRef(null)
  const activeCoverObjectUrlRef = useRef(null)

  const [currentTrack, setCurrentTrack] = useState(null)
  const [queue, setQueue] = useState([])
  const [playbackStatus, setPlaybackStatus] = useState('idle')
  const [currentTime, setCurrentTime] = useState(0)
  const [audioDuration, setAudioDuration] = useState(0)
  const [volume, setVolumeState] = useState(0.75)
  const [isMuted, setIsMuted] = useState(false)
  const [errorMessage, setErrorMessage] = useState(null)

  const revokeActiveUrls = useCallback(() => {
    if (activeAudioObjectUrlRef.current) {
      URL.revokeObjectURL(activeAudioObjectUrlRef.current)
      activeAudioObjectUrlRef.current = null
    }
    if (activeCoverObjectUrlRef.current) {
      URL.revokeObjectURL(activeCoverObjectUrlRef.current)
      activeCoverObjectUrlRef.current = null
    }
  }, [])

  useEffect(() => {
    currentTrackRef.current = currentTrack
  }, [currentTrack])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.volume = volume
    audio.muted = isMuted
  }, [volume, isMuted])

  useEffect(() => {
    return () => {
      revokeActiveUrls()
    }
  }, [revokeActiveUrls])

  const duration =
    audioDuration > 0
      ? audioDuration
      : typeof currentTrack?.duration === 'number' && currentTrack.duration > 0
        ? currentTrack.duration
        : 0

  const currentIndex = useMemo(() => {
    if (!currentTrack || queue.length === 0) return -1
    return queue.findIndex((item) => item.id === currentTrack.id)
  }, [currentTrack, queue])

  const startPlaybackForTrack = useCallback(
    async (track) => {
      const audio = audioRef.current
      if (!audio || !track) return

      const thisAttempt = ++attemptIdRef.current

      if (track.isStreamable === false) {
        audio.pause()
        audio.removeAttribute('src')
        audio.load()
        revokeActiveUrls()
        setPlaybackStatus('error')
        setErrorMessage('Esta pista no está disponible para streaming en Audius.')
        return
      }

      setPlaybackStatus('loading')
      setErrorMessage(null)
      setCurrentTime(0)
      setAudioDuration(
        typeof track.duration === 'number' && track.duration > 0 ? track.duration : 0,
      )

      let nextSrc
      let nextAudioObjectUrl = null
      let nextCoverObjectUrl = null

      if (track.source === 'local') {
        try {
          const localRecord = await getLocalTrackById(track.id)
          if (attemptIdRef.current !== thisAttempt) return

          if (!localRecord || !(localRecord.audioBlob instanceof Blob)) {
            audio.pause()
            audio.removeAttribute('src')
            audio.load()
            revokeActiveUrls()
            setPlaybackStatus('error')
            setErrorMessage('No se encontró el archivo de audio local en IndexedDB.')
            return
          }

          nextAudioObjectUrl = URL.createObjectURL(localRecord.audioBlob)
          nextSrc = nextAudioObjectUrl

          if (localRecord.coverBlob instanceof Blob) {
            nextCoverObjectUrl = URL.createObjectURL(localRecord.coverBlob)
            const enrichedTrack = { ...track, artwork: nextCoverObjectUrl }
            currentTrackRef.current = enrichedTrack
            setCurrentTrack(enrichedTrack)
          }
        } catch (error) {
          if (attemptIdRef.current !== thisAttempt) return
          setPlaybackStatus('error')
          setErrorMessage(
            error?.message || 'Error al recuperar la pista local desde IndexedDB.',
          )
          return
        }
      } else {
        try {
          nextSrc = getTrackStreamUrl(track.id)
        } catch (error) {
          setPlaybackStatus('error')
          setErrorMessage(
            error?.message || 'No se pudo obtener la URL de audio desde Audius.',
          )
          return
        }
      }

      // Assign new source before revoking previous object URLs so audio never reads a revoked URL
      const prevAudioUrl = activeAudioObjectUrlRef.current
      const prevCoverUrl = activeCoverObjectUrlRef.current

      audio.src = nextSrc
      audio.load()

      activeAudioObjectUrlRef.current = nextAudioObjectUrl
      activeCoverObjectUrlRef.current = nextCoverObjectUrl

      if (prevAudioUrl) URL.revokeObjectURL(prevAudioUrl)
      if (prevCoverUrl) URL.revokeObjectURL(prevCoverUrl)

      try {
        await audio.play()
        if (attemptIdRef.current === thisAttempt) {
          setPlaybackStatus('playing')
        }
      } catch (error) {
        if (attemptIdRef.current !== thisAttempt || error?.name === 'AbortError') {
          return
        }
        setPlaybackStatus('error')
        setErrorMessage(
          error?.name === 'NotAllowedError'
            ? 'El navegador bloqueó la reproducción. Pulsa reproducir nuevamente.'
            : track.source === 'local'
              ? 'No se pudo reproducir el archivo de audio local en este navegador.'
              : 'No se pudo reproducir el flujo de audio desde Audius.',
        )
      }
    },
    [revokeActiveUrls],
  )

  const togglePlayPause = useCallback(async () => {
    const audio = audioRef.current
    const track = currentTrackRef.current
    if (!audio || !track) return

    if (playbackStatus === 'playing') {
      audio.pause()
      setPlaybackStatus('paused')
      return
    }

    if (playbackStatus === 'error' || !audio.getAttribute('src')) {
      await startPlaybackForTrack(track)
      return
    }

    const thisAttempt = ++attemptIdRef.current
    setPlaybackStatus('loading')
    setErrorMessage(null)

    try {
      await audio.play()
      if (attemptIdRef.current === thisAttempt) {
        setPlaybackStatus('playing')
      }
    } catch (error) {
      if (attemptIdRef.current !== thisAttempt || error?.name === 'AbortError') {
        return
      }
      setPlaybackStatus('error')
      setErrorMessage('No se pudo reanudar la reproducción de audio.')
    }
  }, [playbackStatus, startPlaybackForTrack])

  const playTrack = useCallback(
    async (track, trackList = null) => {
      if (!track || !track.id) return

      if (Array.isArray(trackList) && trackList.length > 0) {
        setQueue(trackList)
      }

      if (currentTrackRef.current?.id === track.id && playbackStatus !== 'error') {
        await togglePlayPause()
        return
      }

      currentTrackRef.current = track
      setCurrentTrack(track)
      await startPlaybackForTrack(track)
    },
    [playbackStatus, startPlaybackForTrack, togglePlayPause],
  )

  const playNext = useCallback(async () => {
    if (currentIndex < 0 || currentIndex >= queue.length - 1) return
    const nextTrack = queue[currentIndex + 1]
    if (!nextTrack) return
    currentTrackRef.current = nextTrack
    setCurrentTrack(nextTrack)
    await startPlaybackForTrack(nextTrack)
  }, [currentIndex, queue, startPlaybackForTrack])

  const playPrevious = useCallback(async () => {
    if (!currentTrack) return
    if (currentIndex > 0) {
      const prevTrack = queue[currentIndex - 1]
      if (!prevTrack) return
      currentTrackRef.current = prevTrack
      setCurrentTrack(prevTrack)
      await startPlaybackForTrack(prevTrack)
      return
    }

    const audio = audioRef.current
    if (audio && audio.getAttribute('src')) {
      audio.currentTime = 0
      setCurrentTime(0)
    }
  }, [currentIndex, currentTrack, queue, startPlaybackForTrack])

  const seekTo = useCallback(
    (targetSeconds) => {
      const audio = audioRef.current
      if (!audio || !currentTrackRef.current || duration <= 0) return
      const clamped = clamp(Number(targetSeconds) || 0, 0, duration)
      audio.currentTime = clamped
      setCurrentTime(clamped)
    },
    [duration],
  )

  const setVolume = useCallback((nextVolume) => {
    const clamped = clamp(Number(nextVolume), 0, 1)
    setVolumeState(clamped)
    setIsMuted(clamped === 0)
  }, [])

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev)
  }, [])

  const stopIfTrackMatches = useCallback(
    (trackId) => {
      if (!trackId) return
      const targetId = String(trackId)
      setQueue((prev) => prev.filter((item) => item.id !== targetId))
      if (currentTrackRef.current?.id !== targetId) return

      const audio = audioRef.current
      if (audio) {
        audio.pause()
        audio.removeAttribute('src')
        audio.load()
      }
      revokeActiveUrls()
      currentTrackRef.current = null
      setCurrentTrack(null)
      setPlaybackStatus('idle')
      setCurrentTime(0)
      setAudioDuration(0)
      setErrorMessage(null)
    },
    [revokeActiveUrls],
  )

  const handleLoadedMetadata = () => {
    const audio = audioRef.current
    if (!audio) return
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      setAudioDuration(audio.duration)
    }
  }

  const handleTimeUpdate = () => {
    const audio = audioRef.current
    if (!audio) return
    setCurrentTime(audio.currentTime || 0)
  }

  const handlePlaying = () => {
    setPlaybackStatus('playing')
    setErrorMessage(null)
  }

  const handlePause = () => {
    const audio = audioRef.current
    if (!audio || audio.ended) return
    setPlaybackStatus((prev) => (prev === 'loading' || prev === 'error' ? prev : 'paused'))
  }

  const handleWaiting = () => {
    setPlaybackStatus((prev) => (prev === 'error' ? prev : 'loading'))
  }

  const handleEnded = () => {
    setPlaybackStatus('paused')
    setCurrentTime(0)
  }

  const handleError = () => {
    const audio = audioRef.current
    if (!currentTrackRef.current || !audio?.getAttribute('src')) return
    setPlaybackStatus('error')
    setErrorMessage(
      currentTrackRef.current.source === 'local'
        ? 'Error al reproducir el archivo de audio local.'
        : 'Error al cargar el flujo de audio de esta pista desde Audius.',
    )
  }

  const value = useMemo(
    () => ({
      currentTrack,
      queue,
      currentIndex,
      hasNext: currentIndex >= 0 && currentIndex < queue.length - 1,
      hasPrevious: Boolean(currentTrack && (currentIndex > 0 || currentTime > 0.5)),
      playbackStatus,
      isPlaying: playbackStatus === 'playing',
      isLoading: playbackStatus === 'loading',
      currentTime,
      duration,
      volume,
      isMuted,
      errorMessage,
      playTrack,
      togglePlayPause,
      playNext,
      playPrevious,
      seekTo,
      setVolume,
      toggleMute,
      stopIfTrackMatches,
    }),
    [
      currentTrack,
      queue,
      currentIndex,
      playbackStatus,
      currentTime,
      duration,
      volume,
      isMuted,
      errorMessage,
      playTrack,
      togglePlayPause,
      playNext,
      playPrevious,
      seekTo,
      setVolume,
      toggleMute,
      stopIfTrackMatches,
    ],
  )

  return (
    <PlayerContext.Provider value={value}>
      {children}
      <audio
        ref={audioRef}
        preload="metadata"
        onLoadedMetadata={handleLoadedMetadata}
        onTimeUpdate={handleTimeUpdate}
        onPlaying={handlePlaying}
        onPause={handlePause}
        onWaiting={handleWaiting}
        onEnded={handleEnded}
        onError={handleError}
      />
    </PlayerContext.Provider>
  )
}
