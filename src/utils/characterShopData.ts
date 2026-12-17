import { SHOP_CATALOG, getCatalogItemById } from '../data/shopCatalog';
import { CharacterCustomization, SpellerProfile } from '../types/spelling';

export const DEFAULT_CUSTOMIZATION: CharacterCustomization = {
  characterId: 'char_student',
  backgroundId: 'bg_peach_cream',
  frameId: 'frame_none',
};

export const DEFAULT_OWNED_ITEMS: string[] = SHOP_CATALOG.filter(
  (item) => item.isDefault || item.price === 0
).map((item) => item.id);

const LEGACY_ID_MAP: Record<string, string> = {
  'char:bee': 'char_student',
  'char:wizard_girl': 'char_wizard',
  'char:detective_boy': 'char_detective',
  'bgAura:meadow': 'bg_peach_cream',
  'bgAura:sparkle_gold': 'bg_mint_meadow',
  'bgAura:starry_bee': 'bg_starry_night',
};

export function getOwnedItems(profile?: Partial<SpellerProfile> | null): string[] {
  const base = new Set<string>(DEFAULT_OWNED_ITEMS);
  if (profile && Array.isArray(profile.ownedItems)) {
    for (const rawId of profile.ownedItems) {
      if (typeof rawId === 'string' && rawId.length > 0) {
        const mapped = LEGACY_ID_MAP[rawId] || rawId;
        if (getCatalogItemById(mapped)) {
          base.add(mapped);
        }
      }
    }
  }
  return Array.from(base);
}

export function normalizeCustomization(
  raw?: Partial<CharacterCustomization> & Record<string, any> | null
): CharacterCustomization {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_CUSTOMIZATION };
  }

  let charId = raw.characterId;
  if (!charId && raw.baseCharacter) {
    if (raw.baseCharacter === 'wizard_girl') charId = 'char_wizard';
    else if (raw.baseCharacter === 'detective_boy') charId = 'char_detective';
    else charId = 'char_student';
  }

  let bgId = raw.backgroundId;
  if (!bgId && raw.bgAura) {
    if (raw.bgAura === 'starry_bee') bgId = 'bg_starry_night';
    else if (raw.bgAura === 'sparkle_gold') bgId = 'bg_mint_meadow';
    else bgId = 'bg_peach_cream';
  }

  const frameId = raw.frameId;

  const validChar = getCatalogItemById(charId)?.category === 'characters' ? charId! : DEFAULT_CUSTOMIZATION.characterId;
  const validBg = getCatalogItemById(bgId)?.category === 'backgrounds' ? bgId! : DEFAULT_CUSTOMIZATION.backgroundId;
  const validFrame = getCatalogItemById(frameId)?.category === 'frames' ? frameId! : DEFAULT_CUSTOMIZATION.frameId;

  return {
    characterId: validChar,
    backgroundId: validBg,
    frameId: validFrame,
  };
}

export function getSpendableHoney(profile?: Partial<SpellerProfile> | null): number {
  if (!profile) return 0;
  const total = typeof profile.honeyPoints === 'number' ? profile.honeyPoints : 0;
  const spent = typeof profile.spentHoney === 'number' ? profile.spentHoney : 0;
  return Math.max(0, total - spent);
}

export function normalizeProfileCustomization(profile: SpellerProfile): SpellerProfile {
  return {
    ...profile,
    spentHoney: typeof profile.spentHoney === 'number' && profile.spentHoney >= 0 ? profile.spentHoney : 0,
    ownedItems: getOwnedItems(profile),
    customization: normalizeCustomization(profile.customization),
  };
}
