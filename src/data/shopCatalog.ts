import { ImageSourcePropType } from 'react-native';

export type ShopCatalogCategory = 'characters' | 'backgrounds' | 'frames';
export type ItemRarity = 'Common' | 'Rare' | 'Epic' | 'Legendary';

export interface ShopCatalogItem {
  id: string;
  name: string;
  category: ShopCatalogCategory;
  price: number;
  rarity: ItemRarity;
  /**
   * Drop a 512x512 PNG into assets/shop/ and point `require('../../assets/shop/...')` here.
   * When undefined, AvatarDisplay renders a clean placeholder style using fallbackEmoji / colors.
   */
  imageSource?: ImageSourcePropType;
  description: string;
  isDefault?: boolean;
  // Visual fallback properties when PNG is not yet supplied
  fallbackEmoji?: string;
  bgColor?: string;
  bgAccentColor?: string;
  frameColor?: string;
  frameBadge?: string;
}

export const SHOP_CATALOG_TABS: { key: ShopCatalogCategory; label: string }[] = [
  { key: 'characters', label: 'Characters' },
  { key: 'backgrounds', label: 'Backgrounds' },
  { key: 'frames', label: 'Frames' },
];

export const SHOP_CATALOG: ShopCatalogItem[] = [
  // ========================
  // 1. CHARACTERS
  // ========================
  {
    id: 'char_student',
    name: 'Default Learner',
    category: 'characters',
    price: 0,
    rarity: 'Common',
    imageSource: require('../../assets/shop/char_default_learner.png'),
    fallbackEmoji: '🐝',
    description: 'The cheerful BeeReady learner ready to master every spelling list!',
    isDefault: true,
  },
  {
    id: 'char_wizard',
    name: 'Spelling Wizard',
    category: 'characters',
    price: 300,
    rarity: 'Rare',
    imageSource: require('../../assets/shop/char_spelling_wizard.png'),
    fallbackEmoji: '🧙',
    description: 'Casts spelling magic to conquer tricky roots and silent letters.',
  },
  {
    id: 'char_wizard_girl',
    name: 'Little Witch',
    category: 'characters',
    price: 350,
    rarity: 'Rare',
    imageSource: require('../assets/character/char_wizard_girl.png'),
    fallbackEmoji: '🧙‍♀️',
    description: 'A magical girl with braided ginger hair who casts spells on tricky words!',
  },
  {
    id: 'char_detective',
    name: 'Word Detective',
    category: 'characters',
    price: 450,
    rarity: 'Rare',
    imageSource: require('../../assets/shop/char_word_detective.png'),
    fallbackEmoji: '🕵️‍♀️',
    description: 'Investigates word origins and clues with sharp focus.',
  },
  {
    id: 'char_scholar',
    name: 'Word Scholar',
    category: 'characters',
    price: 550,
    rarity: 'Epic',
    imageSource: require('../../assets/shop/char_word_scholar.png'),
    fallbackEmoji: '🧑‍🎓',
    description: 'Studies classic vocabulary with precision and a golden pencil.',
  },
  {
    id: 'char_astronaut',
    name: 'Astro Speller',
    category: 'characters',
    price: 700,
    rarity: 'Epic',
    imageSource: require('../../assets/shop/char_astro_speller.png'),
    fallbackEmoji: '🧑‍🚀',
    description: 'Explores the outer galaxy of advanced Spelling Bee vocabulary!',
  },
  {
    id: 'char_king_bee',
    name: 'Spelling Queen',
    category: 'characters',
    price: 1000,
    rarity: 'Legendary',
    imageSource: require('../../assets/shop/char_spelling_queen.png'),
    fallbackEmoji: '👑',
    description: 'The Grand Champion crowned in royal honeycomb gold.',
  },

  // ========================
  // 2. BACKGROUNDS
  // ========================
  {
    id: 'bg_peach_cream',
    name: 'Soft Peach',
    category: 'backgrounds',
    price: 0,
    rarity: 'Common',
    imageSource: undefined,
    bgColor: '#FFF7ED',
    bgAccentColor: '#FFEDD5',
    fallbackEmoji: '🍑',
    description: 'Warm, eye-friendly peach cream studio backdrop.',
    isDefault: true,
  },
  {
    id: 'bg_sky_breeze',
    name: 'Sky Breeze',
    category: 'backgrounds',
    price: 150,
    rarity: 'Common',
    imageSource: undefined,
    bgColor: '#F0F9FF',
    bgAccentColor: '#BAE6FD',
    fallbackEmoji: '☁️',
    description: 'Crisp blue sky backdrop for calm, clear thinking.',
  },
  {
    id: 'bg_mint_meadow',
    name: 'Mint Meadow',
    category: 'backgrounds',
    price: 250,
    rarity: 'Rare',
    imageSource: undefined,
    bgColor: '#ECFDF5',
    bgAccentColor: '#A7F3D0',
    fallbackEmoji: '🌿',
    description: 'Fresh mint garden meadow where honeybees gather nectar.',
  },
  {
    id: 'bg_lavender_dream',
    name: 'Lavender',
    category: 'backgrounds',
    price: 400,
    rarity: 'Epic',
    imageSource: undefined,
    bgColor: '#F5F3FF',
    bgAccentColor: '#DDD6FE',
    fallbackEmoji: '🔮',
    description: 'Dreamy soft lavender aura for creative word wizards.',
  },
  {
    id: 'bg_starry_night',
    name: 'Starry Night',
    category: 'backgrounds',
    price: 650,
    rarity: 'Legendary',
    imageSource: undefined,
    bgColor: '#1E293B',
    bgAccentColor: '#334155',
    fallbackEmoji: '🌌',
    description: 'Deep twilight sky sparkling with distant stars.',
  },

  // ========================
  // 3. FRAMES
  // ========================
  {
    id: 'frame_none',
    name: 'Soft Peach',
    category: 'frames',
    price: 0,
    rarity: 'Common',
    imageSource: undefined,
    frameColor: '#FDE6CD',
    fallbackEmoji: '▫️',
    description: 'Clean minimal border with a soft peach edge.',
    isDefault: true,
  },
  {
    id: 'frame_honey_gold',
    name: 'Honeycomb',
    category: 'frames',
    price: 200,
    rarity: 'Common',
    imageSource: undefined,
    frameColor: '#F59E0B',
    frameBadge: '🍯',
    fallbackEmoji: '🟨',
    description: 'Warm amber border adorned with golden honeycomb hexagons.',
  },
  {
    id: 'frame_emerald',
    name: 'Botanical Mint',
    category: 'frames',
    price: 350,
    rarity: 'Rare',
    imageSource: undefined,
    frameColor: '#10B981',
    frameBadge: '🍀',
    fallbackEmoji: '🟩',
    description: 'Crisp mint-emerald frame accented with botanical leaves.',
  },
  {
    id: 'frame_royal_violet',
    name: 'Starry Navy',
    category: 'frames',
    price: 500,
    rarity: 'Epic',
    imageSource: undefined,
    frameColor: '#312E81',
    frameBadge: '✨',
    fallbackEmoji: '🌌',
    description: 'Deep twilight navy frame sparkling with golden stars.',
  },
  {
    id: 'frame_champion',
    name: 'Champion',
    category: 'frames',
    price: 900,
    rarity: 'Legendary',
    imageSource: undefined,
    frameColor: '#D97706',
    frameBadge: '👑',
    fallbackEmoji: '🏆',
    description: 'Prestigious Spelling Bee Champion golden crown frame!',
  },
];

export function getCatalogItemById(id?: string): ShopCatalogItem | undefined {
  if (!id) return undefined;
  return SHOP_CATALOG.find((item) => item.id === id);
}

export function getCatalogByCategory(category: ShopCatalogCategory): ShopCatalogItem[] {
  return SHOP_CATALOG.filter((item) => item.category === category);
}
