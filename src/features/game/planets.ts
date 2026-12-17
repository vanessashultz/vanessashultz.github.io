import {
  education,
  formatMonth,
  formatPeriod,
  leadership,
  profile,
  skills,
  work,
  type Experience,
  type StoryBeat,
} from '@/content'

/** Models built by `scripts/blender/build_models.py`, one per kind of outpost. */
export type Landmark =
  | 'bubble'
  | 'controller'
  | 'house'
  | 'paw'
  | 'mountain'
  | 'cap'
  | 'note'
  | 'laptop'
  | 'flower'
  | 'heart'
  | 'card'
  | 'truck'
  | 'kiosk'
  | 'martini'
  | 'mic'
  | 'crystal'

/** The longer read behind an outpost, shown on demand. */
export type OutpostDetails =
  { kind: 'experience'; experience: Experience } | { kind: 'story'; beat: StoryBeat }

export interface Outpost {
  id: string
  landmark: Landmark
  /** Short name for the beacon tag. */
  label: string
  /** The hologram's headline. */
  title: string
  /** Who, where, when. */
  meta: string
  /** Each line rises out of the projector as its own hologram. */
  lines: readonly string[]
  /** Show `lines` as compact chips (a tool list) rather than sentences. */
  chips?: boolean
  details?: OutpostDetails
}

export type SurfaceKind = 'ocean' | 'ice' | 'city' | 'aurora' | 'crystal'

export interface PlanetSpec {
  id: string
  /** Shown above the planet on arrival. */
  name: string
  designation: string
  tagline: string
  /** UI accent for this world. */
  accent: string
  radius: number
  surface: {
    kind: SurfaceKind
    /** Low ground / sea, mid ground, high ground. */
    colors: readonly [string, string, string]
    atmosphere: string
    /** Night-side lights, glowing veins or aurora, depending on `kind`. */
    glow: string
  }
  rings?: { inner: number; outer: number; color: string; tilt: number }
  moons: readonly { size: number; distance: number; color: string; speed: number }[]
  outposts: readonly Outpost[]
}

const story = (id: string) => {
  const beat = profile.story.find((b) => b.id === id)
  if (!beat) throw new Error(`Missing story beat "${id}"`)
  return beat
}

const STORY_LANDMARKS: Record<string, Landmark> = {
  origin: 'bubble',
  play: 'controller',
  craft: 'house',
  home: 'paw',
  heights: 'mountain',
}

const EXPERIENCE_LANDMARKS: Record<string, Landmark> = {
  freelance: 'flower',
  cerner: 'heart',
  c2fo: 'card',
  tallgrass: 'truck',
  dimensional: 'kiosk',
  kcwit: 'martini',
  kcdc: 'mic',
}

const DEGREE_LANDMARKS: Record<string, Landmark> = {
  'speech-pathology': 'cap',
  'vocal-performance': 'note',
  'software-engineering': 'laptop',
}

function storyOutpost(beat: StoryBeat): Outpost {
  return {
    id: beat.id,
    landmark: STORY_LANDMARKS[beat.id] ?? 'bubble',
    label: beat.title,
    title: beat.hook,
    meta: beat.title,
    lines: beat.keyPoints,
    details: { kind: 'story', beat: story(beat.id) },
  }
}

function experienceOutpost(experience: Experience): Outpost {
  return {
    id: experience.id,
    landmark: EXPERIENCE_LANDMARKS[experience.id] ?? 'kiosk',
    label: experience.shortTitle ?? experience.organization,
    title: experience.hook,
    meta: `${experience.title} · ${experience.organization} · ${formatPeriod(experience.period)}`,
    lines: experience.keyPoints,
    details: { kind: 'experience', experience },
  }
}

/** The voyage, in order: five small worlds, each a chapter of her story. */
export const planets: readonly PlanetSpec[] = [
  {
    id: 'about',
    name: 'About me',
    designation: 'VS-1 · Home world',
    tagline: 'Who I am when the laptop closes.',
    accent: '#2fd4d0',
    radius: 9,
    surface: {
      kind: 'ocean',
      colors: ['#0b4a5e', '#3fbfa4', '#e8d9b0'],
      atmosphere: '#5fe8e0',
      glow: '#ffffff',
    },
    moons: [{ size: 1.1, distance: 20.0, color: '#c9c2e6', speed: 0.05 }],
    outposts: profile.story.map(storyOutpost),
  },
  {
    id: 'education',
    name: 'Education',
    designation: 'VS-2 · Academy',
    tagline: 'Three credentials, two very different fields.',
    accent: '#b8a4ff',
    radius: 7.5,
    surface: {
      kind: 'ice',
      colors: ['#4b3f8f', '#9d8ee8', '#eef0ff'],
      atmosphere: '#b8a4ff',
      glow: '#8ff5ff',
    },
    rings: { inner: 1.45, outer: 2.1, color: '#d8ccff', tilt: 0.42 },
    moons: [],
    outposts: education.map((degree) => ({
      id: degree.id,
      landmark: DEGREE_LANDMARKS[degree.id] ?? 'cap',
      label: degree.credential.replace(/^B\.S\. in /, ''),
      title: degree.hook,
      meta: `${degree.credential} · ${degree.school} · ${formatMonth(degree.earned)}`,
      lines: degree.keyPoints,
    })),
  },
  {
    id: 'work',
    name: 'Work',
    designation: 'VS-3 · Industry',
    tagline: 'Six years of shipping, from freelance to kiosks.',
    accent: '#ff2e88',
    radius: 11,
    surface: {
      kind: 'city',
      colors: ['#1a0f2e', '#7a2357', '#e0507f'],
      atmosphere: '#ff5ca8',
      glow: '#ffd28a',
    },
    moons: [
      { size: 0.8, distance: 21.0, color: '#ffb0d0', speed: 0.08 },
      { size: 0.55, distance: 27.5, color: '#9a8fb8', speed: -0.05 },
    ],
    outposts: work.map(experienceOutpost),
  },
  {
    id: 'leadership',
    name: 'Leadership & speaking',
    designation: 'VS-4 · Assembly',
    tagline: 'Teaching, presenting and lifting others up.',
    accent: '#b84dff',
    radius: 8,
    surface: {
      kind: 'aurora',
      colors: ['#1d0b3a', '#5a2a9a', '#c58cff'],
      atmosphere: '#c26bff',
      glow: '#5ff5c8',
    },
    rings: { inner: 1.6, outer: 2.6, color: '#f0b8ff', tilt: -0.3 },
    moons: [{ size: 0.65, distance: 24.0, color: '#7fe8d8', speed: 0.06 }],
    outposts: leadership.map(experienceOutpost),
  },
  {
    id: 'tech',
    name: 'Tech stack',
    designation: 'VS-5 · Forge',
    tagline: 'Every crystal is a toolkit. Fly through to light it up.',
    accent: '#5ff5e0',
    radius: 8.5,
    surface: {
      kind: 'crystal',
      colors: ['#0c0a1c', '#232046', '#3a3570'],
      atmosphere: '#3fe0d8',
      glow: '#5ff5e0',
    },
    moons: [
      { size: 0.45, distance: 17.0, color: '#5ff5e0', speed: 0.12 },
      { size: 0.35, distance: 20.0, color: '#ff8ac0', speed: -0.09 },
      { size: 0.3, distance: 23.0, color: '#c49bff', speed: 0.07 },
    ],
    outposts: skills.map((group) => ({
      id: `skills-${group.id}`,
      landmark: 'crystal',
      label: group.name,
      title: group.hook,
      meta: group.name,
      lines: group.skills,
      chips: true,
    })),
  },
]

export const totalOutposts = planets.reduce((sum, planet) => sum + planet.outposts.length, 0)

export const planetOf = (outpostId: string) =>
  planets.find((planet) => planet.outposts.some((outpost) => outpost.id === outpostId))
