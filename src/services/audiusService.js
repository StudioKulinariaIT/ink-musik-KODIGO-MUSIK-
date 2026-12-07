import {
  classifyElectronicTrack,
  isAcceptedElectronicGenre,
} from '../constants/musicTaxonomy'

const AUDIUS_BASE_URL = 'https://api.audius.co/v1'
const APP_NAME = 'INK_MUSIK'

const DEFAULT_TRENDING_GENRES = [
  'Electronic',
  'Techno',
  'House',
  'Trance',
  'Drum & Bass',
  'Ambient',
]

export class AudiusServiceError extends Error {
  /**
   * Represents a controlled failure when communicating with Audius API.
   * @param {string} message
   * @param {'MISSING_API_KEY' | 'HTTP_ERROR' | 'INVALID_RESPONSE' | 'NETWORK_ERROR'} code
   * @param {number} [status]
   */
  constructor(message, code, status) {
    super(message)
    this.name = 'AudiusServiceError'
    this.code = code
    this.status = status
  }
}

function getApiKey() {
  const key = import.meta.env.VITE_AUDIUS_API_KEY
  return typeof key === 'string' ? key.trim() : ''
}

export function isAudiusConfigured() {
  return Boolean(getApiKey())
}

/**
 * Formats a duration in seconds to MM:SS or H:MM:SS.
 * Returns '--:--' when duration is absent or invalid.
 * @param {number | null | undefined} durationSeconds
 * @returns {string}
 */
export function formatDuration(durationSeconds) {
  if (
    typeof durationSeconds !== 'number' ||
    !Number.isFinite(durationSeconds) ||
    durationSeconds <= 0
  ) {
    return '--:--'
  }

  return formatClockSeconds(durationSeconds)
}

/**
 * Formats playback elapsed time in seconds (shows '00:00' at zero).
 * @param {number | null | undefined} seconds
 * @returns {string}
 */
export function formatPlaybackTime(seconds) {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) {
    return '00:00'
  }
  return formatClockSeconds(seconds)
}

function formatClockSeconds(rawSeconds) {
  const totalSeconds = Math.floor(rawSeconds)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  }

  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

function extractReleaseYear(dateValue) {
  if (typeof dateValue !== 'string' || !dateValue.trim()) {
    return null
  }
  const parsed = new Date(dateValue)
  if (Number.isNaN(parsed.getTime())) {
    return null
  }
  return String(parsed.getUTCFullYear())
}

function pickArtworkUrl(artworkObj) {
  if (!artworkObj || typeof artworkObj !== 'object') {
    return null
  }
  return (
    artworkObj['480x480'] ||
    artworkObj['1000x1000'] ||
    artworkObj['150x150'] ||
    null
  )
}

function buildArtworkMirrors(artworkObj) {
  const primary = pickArtworkUrl(artworkObj)
  if (!primary) return []

  const mirrors = Array.isArray(artworkObj?.mirrors) ? artworkObj.mirrors : []
  try {
    const parsed = new URL(primary)
    const mirrorUrls = mirrors
      .filter((origin) => typeof origin === 'string' && origin.startsWith('http'))
      .map((origin) => `${origin.replace(/\/$/, '')}${parsed.pathname}`)
    return Array.from(new Set([primary, ...mirrorUrls]))
  } catch {
    return [primary]
  }
}

/**
 * Accepts tracks belonging to Audius-recognized electronic genres,
 * while excluding unlisted or deleted entries.
 * @param {Record<string, any>} rawTrack
 * @returns {boolean}
 */
export function isElectronicTrack(rawTrack) {
  if (!rawTrack || typeof rawTrack !== 'object') return false
  if (!rawTrack.id || typeof rawTrack.title !== 'string' || !rawTrack.title.trim()) {
    return false
  }
  if (rawTrack.is_unlisted || rawTrack.is_delete) {
    return false
  }
  return isAcceptedElectronicGenre(rawTrack.genre)
}

/**
 * Normalizes a raw Audius track object into the internal INK MUSIK track shape.
 * Preserves real metadata and leaves unverified subgenres as 'Sin clasificar'.
 * @param {Record<string, any>} rawTrack
 */
export function normalizeAudiusTrack(rawTrack) {
  const user = rawTrack.user && typeof rawTrack.user === 'object' ? rawTrack.user : null
  const rawDuration = rawTrack.duration
  const duration =
    typeof rawDuration === 'number' && Number.isFinite(rawDuration) && rawDuration > 0
      ? Math.round(rawDuration)
      : null

  const classification = classifyElectronicTrack(rawTrack.genre, rawTrack.tags)

  return {
    id: String(rawTrack.id),
    title: rawTrack.title.trim(),
    artistName: user?.name?.trim() || user?.handle?.trim() || null,
    artistId: user?.id ? String(user.id) : rawTrack.user_id ? String(rawTrack.user_id) : null,
    artistLocation: user?.location?.trim() || null,
    artistArtwork: pickArtworkUrl(user?.profile_picture),
    artwork: pickArtworkUrl(rawTrack.artwork),
    artworkMirrors: buildArtworkMirrors(rawTrack.artwork),
    duration,
    genre: rawTrack.genre.trim(),
    genreGroup: classification.genreGroup,
    genreGroupLabel: classification.genreGroupLabel,
    subgenre: classification.subgenre,
    bpm:
      typeof rawTrack.bpm === 'number' && Number.isFinite(rawTrack.bpm) && rawTrack.bpm > 0
        ? Math.round(rawTrack.bpm)
        : null,
    releaseYear: extractReleaseYear(rawTrack.release_date || rawTrack.created_at),
    releaseDate: rawTrack.release_date || rawTrack.created_at || null,
    permalink: typeof rawTrack.permalink === 'string' ? rawTrack.permalink : null,
    isStreamable: rawTrack.is_streamable !== false && !rawTrack.is_stream_gated,
    source: 'audius',
  }
}

/**
 * Builds the official Audius v1 stream endpoint URL for a given track ID.
 * Reuses VITE_AUDIUS_API_KEY and APP_NAME without exposing secrets.
 * @param {string} trackId
 * @returns {string}
 */
export function getTrackStreamUrl(trackId) {
  const apiKey = getApiKey()
  if (!apiKey) {
    throw new AudiusServiceError(
      'Falta configurar VITE_AUDIUS_API_KEY para reproducir pistas de Audius.',
      'MISSING_API_KEY',
    )
  }

  if (!trackId) {
    throw new AudiusServiceError(
      'La pista seleccionada no tiene un identificador válido.',
      'INVALID_RESPONSE',
    )
  }

  const url = new URL(`${AUDIUS_BASE_URL}/tracks/${encodeURIComponent(String(trackId))}/stream`)
  url.searchParams.set('app_name', APP_NAME)
  url.searchParams.set('api_key', apiKey)
  return url.toString()
}

async function audiusFetch(path, params = {}, { signal } = {}) {
  const apiKey = getApiKey()
  if (!apiKey) {
    throw new AudiusServiceError(
      'Falta configurar la variable de entorno VITE_AUDIUS_API_KEY en .env.local.',
      'MISSING_API_KEY',
    )
  }

  const url = new URL(`${AUDIUS_BASE_URL}${path}`)
  url.searchParams.set('app_name', APP_NAME)
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, String(value))
    }
  })

  let response
  try {
    response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'x-api-key': apiKey,
      },
      signal,
    })
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw error
    }
    throw new AudiusServiceError(
      'No se pudo establecer conexión con Audius API. Verifica tu red e inténtalo nuevamente.',
      'NETWORK_ERROR',
    )
  }

  if (!response.ok) {
    throw new AudiusServiceError(
      `Audius API respondió con estado HTTP ${response.status}.`,
      'HTTP_ERROR',
      response.status,
    )
  }

  let payload
  try {
    payload = await response.json()
  } catch {
    throw new AudiusServiceError(
      'La respuesta recibida de Audius API no es un JSON válido.',
      'INVALID_RESPONSE',
    )
  }

  if (!payload || !Array.isArray(payload.data)) {
    throw new AudiusServiceError(
      'La estructura de respuesta de Audius API no contiene una lista de pistas válida.',
      'INVALID_RESPONSE',
    )
  }

  return payload.data
}

function interleaveAndDeduplicate(lists) {
  const seen = new Set()
  const merged = []
  const maxLen = Math.max(0, ...lists.map((list) => list.length))

  for (let index = 0; index < maxLen; index += 1) {
    for (const list of lists) {
      const track = list[index]
      if (!track || seen.has(track.id)) continue
      seen.add(track.id)
      merged.push(track)
    }
  }

  return merged
}

/**
 * Fetches trending tracks across recognized electronic genres from Audius v1.
 * Interleaves results across genres and deduplicates by track ID.
 * @param {{ genres?: string[], limitPerGenre?: number, time?: 'week' | 'month' | 'allTime', signal?: AbortSignal }} [options]
 */
export async function getTrendingElectronicTracks({
  genres = DEFAULT_TRENDING_GENRES,
  limitPerGenre = 4,
  time = 'week',
  signal,
} = {}) {
  const validGenres = genres.filter((genre) => isAcceptedElectronicGenre(genre))
  const targetGenres = validGenres.length > 0 ? validGenres : DEFAULT_TRENDING_GENRES

  const settled = await Promise.allSettled(
    targetGenres.map((genre) =>
      audiusFetch('/tracks/trending', { genre, limit: limitPerGenre, time }, { signal }),
    ),
  )

  const abortFailure = settled.find(
    (result) => result.status === 'rejected' && result.reason?.name === 'AbortError',
  )
  if (abortFailure) {
    throw abortFailure.reason
  }

  const fulfilledLists = settled
    .filter((result) => result.status === 'fulfilled')
    .map((result) => result.value.filter(isElectronicTrack).map(normalizeAudiusTrack))

  if (fulfilledLists.length === 0) {
    const firstRejected = settled.find((result) => result.status === 'rejected')
    throw (
      firstRejected?.reason ||
      new AudiusServiceError('No se pudieron obtener tendencias electrónicas.', 'NETWORK_ERROR')
    )
  }

  return interleaveAndDeduplicate(fulfilledLists)
}

/**
 * Searches tracks on Audius REST API v1 and keeps recognized electronic genres.
 * @param {{ query?: string, limit?: number, offset?: number, signal?: AbortSignal }} [options]
 */
export async function searchElectronicTracks({
  query = '',
  limit = 35,
  offset = 0,
  signal,
} = {}) {
  const trimmed = query.trim()
  const effectiveQuery = trimmed || 'electronic'

  const rawTracks = await audiusFetch(
    '/tracks/search',
    { query: effectiveQuery, limit, offset },
    { signal },
  )

  return rawTracks.filter(isElectronicTrack).map(normalizeAudiusTrack)
}
