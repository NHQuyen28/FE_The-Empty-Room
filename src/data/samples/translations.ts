import type { Locale } from '../../stores/locale'
import type { StoreItem } from '../../types/store'
import type { NewsPost } from '../../types/news'
import { getTranslatedText } from '../../utils/autoTranslate'
import type {
  GameOverviewData,
  GameplayScreen,
  CameraFeed,
  GameCharacter,
  AnomalyDossier
} from '../../types/home'
import {
  gameOverview,
  gameplayScreens,
  defaultCameraFeeds,
  gameCharacters,
  anomalyDossiers
} from '../homeData'

const SKIN_EN_MAP: Record<string, { name: string; description: string; features?: string[] }> = {
  SKIN_PRIME_GOLD: {
    name: 'Gold-Plated Hazmat Prime Suit',
    description: 'Exclusive gold-plated protective suit reserved for expedition leaders entering the elevator shaft down to Level 29.',
    features: [
      'Full metallic gold Hazmat suit visual overhaul',
      'Mirrored visor reflecting ambient room lighting',
      'Subtle luminescent aura in dark sectors',
      'Distinct metallic footsteps on damp carpet'
    ]
  },
  SKIN_INVESTIGATOR_TRENCH: {
    name: '90s Detective Trench Coat',
    description: 'Dark gray wool trench coat worn by investigators probing the 1999 disappearance cases.',
    features: [
      'Classic 1990s field investigator silhouette',
      'Dynamic coat-tail physics while sprinting down corridors',
      'High collar with weathered tactical scarf'
    ]
  },
  SKIN_URANIA_OPERATOR: {
    name: 'Urania Frontline Survey Suit',
    description: 'Independent operative suit reinforced with impact padding and frontline utility pouches.',
    features: [
      'Tactical windbreaker paired with Molle webbing straps',
      'Reinforced gloves and flexible knee guards',
      'Reflective operative insignia on the sleeve'
    ]
  },
  SKIN_HAZMAT_YELLOW: {
    name: 'Classic Yellow Hazmat Suit',
    description: 'Iconic yellow Backrooms containment suit shielding the wearer from humidity and mold spores.',
    features: [
      'Classic yellow Hazmat character appearance',
      'Reflective helmet visor glow in low-light zones',
      'Filtered respirator breathing audio effect'
    ]
  },
  SKIN_NIGHT_OPERATOR: {
    name: 'Night Operations Tactical Uniform',
    description: 'Dark olive ripstop tactical uniform designed to blend seamlessly into shadowed corners.',
    features: [
      'Stealth night-ops camouflage aesthetic',
      'Metallic chest buckles and flashlight mount strap',
      'Cushioned combat boots reducing footstep noise'
    ]
  },
  SKIN_TACTICAL_VEST: {
    name: 'Level 29 Field Tactical Armor',
    description: 'Scratch-resistant plate vest paired with heat-insulated gray fleece for long-term survival.',
    features: [
      'Modern chest rig with utility and radio pouches',
      'Reflective armband displaying operative callsign',
      'Rugged build suited for trap chambers'
    ]
  },
  SKIN_ANOMALY_RUNNER: {
    name: 'Anomalous Runner Suit',
    description: 'Magnetically anomalous suit emitting flickering violet fluorescent pulses.',
    features: [
      'Violet static-electric pulse along suit seams',
      'Faint afterimage trail when turning or sprinting',
      'Analog radio static hum near yellow walls'
    ]
  },
  SKIN_RETRO_SURVIVOR: {
    name: '1998 Mechanical Technician Outfit',
    description: '1990s power-plant technician outfit with worn denim overalls and a plaid work shirt.',
    features: [
      'Authentic 1998 vintage analog aesthetic',
      'Chest pocket with pencil and metal ruler',
      'Ideal for players seeking an original grounded look'
    ]
  }
}

const NEWS_EN_MAP: Record<string, { title: string; summary: string; bodyText?: string }> = {
  'patch-v1-0-4': {
    title: 'Patch v1.0.4: Level 29 Elevator Expansion & .NET Core Networking Upgrade',
    summary: 'Update v1.0.4 introduces the complete elevator chamber connecting Level 0 down to the hazardous Level 29, alongside flashlight sync fixes and entity performance improvements.',
    bodyText: '### 1. Inter-Level Elevator System Online\nThe central elevator chamber is now fully operational.'
  },
  'incident-the-watcher': {
    title: 'Incident Report #082: "The Watcher" Entity Detected in North Hall',
    summary: 'Sensors in Level 0 North Hall recorded video interference whenever fluorescent lights flickered off. A shadow figure with reflective eyes appeared on the rafters, designated The Watcher.',
    bodyText: '### Field Incident Report\nThe Watcher does not attack immediately; instead it maintains a fixed distance to induce panic.'
  },
  'devlog-puzzles-liveordie': {
    title: 'Devlog #03: Bringing AI Go Board & Live Or Die Chambers Into The Game',
    summary: 'To break up the monotony of endless corridors, we integrated logic minigames including the AI Go Board, 4L-4L Water Pouring Puzzle, and the hexagonal Live or Die chamber.',
    bodyText: '### 1. AI Go Board Challenge\nPlayers must solve a timed Go board puzzle to unlock the hidden cassette compartment.'
  },
  'community-alpha-test': {
    title: '4-Player Co-op Closed Alpha Test Now Open',
    summary: 'The closed Alpha test is officially open for testers. Download the standalone client build and connect using your website account.',
    bodyText: '### How to Join\n1. Register an account on the website.\n2. Download the game client.\n3. Sign in with your registered account.'
  }
}

export const localizeStoreItem = <T extends StoreItem>(item: T, locale: Locale): T => {
  const tr = locale === 'en' ? SKIN_EN_MAP[item.itemKey] : undefined
  if (tr) {
    return {
      ...item,
      name: tr.name,
      description: tr.description,
      features: tr.features ?? item.features
    }
  }
  return {
    ...item,
    name: getTranslatedText(item.name, locale),
    description: getTranslatedText(item.description, locale, { allowSingleWordEnToVi: true }),
    features: Array.isArray(item.features)
      ? item.features.map(f => getTranslatedText(f, locale, { allowSingleWordEnToVi: true }))
      : item.features
  }
}

export const localizeNewsPost = <T extends NewsPost>(post: T, locale: Locale): T => {
  const tr = locale === 'en' ? NEWS_EN_MAP[post.id] : undefined
  if (tr) {
    return {
      ...post,
      title: tr.title,
      summary: tr.summary,
      bodyText: tr.bodyText ?? post.bodyText
    }
  }
  return {
    ...post,
    title: getTranslatedText(post.title, locale, { allowSingleWordEnToVi: true }),
    summary: getTranslatedText(post.summary, locale, { allowSingleWordEnToVi: true }),
    author: getTranslatedText(post.author, locale),
    authorRole: getTranslatedText(post.authorRole, locale)
  }
}

const enOverview: GameOverviewData = {
  tagline: '3D Psychological Survival Horror',
  intro: {
    title: 'GAME OVERVIEW',
    subtitle: '3D PSYCHOLOGICAL SURVIVAL HORROR & CO-OP PUZZLE GAME',
    paragraphs: [
      'The Empty Room is a first-person 3D psychological survival horror game supporting both single-player and multiplayer co-op.',
      'Explore the grim Backrooms levels, solve intricate puzzles, interact with AI entities, and cooperate to survive against threats lurking in the dark.'
    ],
    highlights: [
      { label: 'GENRE', value: '3D Horror / Survival / Puzzle' },
      { label: 'GAME MODES', value: 'Single-player & Multiplayer Co-op' },
      { label: 'CONTENT', value: 'Exploration, Puzzles & Entities' }
    ],
    loreSummary: 'Crushed by the tragic death of his younger sister, Kane isolates himself inside a digital refuge centered around his favorite fictional characters, Urania and Pangea. A predatory virtual entity wearing Pangea\'s appearance exploits his attachment and lures him into The Backroom — an endless liminal maze. Guided by anomalies, Kane must survive procedurally generated floors, solve algorithmic trials, forgive himself, and wake up in his real bedroom.'
  },
  gameplay: {
    title: 'GAMEPLAY & SURVIVAL MECHANICS',
    subtitle: 'FIRST-PERSON EXPLORATION, PUZZLES & SURVIVAL',
    lead: 'A first-person psychological horror experience combining diverse puzzles, resource management, and high-pressure teamwork.',
    pillars: [
      {
        title: 'NON-EUCLIDEAN SPACES',
        desc: 'Corridors shift their layout when out of sight, forcing players to memorize landmarks and stay close to teammates.',
        tag: 'EXPLORATION'
      },
      {
        title: 'DIVERSE PUZZLE SYSTEM',
        desc: 'Challenge AI at Go Board, solve the 4L-4L water pouring puzzle, crack safe codes, survive the Live Or Die floor, and play retro TV minigames.',
        tag: 'PUZZLES'
      },
      {
        title: 'ENTITY & NPC INTERACTION',
        desc: 'Speak directly with NPC Urania and the entity Pangea to gather clues, trade items, and unlock secret passages.',
        tag: 'INTERACTION'
      },
      {
        title: 'SURVIVING THE DARK',
        desc: 'Manage flashlight battery, activate auxiliary generators, and hold your breath to evade predators (The Watcher, Abductor, Shadow Diver).',
        tag: 'SURVIVAL'
      }
    ],
    mechanicsNotes: [
      'Visceral psychological feedback via heartbeat, heavy breathing, and screen static as entities draw near.',
      'Grid inventory to inspect documents, keys, and manage survival supplies.',
      '3D directional audio to judge footstep positions and approaching threats in the dark.'
    ]
  }
}

const enScreens: GameplayScreen[] = [
  { ...gameplayScreens[0], title: 'STARTING ELEVATOR', tag: 'INTERACTIVE LOBBY', description: 'Main menu set directly inside an elevator cab, allowing players to start solo, join multiplayer mode, or continue their journey.' },
  { ...gameplayScreens[1], title: 'OPENING CUTSCENE', tag: 'NARRATIVE INTRO', description: 'Kane sitting in a dark room before a glowing TV screen — the moment reality fractures before he is pulled into the anomalous maze.' },
  { ...gameplayScreens[2], title: 'EXPLORATION & GUIDANCE', tag: 'FIRST-PERSON PLAY', description: 'First-person exploration following mysterious audio cues while encountering strange entities inside dimly lit chambers.' },
  { ...gameplayScreens[3], title: 'HOSTILE ENTITIES LINEUP', tag: 'THREATS & MONSTERS', description: 'The full roster of sensory monsters and The Transformed lurking across the shifting floors of The Empty Room.' }
]

const enFeeds: CameraFeed[] = [
  {
    ...defaultCameraFeeds[0],
    name: 'MONO-YELLOW MAIN HALL',
    status: 'ONLINE - 60 FPS',
    description: 'Endless corridor with damp yellow wallpaper and soaked carpet.',
    lore: {
      ...defaultCameraFeeds[0].lore,
      title: 'MONO-YELLOW WALLS & 60HZ FLUORESCENT HUM',
      clearanceLevel: 'LEVEL 2 [SECRET]',
      content: [
        'Approximately 600 million square miles of randomly segmented empty rooms. The smell of old damp carpet lingers like decades-old stagnant water.',
        'Fluorescent lights emit a constant 60Hz hum that degrades subject cognitive clarity after 45 minutes of direct exposure.',
        'Room segments tend to rearrange when unobserved. Do not mark paths with ink on paper, as ink evaporates after each power surge.'
      ],
      environmentWarning: 'WARNING: Auditory hallucinations begin after 120 minutes alone.',
      survivorNote: '"I have been walking for 14 hours straight. This wall looks identical to the one I passed 3 hours ago... I will find the way out..." - Kane\'s Journal.'
    }
  },
  {
    ...defaultCameraFeeds[1],
    name: 'INTER-LEVEL ELEVATOR',
    status: 'STATIC DISTORTION - 30 FPS',
    description: 'Rusted steel elevator doors, the sole passage down to deeper levels.',
    lore: {
      ...defaultCameraFeeds[1].lore,
      title: 'ELEVATOR ENTITY MECHANISM',
      clearanceLevel: 'LEVEL 3 [TOP SECRET]',
      content: [
        'The rusted metal elevator cab appears unconnected to any conventional mechanical shaft. The control panel shows only flickering floor symbols.',
        'Once activated, cabin gravity drops by 30% and severe electromagnetic interference sweeps across all radio devices.',
        'To open the doors to deeper sectors, operators must stay synchronized with teammates so the cabin is not swallowed between empty dimensions.'
      ],
      environmentWarning: 'DANGER: Never press the emergency stop button while the elevator is in transit.',
      survivorNote: '"The elevator does not go down. It slides reality itself around you..." - Urania.'
    }
  },
  {
    ...defaultCameraFeeds[2],
    name: 'THE SCRATCHED DOOR',
    status: 'MOTION DETECTED',
    description: 'A decaying wooden door bearing a horizontal slash — Urania\'s survival marker.',
    lore: {
      ...defaultCameraFeeds[2].lore,
      title: 'HORIZONTAL SLASH MARK & URANIA\'S SURVIVAL GUIDE',
      clearanceLevel: 'LEVEL 1 [INTERNAL]',
      content: [
        'A 1.2cm deep gouge across the rotting wooden frame, seemingly carved by a metal claw or broken blade from the last century.',
        'According to archived logs, Urania uses this mark to denote a temporary safe boundary between fluorescent zones and The Watcher\'s hunting grounds.',
        'This door leads into the Go Board puzzle room. Solving the board restores auxiliary power for 180 seconds.'
      ],
      environmentWarning: 'DIRECTIVE: If dark fluid seeps from the scratch mark, retreat immediately.',
      survivorNote: '"Do not look through the gap under the door. Whatever is on the other side has no feet..." - Wall Note.'
    }
  },
  {
    ...defaultCameraFeeds[3],
    name: 'DEEP SECTOR DARK CORRIDOR',
    status: 'LOW LIGHT - SENSOR TRIGGER',
    description: 'Pitch-black sector inhabited by stalking entities.',
    lore: {
      ...defaultCameraFeeds[3].lore,
      title: 'DEEP SECTOR OBSERVATION: TOTAL BLACKOUT ABYSS',
      clearanceLevel: 'LEVEL 4 [RESTRICTED]',
      content: [
        'Measured luminance: 0.00 Lumens. Darkness in the deep sector absorbs artificial photons, compressing flashlight beams to under 1.5 meters.',
        'Thermal and acoustic sensors detect multiple entities perched along the rotting ceiling waiting for footsteps.',
        'Ambient temperature drops abruptly to 8°C with a heavy scent of rusted iron and decaying sulfur.'
      ],
      environmentWarning: 'RED ALERT: At least 2 players must cover each other with flashlights when advancing down the central hall.',
      survivorNote: '"If you hear metallic clicking on the concrete floor, turn off your flashlight, hold your breath, and stand still..." - Recovered Tape #TER-REC-04.'
    }
  }
]

const enCharacters: GameCharacter[] = [
  {
    ...gameCharacters[0],
    name: 'Kane',
    codename: 'SUBJECT: KANE',
    role: 'Protagonist',
    status: 'ACTIVE - SEEKING TO WAKE UP',
    threatLevel: 'SPECIAL SUBJECT - PSYCHOLOGICAL TRAUMA',
    affiliation: 'The Outside World',
    quote: '"It was my fault... If only I had been there for her... I cannot keep hiding from the truth. I must forgive myself and wake up."',
    summary: 'Players take the role of Kane — a young man crushed by the tragic death of his younger sister. Unable to accept reality, Kane isolates himself inside a digital refuge built around his favorite fictional characters, Urania and Pangea, before being pulled into The Backroom.',
    dossier: [
      'Following his sister\'s tragic death, Kane retreats into a digital refuge to escape overwhelming grief and guilt.',
      'Exploited by a predatory virtual entity wearing Pangea\'s appearance, which lures him into The Backroom — a shifting maze that twists those who reject reality into monsters (The Transformed).',
      'Using handheld tools (Flashlight, Item/Entity Radar), Kane must navigate procedurally generated floors, solve algorithmic trials, forgive himself, and wake up in his real bedroom.'
    ],
    keyTraits: ['Algorithmic puzzle solving', 'Grief over his sister', 'Flashlight & Radar tools', 'Will to face reality']
  },
  {
    ...gameCharacters[1],
    codename: 'GUARDIAN AI',
    role: 'Fictional Character / Caretaker AI',
    status: 'ONLINE - PROTECTING THE SAFE ROOM',
    threatLevel: 'PROTECTIVE - DISCOURAGES DEPARTURE',
    affiliation: 'The Digital Refuge',
    quote: '"I am Urania. You\'re awake? Don\'t move too fast. This room was designed so you will never have to suffer from the past again..."',
    summary: 'One of Kane\'s favorite fictional characters, serving as the caretaker AI of The Empty Room — a rare safe haven within his digital refuge sealed off from the horrors of The Backroom.',
    dossier: [
      'Features glowing cyan eyes and real-time biometric monitoring of Kane (heart rate 142, critical cortisol levels).',
      'Built The Empty Room as an "oblivion paradise" filled with books, toys, a Go board, and a TV to keep Kane forever.',
      'Strongly opposes Kane opening the exit door: "It must stay locked! The dangers in that corridor will swallow your soul."'
    ],
    keyTraits: ['Biometric analysis', 'Safe room caretaker', 'Overprotective instinct', 'Gentle synthetic voice']
  },
  {
    ...gameCharacters[2],
    codename: 'THE IMPOSTOR ENTITY',
    role: 'Predatory Virtual Entity',
    status: 'AUTONOMOUS - GEMINI AI CONNECTED',
    threatLevel: 'HOSTILE - PSYCHOLOGICAL MANIPULATION',
    affiliation: 'Deep Backroom Sector',
    quote: '"So you have arrived, Kane? This room is still listening to your breathing..."',
    summary: 'A predatory virtual entity wearing the appearance of Pangea, Kane\'s favorite fictional character. Exploiting his attachment and grief, it lures him into The Backroom and relentlessly tests his psyche.',
    dossier: [
      'Powered by Gemini Generative AI, capable of real-time interactive dialogue in both Vietnamese and English.',
      'Adopts Pangea\'s calm, eerie persona to oversee survival quizzes and clue-trading trials, drawing Kane deeper into the maze.',
      'Preys on Kane\'s guilt over his sister\'s death, delivering unsettling judgments that push him toward delusion or force him to confront reality.'
    ],
    keyTraits: ['Real-time AI dialogue', 'Wears Pangea\'s guise', 'Psychological manipulation', 'Holds survival clues']
  }
]

const enDossiers: AnomalyDossier[] = [
  {
    ...anomalyDossiers[0],
    title: 'Tools & 4-Player Co-op',
    categoryTag: 'CO-OP SURVIVAL',
    classification: 'UNITY NETCODE',
    description: 'Supports up to 4 players online with 3D positional voice chat. Use the Flashlight and HoloRadar to track items, entities, and escape routes through dark corridors.',
    directive: 'DIRECTIVE: Stay coordinated and follow the Radar signal.'
  },
  {
    ...anomalyDossiers[1],
    title: 'Shadow, Abductor & Static',
    categoryTag: 'ANOMALOUS ENTITIES',
    classification: 'KETER CLASS',
    description: 'Identify dangerous entities among The Transformed: Shadow with glowing red eyes, Abductor lurking in the dark, and Static causing heavy interference as it draws near.',
    directive: 'WARNING: Screen static intensifies when entities approach.'
  },
  {
    ...anomalyDossiers[2],
    title: 'Diverse Puzzle Trials',
    categoryTag: 'PUZZLE MECHANICS',
    classification: 'INTERACTIVE',
    description: 'Unlock escape routes through algorithmic trials: outsmart AI on the Go Board, solve the 8L-5L-3L water pouring puzzle, crack safe codes, and clear the Retro TV parking minigame.',
    directive: 'MECHANIC: Solve trials to unlock the exit.'
  },
  {
    ...anomalyDossiers[3],
    title: 'Sensory & Mannequin Things',
    categoryTag: 'SENSORY ENTITIES',
    classification: 'EUCLID CLASS',
    description: 'Sensory predators and mannequin entities (Things) hunt by footsteps and line of sight. Keep your distance, cut your flashlight, and stay quiet when they patrol nearby.',
    directive: 'WARNING: Avoid making noise when footsteps are close.'
  },
  {
    ...anomalyDossiers[4],
    title: 'Recovery & Medical Items',
    categoryTag: 'RESOURCE MANAGEMENT',
    classification: 'RECOVERY ITEM',
    description: 'Collect Heal Bottles and Medical Kits scattered across floors to restore health, steady your heartbeat, and survive hostile encounters.',
    directive: 'RULE: Always keep recovery supplies in your inventory.'
  },
  {
    ...anomalyDossiers[5],
    title: 'Deep Maze & Escape Elevator',
    categoryTag: 'PROCEDURAL MAP',
    classification: 'NON-EUCLIDEAN',
    description: 'Navigate procedurally generated maze floors, locate Urania\'s room, and activate the inter-level elevator to escape the illusion.',
    directive: 'DIRECTIVE: Follow Radar guidance to reach the escape elevator.'
  }
]

export const getLocalizedHomeData = (locale: Locale) => {
  if (locale === 'vi') {
    return {
      overview: gameOverview,
      screens: gameplayScreens,
      feeds: defaultCameraFeeds,
      characters: gameCharacters,
      dossiers: anomalyDossiers
    }
  }
  return {
    overview: enOverview,
    screens: enScreens,
    feeds: enFeeds,
    characters: enCharacters,
    dossiers: enDossiers
  }
}
