export const UNCLASSIFIED_SUBGENRE = 'Sin clasificar'

/**
 * Official electronic genres recognized by Audius REST API v1.
 */
export const AUDIUS_ELECTRONIC_GENRES = [
  'Electronic',
  'Techno',
  'House',
  'Tech House',
  'Deep House',
  'Progressive House',
  'Disco',
  'Electro',
  'Trance',
  'Drum & Bass',
  'Jungle',
  'Dubstep',
  'Hardstyle',
  'Downtempo',
  'Future Bass',
  'Future House',
  'Glitch Hop',
  'Ambient',
]

const ELECTRONIC_GENRE_LOOKUP = new Set(
  AUDIUS_ELECTRONIC_GENRES.map((genre) => genre.toLowerCase()),
)

/**
 * Centralized genre and subgenre taxonomy for INK MUSIK.
 * Each group maps to verified Audius genres and tag-based subgenre rules.
 */
export const GENRE_GROUPS = [
  {
    id: 'HOUSE',
    label: 'House',
    description: 'Deep, Tech, Minimal, Progressive y sonidos de club 4x4.',
    audiusGenres: ['House', 'Deep House', 'Tech House', 'Progressive House', 'Future House'],
    subgenres: [
      { label: 'Deep House', audiusGenres: ['Deep House'], patterns: ['deephouse'] },
      { label: 'Tech House', audiusGenres: ['Tech House'], patterns: ['techhouse'] },
      { label: 'Minimal House', audiusGenres: [], patterns: ['minimalhouse', 'microhouse', 'minimal'] },
      { label: 'Progressive House', audiusGenres: ['Progressive House'], patterns: ['progressivehouse', 'proghouse'] },
      { label: 'Afro House', audiusGenres: [], patterns: ['afrohouse'] },
      { label: 'Future House', audiusGenres: ['Future House'], patterns: ['futurehouse'] },
      { label: 'Tropical House', audiusGenres: [], patterns: ['tropicalhouse'] },
    ],
  },
  {
    id: 'TECHNO',
    label: 'Techno',
    description: 'Hypnotic, Industrial, Raw, Hard, Minimal y Melodic Techno.',
    audiusGenres: ['Techno'],
    subgenres: [
      { label: 'Hypnotic Techno', audiusGenres: [], patterns: ['hypnotic', 'hypnotictechno'] },
      { label: 'Industrial Techno', audiusGenres: [], patterns: ['industrial', 'industrialtechno'] },
      { label: 'Raw Techno', audiusGenres: [], patterns: ['raw', 'rawtechno'] },
      { label: 'Hard Techno', audiusGenres: [], patterns: ['hardtechno', 'schranz'] },
      { label: 'Minimal Techno', audiusGenres: [], patterns: ['minimal', 'minimaltechno'] },
      { label: 'Melodic Techno', audiusGenres: [], patterns: ['melodic', 'melodictechno'] },
    ],
  },
  {
    id: 'TRANCE',
    label: 'Trance',
    description: 'Progressive Trance, Psytrance y Uplifting Trance.',
    audiusGenres: ['Trance'],
    subgenres: [
      { label: 'Progressive Trance', audiusGenres: [], patterns: ['progressivetrance', 'progtrance'] },
      { label: 'Psytrance', audiusGenres: [], patterns: ['psytrance', 'progressivepsytrance', 'goatrance', 'psy'] },
      { label: 'Uplifting Trance', audiusGenres: [], patterns: ['upliftingtrance', 'uplifting'] },
    ],
  },
  {
    id: 'BREAKS_BASS',
    label: 'Breaks & Bass',
    description: 'Breakbeat, UK Garage, Bassline, Drum & Bass, Jungle y Dubstep.',
    audiusGenres: ['Drum & Bass', 'Jungle', 'Dubstep'],
    subgenres: [
      { label: 'Breakbeat', audiusGenres: [], patterns: ['breakbeat', 'breaks'] },
      { label: 'UK Garage', audiusGenres: [], patterns: ['ukgarage', 'ukg', '2step'] },
      { label: 'Bassline', audiusGenres: [], patterns: ['bassline'] },
      { label: 'Drum & Bass', audiusGenres: ['Drum & Bass'], patterns: ['drumandbass', 'drumnbass', 'dnb'] },
      { label: 'Liquid DnB', audiusGenres: [], patterns: ['liquiddnb', 'liquidfunk', 'liquid'] },
      { label: 'Neurofunk', audiusGenres: [], patterns: ['neurofunk', 'neuro'] },
      { label: 'Jungle', audiusGenres: ['Jungle'], patterns: ['jungle'] },
      { label: 'Dubstep', audiusGenres: ['Dubstep'], patterns: ['dubstep', 'riddim'] },
    ],
  },
  {
    id: 'ELECTRONIC',
    label: 'Electronic',
    description: 'Electronica, IDM, Ambient, Downtempo, Electro y Experimental.',
    audiusGenres: ['Electronic', 'Ambient', 'Downtempo', 'Electro', 'Disco', 'Future Bass', 'Glitch Hop'],
    subgenres: [
      { label: 'Electronica', audiusGenres: [], patterns: ['electronica'] },
      { label: 'IDM', audiusGenres: [], patterns: ['idm', 'braindance'] },
      { label: 'Ambient', audiusGenres: ['Ambient'], patterns: ['ambient', 'darkambient'] },
      { label: 'Downtempo', audiusGenres: ['Downtempo'], patterns: ['downtempo', 'chillout'] },
      { label: 'Electro', audiusGenres: ['Electro'], patterns: ['electro', 'electrofunk'] },
      { label: 'Experimental', audiusGenres: [], patterns: ['experimental', 'avantgarde', 'glitch'] },
    ],
  },
  {
    id: 'HARD_DANCE',
    label: 'Hard Dance',
    description: 'Hardstyle y Hardcore de alta intensidad.',
    audiusGenres: ['Hardstyle'],
    subgenres: [
      { label: 'Hardstyle', audiusGenres: ['Hardstyle'], patterns: ['hardstyle', 'rawstyle'] },
      { label: 'Hardcore', audiusGenres: [], patterns: ['hardcore', 'gabber', 'uptempo'] },
    ],
  },
]

const GROUP_BY_ID = new Map(GENRE_GROUPS.map((group) => [group.id, group]))

export function isAcceptedElectronicGenre(rawGenre) {
  if (typeof rawGenre !== 'string') return false
  return ELECTRONIC_GENRE_LOOKUP.has(rawGenre.trim().toLowerCase())
}

export function getGenreGroupById(groupId) {
  return GROUP_BY_ID.get(groupId) || null
}

export function getSubgenreOptionsForGroup(groupId) {
  const group = getGenreGroupById(groupId)
  return group ? group.subgenres.map((sub) => sub.label) : []
}

export function getAudiusGenresForGroup(groupId) {
  const group = getGenreGroupById(groupId)
  return group ? group.audiusGenres : []
}

function normalizeTagTokens(rawTags) {
  if (typeof rawTags !== 'string' || !rawTags.trim()) return []
  return rawTags
    .split(',')
    .map((tag) => tag.trim().toLowerCase().replace(/[^a-z0-9]/g, ''))
    .filter(Boolean)
}

function resolveGroupFromAudiusGenre(rawGenre) {
  const normalized = rawGenre.trim().toLowerCase()
  for (const group of GENRE_GROUPS) {
    if (group.audiusGenres.some((g) => g.toLowerCase() === normalized)) {
      return group
    }
  }
  return null
}

/**
 * Classifies an Audius track using its real Audius genre first,
 * and falls back to verified tag evidence for subgenres.
 * Returns UNCLASSIFIED_SUBGENRE when evidence is insufficient.
 * @param {string} rawGenre
 * @param {string | null | undefined} rawTags
 * @returns {{ genreGroup: string, genreGroupLabel: string, subgenre: string }}
 */
export function classifyElectronicTrack(rawGenre, rawTags) {
  const group = resolveGroupFromAudiusGenre(rawGenre) || GROUP_BY_ID.get('ELECTRONIC')
  const normalizedGenre = rawGenre.trim().toLowerCase()
  const tagTokens = normalizeTagTokens(rawTags)

  // Check more specific subgenre tags within the group first (e.g. Liquid DnB on Drum & Bass)
  if (tagTokens.length > 0) {
    for (const sub of group.subgenres) {
      if (sub.patterns.some((pattern) => tagTokens.includes(pattern))) {
        return {
          genreGroup: group.id,
          genreGroupLabel: group.label,
          subgenre: sub.label,
        }
      }
    }
  }

  // Otherwise check if Audius's own genre name directly identifies the subgenre (e.g. Deep House)
  for (const sub of group.subgenres) {
    if (sub.audiusGenres.some((g) => g.toLowerCase() === normalizedGenre)) {
      return {
        genreGroup: group.id,
        genreGroupLabel: group.label,
        subgenre: sub.label,
      }
    }
  }

  return {
    genreGroup: group.id,
    genreGroupLabel: group.label,
    subgenre: UNCLASSIFIED_SUBGENRE,
  }
}
