export type ExperienceState =
  | 'WELCOME'
  | 'LOADING'
  | 'BLIZZARD'
  | 'SANTA_ARRIVAL'
  | 'ROOFTOP_LANDING'
  | 'CHIMNEY_ENTRY'
  | 'FIREPLACE_LANDING'
  | 'TREE_DELIVERY'
  | 'GRAND_REVEAL'
  | 'INTERACTIVE_MODE';

export type QualityTier = 'high' | 'balanced' | 'mobile';

export interface SceneChapter {
  id: ExperienceState;
  label: string;
  start: number;
  end: number;
}

export const CINEMATIC_CHAPTERS: SceneChapter[] = [
  { id: 'BLIZZARD', label: 'The Blizzard', start: 0, end: 11 },
  { id: 'SANTA_ARRIVAL', label: "Santa's Arrival", start: 11, end: 24 },
  { id: 'ROOFTOP_LANDING', label: 'Rooftop Landing', start: 24, end: 32 },
  { id: 'CHIMNEY_ENTRY', label: 'Down the Chimney', start: 32, end: 41 },
  { id: 'FIREPLACE_LANDING', label: 'By the Hearth', start: 41, end: 47 },
  { id: 'TREE_DELIVERY', label: 'Under the Tree', start: 47, end: 60 },
  { id: 'GRAND_REVEAL', label: 'The Grand Reveal', start: 60, end: 69 },
];

export const CINEMATIC_DURATION = 69;

/** Interior Living Room world offset so outdoor fog/moonlight never bleeds inside */
export const INTERIOR_OFFSET: [number, number, number] = [0, -60, 0];

/** Chimney coordinates matching both exterior rooftop and shaft */
export const CHIMNEY_POS: [number, number, number] = [4.65, 11.9, -1.8];

export interface GiftMessageData {
  id: string;
  label: string;
  wrapColor: string;
  ribbonColor: string;
  accentColor: string;
  position: [number, number, number];
  rotationY: number;
  size: [number, number, number];
  pattern: 'stripe' | 'plaid' | 'dots' | 'stars' | 'velvet';
  title: string;
  message: (name: string) => string;
  icon: 'star' | 'heart' | 'snowflake' | 'sparkles' | 'gift';
}

export const GIFT_BOXES: GiftMessageData[] = [
  {
    id: 'gift-wonder',
    label: 'Ruby Star Gift',
    wrapColor: '#8d1c28',
    ribbonColor: '#e4be6d',
    accentColor: '#f6df9e',
    position: [-2.25, 0, -0.32],
    rotationY: 0.35,
    size: [0.68, 0.56, 0.68],
    pattern: 'stars',
    title: 'The Gift of Wonder',
    message: (name) =>
      `For ${name}: May you always keep a spark of childlike wonder—finding awe in crisp winter skies, warm cocoa steam, and unexpected acts of kindness.`,
    icon: 'star',
  },
  {
    id: 'gift-warmth',
    label: 'Evergreen Plaid Gift',
    wrapColor: '#1d4935',
    ribbonColor: '#b52836',
    accentColor: '#e9c77b',
    position: [-3.95, 0, -0.25],
    rotationY: -0.45,
    size: [0.76, 0.48, 0.62],
    pattern: 'plaid',
    title: 'The Gift of Warmth',
    message: (name) =>
      `For ${name}: May your home always glow like this hearth—filled with gentle laughter, cozy blankets, and people who make every room feel safe and bright.`,
    icon: 'heart',
  },
  {
    id: 'gift-peace',
    label: 'Midnight Snow Gift',
    wrapColor: '#1d3659',
    ribbonColor: '#d9e3f2',
    accentColor: '#d7b261',
    position: [-1.52, 0, -1.35],
    rotationY: 0.72,
    size: [0.58, 0.68, 0.58],
    pattern: 'dots',
    title: 'The Gift of Peace',
    message: (name) =>
      `For ${name}: Like fresh snow hushed across a sleeping village, may the year ahead bring calm mornings, clear horizons, and quiet joy to your heart.`,
    icon: 'snowflake',
  },
  {
    id: 'gift-joy',
    label: 'Champagne Stripe Gift',
    wrapColor: '#d4b882',
    ribbonColor: '#901b27',
    accentColor: '#fff2d0',
    position: [-3.15, 0, 0.35],
    rotationY: 0.14,
    size: [0.56, 0.38, 0.78],
    pattern: 'stripe',
    title: 'The Gift of Laughter',
    message: (name) =>
      `For ${name}: May every season carry bright stories worth retelling, spontaneous smiles, and moments so good you pause just to savor them.`,
    icon: 'sparkles',
  },
  {
    id: 'gift-dreams',
    label: 'Velvet Plum Gift',
    wrapColor: '#5e2336',
    ribbonColor: '#dfb868',
    accentColor: '#f3d99d',
    position: [-4.65, 0, -1.45],
    rotationY: -0.25,
    size: [0.64, 0.6, 0.64],
    pattern: 'velvet',
    title: 'The Gift of New Dreams',
    message: (name) =>
      `For ${name}: Here is to bold hopes, small brave steps, and magical beginnings waiting right around the bend of the coming year.`,
    icon: 'gift',
  },
];

export type TreeLightMode = 'classic' | 'starlight' | 'golden';
