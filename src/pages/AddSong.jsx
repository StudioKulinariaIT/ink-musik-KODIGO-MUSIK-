import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CoverArtwork } from '../components/common/CoverArtwork'
import {
  ChevronDownIcon,
  ImageIcon,
  PlusIcon,
  UploadIcon,
} from '../components/common/Icons'
import { GENRE_GROUPS, getGenreGroupById } from '../constants/musicTaxonomy'
import { formatDuration } from '../services/audiusService'
import {
  readAudioDurationFromFile,
  saveLocalTrack,
  validateAudioFile,
  validateCoverFile,
} from '../services/localMusicService'
import './AddSong.css'

const INITIAL_FORM_DATA = {
  title: '',
  artistName: '',
  genreValue: '',
}

function formatFileSize(bytes) {
  if (typeof bytes !== 'number' || bytes <= 0) return ''
  const mb = bytes / (1024 * 1024)
  if (mb >= 1) return `${mb.toFixed(1)} MB`
  const kb = bytes / 1024
  return `${Math.max(1, Math.round(kb))} KB`
}

function parseGenreSelection(genreValue) {
  if (!genreValue || !genreValue.includes('::')) return null
  const [groupId, subgenre] = genreValue.split('::')
  const group = getGenreGroupById(groupId)
  if (!group || !subgenre) return null
  return {
    genreGroup: group.id,
    genreGroupLabel: group.label,
    subgenre,
  }
}

export function AddSong() {
  const [formData, setFormData] = useState(INITIAL_FORM_DATA)
  const [audioFile, setAudioFile] = useState(null)
  const [audioDuration, setAudioDuration] = useState(null)
  const [isReadingAudio, setIsReadingAudio] = useState(false)

  const [coverFile, setCoverFile] = useState(null)
  const [coverPreviewUrl, setCoverPreviewUrl] = useState(null)

  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)
  const [submitConfirmation, setSubmitConfirmation] = useState('')
  const [submitError, setSubmitError] = useState('')

  const audioInputRef = useRef(null)
  const coverInputRef = useRef(null)
  const audioReadIdRef = useRef(0)
  const coverPreviewUrlRef = useRef(null)

  useEffect(() => {
    coverPreviewUrlRef.current = coverPreviewUrl
  }, [coverPreviewUrl])

  useEffect(() => {
    return () => {
      if (coverPreviewUrlRef.current) {
        URL.revokeObjectURL(coverPreviewUrlRef.current)
      }
    }
  }, [])

  const clearFieldError = (field) => {
    setErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const handleTextChange = (field) => (event) => {
    const { value } = event.target
    setFormData((prev) => ({ ...prev, [field]: value }))
    clearFieldError(field)
    if (submitConfirmation) setSubmitConfirmation('')
    if (submitError) setSubmitError('')
  }

  const handleAudioChange = async (event) => {
    const file = event.target.files?.[0] || null
    const readId = ++audioReadIdRef.current

    if (submitConfirmation) setSubmitConfirmation('')
    if (submitError) setSubmitError('')

    if (!file) {
      setAudioFile(null)
      setAudioDuration(null)
      setIsReadingAudio(false)
      return
    }

    const validationError = validateAudioFile(file)
    if (validationError) {
      setAudioFile(null)
      setAudioDuration(null)
      setIsReadingAudio(false)
      setErrors((prev) => ({ ...prev, audioFile: validationError }))
      if (audioInputRef.current) audioInputRef.current.value = ''
      return
    }

    clearFieldError('audioFile')
    setAudioFile(file)
    setAudioDuration(null)
    setIsReadingAudio(true)

    try {
      const extractedSeconds = await readAudioDurationFromFile(file)
      if (audioReadIdRef.current !== readId) return
      setAudioDuration(extractedSeconds)
      setIsReadingAudio(false)
    } catch (error) {
      if (audioReadIdRef.current !== readId) return
      setAudioFile(null)
      setAudioDuration(null)
      setIsReadingAudio(false)
      setErrors((prev) => ({
        ...prev,
        audioFile:
          error?.message || 'No se pudieron leer los metadatos del archivo de audio.',
      }))
      if (audioInputRef.current) audioInputRef.current.value = ''
    }
  }

  const handleCoverChange = (event) => {
    const file = event.target.files?.[0] || null
    if (submitConfirmation) setSubmitConfirmation('')
    if (submitError) setSubmitError('')

    if (!file) {
      if (coverPreviewUrlRef.current) {
        URL.revokeObjectURL(coverPreviewUrlRef.current)
      }
      setCoverFile(null)
      setCoverPreviewUrl(null)
      clearFieldError('coverFile')
      return
    }

    const validationError = validateCoverFile(file)
    if (validationError) {
      if (coverPreviewUrlRef.current) {
        URL.revokeObjectURL(coverPreviewUrlRef.current)
      }
      setCoverFile(null)
      setCoverPreviewUrl(null)
      setErrors((prev) => ({ ...prev, coverFile: validationError }))
      if (coverInputRef.current) coverInputRef.current.value = ''
      return
    }

    if (coverPreviewUrlRef.current) {
      URL.revokeObjectURL(coverPreviewUrlRef.current)
    }
    const nextUrl = URL.createObjectURL(file)
    setCoverFile(file)
    setCoverPreviewUrl(nextUrl)
    clearFieldError('coverFile')
  }

  const handleClearCover = () => {
    if (coverPreviewUrlRef.current) {
      URL.revokeObjectURL(coverPreviewUrlRef.current)
    }
    setCoverFile(null)
    setCoverPreviewUrl(null)
    clearFieldError('coverFile')
    if (coverInputRef.current) coverInputRef.current.value = ''
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    const nextErrors = {}
    if (!formData.title.trim()) {
      nextErrors.title = 'Ingresa el nombre de la canción.'
    }
    if (!formData.artistName.trim()) {
      nextErrors.artistName = 'Ingresa el nombre del artista.'
    }
    const parsedGenre = parseGenreSelection(formData.genreValue)
    if (!parsedGenre) {
      nextErrors.genreValue = 'Selecciona un género o subgénero.'
    }
    if (!audioFile) {
      nextErrors.audioFile = errors.audioFile || 'Selecciona un archivo de audio válido.'
    } else {
      const audioErr = validateAudioFile(audioFile)
      if (audioErr) nextErrors.audioFile = audioErr
    }
    if (coverFile) {
      const coverErr = validateCoverFile(coverFile)
      if (coverErr) nextErrors.coverFile = coverErr
    }

    if (Object.keys(nextErrors).length > 0 || isReadingAudio) {
      if (isReadingAudio && !nextErrors.audioFile) {
        nextErrors.audioFile = 'Espera a que finalice la lectura de metadatos del audio.'
      }
      setErrors(nextErrors)
      setSubmitConfirmation('')
      setSubmitError('')
      return
    }

    setIsSaving(true)
    setSubmitConfirmation('')
    setSubmitError('')

    try {
      await saveLocalTrack({
        title: formData.title,
        artistName: formData.artistName,
        genreGroup: parsedGenre.genreGroup,
        genreGroupLabel: parsedGenre.genreGroupLabel,
        subgenre: parsedGenre.subgenre,
        duration: audioDuration,
        audioFile,
        coverFile,
      })

      setFormData(INITIAL_FORM_DATA)
      setAudioFile(null)
      setAudioDuration(null)
      if (coverPreviewUrlRef.current) {
        URL.revokeObjectURL(coverPreviewUrlRef.current)
      }
      setCoverFile(null)
      setCoverPreviewUrl(null)
      setErrors({})
      if (audioInputRef.current) audioInputRef.current.value = ''
      if (coverInputRef.current) coverInputRef.current.value = ''

      setSubmitConfirmation(
        'Canción guardada localmente en IndexedDB. Ya puedes reproducirla desde Mi biblioteca.',
      )
    } catch (error) {
      setSubmitError(
        error?.message || 'No se pudo guardar la canción local en IndexedDB.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  const parsedPreviewGenre = parseGenreSelection(formData.genreValue)
  const previewTitle = formData.title.trim() || 'Nueva pista local'
  const previewArtist = formData.artistName.trim() || 'Artista local'
  const previewGenre = (
    parsedPreviewGenre?.subgenre || 'ELECTRONIC · LOCAL'
  ).toUpperCase()
  const previewDuration = isReadingAudio
    ? '...'
    : audioDuration
      ? formatDuration(audioDuration)
      : '--:--'

  return (
    <div className="add-song-page">
      <header className="add-song-header">
        <p className="eyebrow">BIBLIOTECA LOCAL · ALMACENAMIENTO INDEXEDDB</p>
        <h1 className="add-song-title">Agregar canción</h1>
        <p className="add-song-subtitle">
          Carga un archivo de audio desde tu equipo para guardarlo en tu navegador mediante
          IndexedDB y reproducirlo junto al catálogo de INK MUSIK.
        </p>
      </header>

      <div className="add-song-grid">
        <form
          className="add-song-form-card"
          onSubmit={handleSubmit}
          noValidate
          aria-label="Formulario para cargar canción local"
        >
          {submitConfirmation && (
            <div className="form-status-success" role="status" aria-live="polite">
              <span className="form-status-label">GUARDADO LOCAL COMPLETADO</span>
              <p className="form-status-text">
                {submitConfirmation}{' '}
                <Link to="/biblioteca" className="form-status-link">
                  Ir a Mi biblioteca
                </Link>
              </p>
            </div>
          )}

          {submitError && (
            <div className="form-status-error" role="alert">
              <span className="form-status-label">ERROR DE ALMACENAMIENTO</span>
              <p className="form-status-text">{submitError}</p>
            </div>
          )}

          <div className="form-row-two">
            <div className="form-field">
              <label htmlFor="song-title" className="form-label">
                Nombre de la canción
              </label>
              <input
                id="song-title"
                name="title"
                type="text"
                value={formData.title}
                onChange={handleTextChange('title')}
                placeholder="Ej. Concrete Echoes"
                aria-invalid={Boolean(errors.title)}
                aria-describedby={errors.title ? 'song-title-error' : undefined}
                className={`form-input ${errors.title ? 'is-invalid' : ''}`}
              />
              {errors.title && (
                <span id="song-title-error" className="form-error" role="alert">
                  {errors.title}
                </span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="song-artist" className="form-label">
                Nombre del artista
              </label>
              <input
                id="song-artist"
                name="artistName"
                type="text"
                value={formData.artistName}
                onChange={handleTextChange('artistName')}
                placeholder="Ej. Kaelen Voss"
                aria-invalid={Boolean(errors.artistName)}
                aria-describedby={errors.artistName ? 'song-artist-error' : undefined}
                className={`form-input ${errors.artistName ? 'is-invalid' : ''}`}
              />
              {errors.artistName && (
                <span id="song-artist-error" className="form-error" role="alert">
                  {errors.artistName}
                </span>
              )}
            </div>
          </div>

          <div className="form-row-two">
            <div className="form-field">
              <label htmlFor="song-genre" className="form-label">
                Género / Subgénero
              </label>
              <div className="form-select-wrap">
                <select
                  id="song-genre"
                  name="genreValue"
                  value={formData.genreValue}
                  onChange={handleTextChange('genreValue')}
                  aria-invalid={Boolean(errors.genreValue)}
                  aria-describedby={errors.genreValue ? 'song-genre-error' : undefined}
                  className={`form-input form-select ${errors.genreValue ? 'is-invalid' : ''}`}
                >
                  <option value="">Selecciona un género o subgénero</option>
                  {GENRE_GROUPS.map((group) => (
                    <optgroup key={group.id} label={group.label}>
                      {group.subgenres.map((sub) => (
                        <option
                          key={`${group.id}::${sub.label}`}
                          value={`${group.id}::${sub.label}`}
                        >
                          {sub.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <span className="form-select-icon" aria-hidden="true">
                  <ChevronDownIcon size={16} />
                </span>
              </div>
              {errors.genreValue && (
                <span id="song-genre-error" className="form-error" role="alert">
                  {errors.genreValue}
                </span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="song-duration-display" className="form-label">
                Duración (automática)
              </label>
              <input
                id="song-duration-display"
                type="text"
                readOnly
                value={
                  isReadingAudio
                    ? 'Leyendo metadatos...'
                    : audioDuration
                      ? formatDuration(audioDuration)
                      : '--:--'
                }
                aria-label="Duración detectada automáticamente"
                className="form-input form-input-mono tabular-nums form-input-readonly"
              />
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="song-audio-file" className="form-label">
              Archivo de audio
            </label>
            <div className={`file-drop-field ${errors.audioFile ? 'is-invalid' : ''}`}>
              <input
                ref={audioInputRef}
                id="song-audio-file"
                name="audioFile"
                type="file"
                accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac"
                onChange={handleAudioChange}
                aria-invalid={Boolean(errors.audioFile)}
                aria-describedby={
                  errors.audioFile
                    ? 'song-audio-helper song-audio-error'
                    : 'song-audio-helper'
                }
                className="file-input-control"
              />
              <div className="file-input-meta">
                <UploadIcon size={16} />
                <span className="file-input-name">
                  {audioFile
                    ? `${audioFile.name} (${formatFileSize(audioFile.size)})`
                    : 'Ningún archivo seleccionado'}
                </span>
              </div>
            </div>
            <span id="song-audio-helper" className="form-helper">
              Formatos compatibles (MP3, WAV, OGG, M4A, FLAC). Máximo 100 MB.
            </span>
            {errors.audioFile && (
              <span id="song-audio-error" className="form-error" role="alert">
                {errors.audioFile}
              </span>
            )}
          </div>

          <div className="form-field">
            <div className="form-label-row">
              <label htmlFor="song-cover-file" className="form-label">
                Portada (opcional)
              </label>
              {coverFile && (
                <button
                  type="button"
                  className="file-clear-btn"
                  onClick={handleClearCover}
                >
                  Quitar portada
                </button>
              )}
            </div>
            <div className={`file-drop-field ${errors.coverFile ? 'is-invalid' : ''}`}>
              <input
                ref={coverInputRef}
                id="song-cover-file"
                name="coverFile"
                type="file"
                accept="image/*"
                onChange={handleCoverChange}
                aria-invalid={Boolean(errors.coverFile)}
                aria-describedby={
                  errors.coverFile
                    ? 'song-cover-helper song-cover-error'
                    : 'song-cover-helper'
                }
                className="file-input-control"
              />
              <div className="file-input-meta">
                <ImageIcon size={16} />
                <span className="file-input-name">
                  {coverFile
                    ? `${coverFile.name} (${formatFileSize(coverFile.size)})`
                    : 'Imagen opcional desde tu equipo'}
                </span>
              </div>
            </div>
            <span id="song-cover-helper" className="form-helper">
              Imagen cuadrada recomendada (JPG, PNG, WEBP). Máximo 10 MB.
            </span>
            {errors.coverFile && (
              <span id="song-cover-error" className="form-error" role="alert">
                {errors.coverFile}
              </span>
            )}
          </div>

          <div className="form-footer">
            <span className="preview-tag">ALMACENAMIENTO LOCAL · INDEXEDDB</span>
            <div className="form-actions">
              <Link to="/biblioteca" className="btn btn-secondary">
                Cancelar
              </Link>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSaving || isReadingAudio}
              >
                <PlusIcon size={14} />
                <span>
                  {isSaving
                    ? 'Guardando...'
                    : isReadingAudio
                      ? 'Leyendo audio...'
                      : 'Agregar canción'}
                </span>
              </button>
            </div>
          </div>
        </form>

        {/* Catalog Preview Panel */}
        <aside className="preview-column" aria-label="Vista previa en catálogo">
          <p className="eyebrow preview-column-label">VISTA PREVIA EN CATÁLOGO</p>
          <div className="catalog-preview-card">
            <CoverArtwork
              src={coverPreviewUrl}
              variant="diagonal"
              label={`Portada de vista previa para ${previewTitle}`}
            />
            <div className="catalog-preview-body">
              <h2 className="catalog-preview-title">{previewTitle}</h2>
              <p className="catalog-preview-artist">{previewArtist}</p>
            </div>
            <div className="catalog-preview-footer">
              <span>{previewGenre}</span>
              <span className="tabular-nums">{previewDuration}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
