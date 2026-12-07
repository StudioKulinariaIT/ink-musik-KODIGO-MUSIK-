const DB_NAME = 'ink_musik_db'
const DB_VERSION = 1
const STORE_NAME = 'local_tracks'

export const MAX_AUDIO_SIZE_BYTES = 100 * 1024 * 1024
export const MAX_COVER_SIZE_BYTES = 10 * 1024 * 1024

const AUDIO_EXTENSIONS = ['.mp3', '.wav', '.ogg', '.m4a', '.aac', '.flac', '.webm']

export class LocalMusicError extends Error {
  constructor(message, code = 'LOCAL_DB_ERROR') {
    super(message)
    this.name = 'LocalMusicError'
    this.code = code
  }
}

function generateLocalTrackId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `local-${crypto.randomUUID()}`
  }
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function hasAllowedAudioExtension(fileName) {
  if (typeof fileName !== 'string') return false
  const lower = fileName.toLowerCase()
  return AUDIO_EXTENSIONS.some((ext) => lower.endsWith(ext))
}

/**
 * Validates an audio File/Blob against type and 100 MB limit.
 * @param {File | Blob | null | undefined} file
 * @returns {string | null} Error message or null when valid.
 */
export function validateAudioFile(file) {
  if (!file || !(file instanceof Blob)) {
    return 'Selecciona un archivo de audio desde tu equipo.'
  }

  const mime = typeof file.type === 'string' ? file.type.toLowerCase() : ''
  const isAudioMime = mime.startsWith('audio/')
  const isFallbackExt = !mime && hasAllowedAudioExtension(file.name)

  if (!isAudioMime && !isFallbackExt) {
    return 'El archivo seleccionado no es un formato de audio válido (MP3, WAV, OGG, M4A o FLAC).'
  }

  if (file.size <= 0) {
    return 'El archivo de audio está vacío.'
  }

  if (file.size > MAX_AUDIO_SIZE_BYTES) {
    return 'El archivo de audio supera el límite máximo permitido de 100 MB.'
  }

  return null
}

/**
 * Validates an optional cover image File/Blob against image MIME and 10 MB limit.
 * @param {File | Blob | null | undefined} file
 * @returns {string | null} Error message or null when valid.
 */
export function validateCoverFile(file) {
  if (!file) return null
  if (!(file instanceof Blob)) {
    return 'La portada seleccionada no es un archivo válido.'
  }

  const mime = typeof file.type === 'string' ? file.type.toLowerCase() : ''
  if (!mime.startsWith('image/')) {
    return 'La portada debe ser una imagen válida (JPG, PNG, WEBP).'
  }

  if (file.size <= 0) {
    return 'El archivo de imagen está vacío.'
  }

  if (file.size > MAX_COVER_SIZE_BYTES) {
    return 'La portada supera el límite máximo permitido de 10 MB.'
  }

  return null
}

/**
 * Extracts duration in seconds using the browser's Audio element.
 * Always revokes the temporary object URL after reading metadata.
 * @param {File | Blob} file
 * @returns {Promise<number>}
 */
export function readAudioDurationFromFile(file) {
  return new Promise((resolve, reject) => {
    const tempUrl = URL.createObjectURL(file)
    const audio = new Audio()
    audio.preload = 'metadata'

    let settled = false
    const cleanup = () => {
      audio.removeEventListener('loadedmetadata', onLoadedMetadata)
      audio.removeEventListener('error', onError)
      window.clearTimeout(timeoutId)
      audio.removeAttribute('src')
      audio.load()
      URL.revokeObjectURL(tempUrl)
    }

    const onLoadedMetadata = () => {
      if (settled) return
      settled = true
      const rawDuration = audio.duration
      cleanup()
      if (!Number.isFinite(rawDuration) || rawDuration <= 0) {
        reject(
          new LocalMusicError(
            'No se pudo determinar la duración del archivo de audio.',
            'AUDIO_METADATA_ERROR',
          ),
        )
        return
      }
      resolve(Math.round(rawDuration))
    }

    const onError = () => {
      if (settled) return
      settled = true
      cleanup()
      reject(
        new LocalMusicError(
          'El navegador no es compatible con este archivo de audio o el archivo está dañado.',
          'UNSUPPORTED_AUDIO',
        ),
      )
    }

    const timeoutId = window.setTimeout(() => {
      if (settled) return
      settled = true
      cleanup()
      reject(
        new LocalMusicError(
          'Tiempo de espera agotado al leer los metadatos del audio.',
          'AUDIO_TIMEOUT',
        ),
      )
    }, 10000)

    audio.addEventListener('loadedmetadata', onLoadedMetadata)
    audio.addEventListener('error', onError)
    audio.src = tempUrl
  })
}

export function openLocalMusicDb() {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(
        new LocalMusicError(
          'Este navegador no soporta IndexedDB para almacenamiento local.',
          'IDB_UNSUPPORTED',
        ),
      )
      return
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = (event) => {
      const db = event.target.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' })
        store.createIndex('createdAt', 'createdAt', { unique: false })
      }
    }

    request.onsuccess = () => {
      resolve(request.result)
    }

    request.onerror = () => {
      reject(
        new LocalMusicError(
          request.error?.message || 'No se pudo abrir la base de datos local (IndexedDB).',
          'IDB_OPEN_ERROR',
        ),
      )
    }

    request.onblocked = () => {
      reject(
        new LocalMusicError(
          'La base de datos local está bloqueada por otra pestaña de la aplicación.',
          'IDB_BLOCKED',
        ),
      )
    }
  })
}

function runTransaction(db, mode, executor) {
  return new Promise((resolve, reject) => {
    let transaction
    try {
      transaction = db.transaction(STORE_NAME, mode)
    } catch (error) {
      reject(
        new LocalMusicError(
          error?.message || 'No se pudo iniciar la transacción en IndexedDB.',
          'IDB_TX_ERROR',
        ),
      )
      return
    }

    const store = transaction.objectStore(STORE_NAME)
    let resultValue
    let settled = false

    transaction.oncomplete = () => {
      if (!settled) {
        settled = true
        resolve(resultValue)
      }
    }

    transaction.onerror = () => {
      if (!settled) {
        settled = true
        reject(
          new LocalMusicError(
            transaction.error?.message || 'Error en la operación de IndexedDB.',
            'IDB_TX_ERROR',
          ),
        )
      }
    }

    transaction.onabort = () => {
      if (!settled) {
        settled = true
        reject(
          new LocalMusicError(
            transaction.error?.message || 'La operación en IndexedDB fue cancelada.',
            'IDB_ABORT_ERROR',
          ),
        )
      }
    }

    try {
      executor(store, (val) => {
        resultValue = val
      })
    } catch (error) {
      if (!settled) {
        settled = true
        reject(
          new LocalMusicError(
            error?.message || 'Error inesperado al operar sobre IndexedDB.',
            'IDB_EXEC_ERROR',
          ),
        )
      }
    }
  })
}

/**
 * Persists a local song (metadata + audio Blob + optional cover Blob) in IndexedDB.
 */
export async function saveLocalTrack({
  title,
  artistName,
  genreGroup,
  genreGroupLabel,
  subgenre,
  duration,
  audioFile,
  coverFile = null,
}) {
  const db = await openLocalMusicDb()

  const record = {
    id: generateLocalTrackId(),
    title: title.trim(),
    artistName: artistName.trim(),
    genre: genreGroupLabel,
    genreGroup,
    genreGroupLabel,
    subgenre,
    duration: typeof duration === 'number' && Number.isFinite(duration) ? duration : null,
    audioBlob: audioFile,
    audioMimeType: audioFile.type || 'audio/mpeg',
    audioFileName: audioFile.name || 'track',
    coverBlob: coverFile || null,
    coverMimeType: coverFile?.type || null,
    createdAt: new Date().toISOString(),
    source: 'local',
  }

  try {
    await runTransaction(db, 'readwrite', (store, setResult) => {
      const req = store.add(record)
      req.onsuccess = () => setResult(record)
    })
    return record
  } finally {
    db.close()
  }
}

/**
 * Retrieves all stored local tracks sorted newest first.
 */
export async function getAllLocalTracks() {
  const db = await openLocalMusicDb()

  try {
    const records = await runTransaction(db, 'readonly', (store, setResult) => {
      const req = store.getAll()
      req.onsuccess = () => setResult(Array.isArray(req.result) ? req.result : [])
    })

    return records.sort((a, b) => {
      const tA = a.createdAt ? Date.parse(a.createdAt) : 0
      const tB = b.createdAt ? Date.parse(b.createdAt) : 0
      return tB - tA
    })
  } finally {
    db.close()
  }
}

/**
 * Retrieves a single local track record (including Blobs) by ID.
 */
export async function getLocalTrackById(id) {
  if (!id) return null
  const db = await openLocalMusicDb()

  try {
    const record = await runTransaction(db, 'readonly', (store, setResult) => {
      const req = store.get(String(id))
      req.onsuccess = () => setResult(req.result || null)
    })
    return record
  } finally {
    db.close()
  }
}

/**
 * Deletes a local track record from IndexedDB by ID.
 */
export async function deleteLocalTrack(id) {
  if (!id) return
  const db = await openLocalMusicDb()

  try {
    await runTransaction(db, 'readwrite', (store, setResult) => {
      const req = store.delete(String(id))
      req.onsuccess = () => setResult(true)
    })
  } finally {
    db.close()
  }
}
