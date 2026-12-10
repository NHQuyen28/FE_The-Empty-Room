export interface CameraLore {
  logId: string
  title: string
  recordedDate: string
  clearanceLevel: string
  content: string[]
  environmentWarning?: string
  survivorNote?: string
}

export interface CameraFeed {
  id: string
  name: string
  location: string
  status: string
  description: string
  placeholderNote: string
  imageUrl?: string
  lore: CameraLore
}

export interface GameCharacter {
  id: string
  name: string
  codename: string
  role: string
  status: string
  threatLevel: string
  affiliation: string
  avatarPlaceholder: string
  avatarUrl?: string
  quote: string
  summary: string
  dossier: string[]
  keyTraits: string[]
  signatureItem?: string
}

export interface GameIntroSummary {
  title: string
  subtitle: string
  paragraphs: string[]
  highlights: {
    label: string
    value: string
  }[]
  loreSummary: string
}

export interface GameIntroGameplay {
  title: string
  subtitle: string
  lead: string
  pillars: {
    title: string
    desc: string
    tag: string
  }[]
  mechanicsNotes: string[]
}

export interface GameOverviewData {
  tagline: string
  intro: GameIntroSummary
  gameplay: GameIntroGameplay
}

export interface GameplayScreen {
  id: string
  title: string
  tag: string
  description: string
  placeholder: string
  imageUrl?: string
}

export interface GameplayPillar {
  title: string
  desc: string
}

export interface AnomalyImageSlide {
  title: string
  placeholder: string
  imageUrl?: string
}

export interface AnomalyDossier {
  id: string
  title: string
  categoryTag: string
  classification: string
  description: string
  directive: string
  imageTitle: string
  imagePlaceholder: string
  imageUrl?: string
  images?: AnomalyImageSlide[]
  themeColor: 'yellow' | 'rec'
}

export interface SystemSpec {
  os: string
  cpu: string
  ram: string
  gpu: string
  directx: string
  extra: string
  extraLabel: string
}

