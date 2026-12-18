import React, { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  SHOP_CATALOG_TABS,
  ShopCatalogCategory,
  ShopCatalogItem,
  getCatalogByCategory,
} from '../data/shopCatalog';
import { theme } from '../theme/theme';
import { CharacterCustomization, SpellerProfile } from '../types/spelling';
import {
  getOwnedItems,
  getSpendableHoney,
  normalizeCustomization,
} from '../utils/characterShopData';
import { playCorrectSound, triggerHaptic } from '../utils/speechUtils';
import { AdBanner } from './AdBanner';
import { AvatarDisplay } from './AvatarDisplay';
import { ShopBackgrounds } from './ShopBackgrounds';
import { ShopFrames } from './ShopFrames';

interface CharacterWardrobeModalProps {
  visible: boolean;
  profile: SpellerProfile;
  onClose: () => void;
  onSaveCustomization: (payload: {
    spentHoney: number;
    ownedItems: string[];
    customization: CharacterCustomization;
  }) => Promise<void>;
}

const RARITY_COLORS: Record<string, { bg: string; text: string }> = {
  Common: { bg: '#F5F5F4', text: '#78716C' },
  Rare: { bg: '#E0F2FE', text: '#0369A1' },
  Epic: { bg: '#F3E8FF', text: '#7E22CE' },
  Legendary: { bg: '#FEF3C7', text: '#B45309' },
};

export const CharacterWardrobeModal: React.FC<CharacterWardrobeModalProps> = ({
  visible,
  profile,
  onClose,
  onSaveCustomization,
}) => {
  const [activeCategory, setActiveCategory] = useState<ShopCatalogCategory>('characters');
  const [selectedItem, setSelectedItem] = useState<ShopCatalogItem | null>(null);
  const [saving, setSaving] = useState(false);

  const ownedItems = useMemo(() => getOwnedItems(profile), [profile]);
  const equippedCustomization = useMemo(
    () => normalizeCustomization(profile.customization),
    [profile.customization]
  );
  const spendableHoney = getSpendableHoney(profile);

  const categoryItems = useMemo(
    () => getCatalogByCategory(activeCategory),
    [activeCategory]
  );

  // Merge currently equipped layers with any active Try-on preview item
  const previewCustomization = useMemo<CharacterCustomization>(() => {
    if (!selectedItem) return equippedCustomization;
    return {
      characterId:
        selectedItem.category === 'characters'
          ? selectedItem.id
          : equippedCustomization.characterId,
      backgroundId:
        selectedItem.category === 'backgrounds'
          ? selectedItem.id
          : equippedCustomization.backgroundId,
      frameId:
        selectedItem.category === 'frames'
          ? selectedItem.id
          : equippedCustomization.frameId,
    };
  }, [equippedCustomization, selectedItem]);

  const isEquipped = (item: ShopCatalogItem): boolean => {
    if (item.category === 'characters') return equippedCustomization.characterId === item.id;
    if (item.category === 'backgrounds') return equippedCustomization.backgroundId === item.id;
    return equippedCustomization.frameId === item.id;
  };

  const isOwned = (item: ShopCatalogItem): boolean => {
    return Boolean(item.isDefault || item.price === 0 || ownedItems.includes(item.id));
  };

  const activeShowcaseItem = useMemo(() => {
    if (selectedItem) return selectedItem;
    const equippedId =
      activeCategory === 'characters'
        ? equippedCustomization.characterId
        : activeCategory === 'backgrounds'
        ? equippedCustomization.backgroundId
        : equippedCustomization.frameId;
    return categoryItems.find((i) => i.id === equippedId) || categoryItems[0];
  }, [selectedItem, activeCategory, equippedCustomization, categoryItems]);

  const handleEquip = async (item: ShopCatalogItem) => {
    if (saving || isEquipped(item)) return;
    setSaving(true);
    try {
      const nextCust: CharacterCustomization = {
        ...equippedCustomization,
        ...(item.category === 'characters' ? { characterId: item.id } : {}),
        ...(item.category === 'backgrounds' ? { backgroundId: item.id } : {}),
        ...(item.category === 'frames' ? { frameId: item.id } : {}),
      };

      await onSaveCustomization({
        spentHoney: profile.spentHoney || 0,
        ownedItems,
        customization: nextCust,
      });
      triggerHaptic('light');
      setSelectedItem(item);
    } finally {
      setSaving(false);
    }
  };

  const handleBuy = async (item: ShopCatalogItem) => {
    if (saving) return;
    if (spendableHoney < item.price) {
      const msg = `Need ${item.price - spendableHoney} more 🍯 Honey! Practice words to earn more.`;
      if (Platform.OS === 'web') {
        window.alert(msg);
      } else {
        Alert.alert('Not Enough Honey', msg);
      }
      return;
    }

    setSaving(true);
    try {
      const nextOwned = Array.from(new Set([...ownedItems, item.id]));
      const nextSpent = (profile.spentHoney || 0) + item.price;
      const nextCust: CharacterCustomization = {
        ...equippedCustomization,
        ...(item.category === 'characters' ? { characterId: item.id } : {}),
        ...(item.category === 'backgrounds' ? { backgroundId: item.id } : {}),
        ...(item.category === 'frames' ? { frameId: item.id } : {}),
      };

      await onSaveCustomization({
        spentHoney: nextSpent,
        ownedItems: nextOwned,
        customization: nextCust,
      });

      triggerHaptic('success');
      playCorrectSound();
      setSelectedItem(item);
    } finally {
      setSaving(false);
    }
  };

  const renderCardPreview = (item: ShopCatalogItem) => {
    if (item.category === 'characters') {
      return item.imageSource ? (
        <Image source={item.imageSource} style={styles.gridCharThumb} resizeMode="contain" />
      ) : (
        <Text style={styles.gridFallbackEmoji}>{item.fallbackEmoji || '🐝'}</Text>
      );
    }
    if (item.category === 'backgrounds') {
      return (
        <View style={styles.svgThumbBox}>
          <ShopBackgrounds backgroundId={item.id} />
        </View>
      );
    }
    return (
      <View style={styles.svgFrameThumbBox}>
        <ShopFrames frameId={item.id} />
      </View>
    );
  };

  const showcaseOwned = activeShowcaseItem ? isOwned(activeShowcaseItem) : true;
  const showcaseEquipped = activeShowcaseItem ? isEquipped(activeShowcaseItem) : true;
  const canAffordShowcase = activeShowcaseItem ? spendableHoney >= activeShowcaseItem.price : true;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.safeArea}>
        {/* TOP FIXED STAGE (~42% height) */}
        <View style={styles.topStageSection}>
          <View style={styles.topStageInner}>
            {/* Header Row with Title, Honey Pill, and Close */}
            <View style={styles.headerRow}>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={onClose}
              accessibilityLabel="Close shop"
            >
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>

            <Text style={styles.headerTitle}>Character Shop</Text>

            <View style={styles.honeyPill}>
              <Text style={styles.honeyPillText}>🍯 {spendableHoney}</Text>
            </View>
          </View>

          {/* Center 3-Layer AvatarDisplay (size: 160) */}
          <View style={styles.avatarStageWrap}>
            <AvatarDisplay
              characterId={previewCustomization.characterId}
              backgroundId={previewCustomization.backgroundId}
              frameId={previewCustomization.frameId}
              size={156}
            />
          </View>

          {/* Dynamic Preview Info & Action Bar */}
          {activeShowcaseItem && (
            <View style={styles.previewActionBar}>
              <View style={styles.previewInfoCol}>
                <View style={styles.previewNameRow}>
                  <Text style={styles.previewItemName} numberOfLines={1}>
                    {activeShowcaseItem.name}
                  </Text>
                  <View
                    style={[
                      styles.rarityPill,
                      {
                        backgroundColor:
                          RARITY_COLORS[activeShowcaseItem.rarity]?.bg || '#F5F5F4',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.rarityText,
                        {
                          color:
                            RARITY_COLORS[activeShowcaseItem.rarity]?.text || '#78716C',
                        },
                      ]}
                    >
                      {activeShowcaseItem.rarity}
                    </Text>
                  </View>
                </View>
                <Text style={styles.previewItemDesc} numberOfLines={1}>
                  {activeShowcaseItem.description}
                </Text>
              </View>

              {showcaseEquipped ? (
                <View style={styles.ctaEquippedBtn}>
                  <Text style={styles.ctaEquippedText}>Equipped ✓</Text>
                </View>
              ) : showcaseOwned ? (
                <TouchableOpacity
                  style={styles.ctaEquipBtn}
                  onPress={() => handleEquip(activeShowcaseItem)}
                  disabled={saving}
                  activeOpacity={0.85}
                >
                  <Text style={styles.ctaEquipText}>Equip</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={[
                    styles.ctaBuyBtn,
                    !canAffordShowcase && styles.ctaBuyBtnDisabled,
                  ]}
                  onPress={() => handleBuy(activeShowcaseItem)}
                  disabled={saving}
                  activeOpacity={0.85}
                >
                  <Text style={styles.ctaBuyText}>
                    Buy ({activeShowcaseItem.price} 🍯)
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}
          </View>
        </View>

        {/* BOTTOM SCROLLABLE AREA (~58% height) */}
        <View style={styles.bottomCatalogSection}>
          <View style={styles.bottomCatalogInner}>
          {/* 3 Pill Tabs: Characters, Backgrounds, Frames */}
          <View style={styles.pillTabsRow}>
            {SHOP_CATALOG_TABS.map((tab) => {
              const active = tab.key === activeCategory;
              return (
                <TouchableOpacity
                  key={tab.key}
                  style={[styles.pillTab, active && styles.pillTabActive]}
                  onPress={() => {
                    setActiveCategory(tab.key);
                    setSelectedItem(null);
                  }}
                  activeOpacity={0.85}
                >
                  <Text style={[styles.pillTabText, active && styles.pillTabTextActive]}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* 3-Column Card Grid */}
          <ScrollView
            style={styles.gridScroll}
            contentContainerStyle={styles.gridContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.gridWrap}>
              {categoryItems.map((item) => {
                const owned = isOwned(item);
                const equipped = isEquipped(item);
                const isSelected = activeShowcaseItem?.id === item.id;

                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[
                      styles.gridCard,
                      equipped && styles.gridCardEquipped,
                      isSelected && !equipped && styles.gridCardSelected,
                    ]}
                    onPress={() => setSelectedItem(item)}
                    activeOpacity={0.85}
                  >
                    {/* Top Status Badge */}
                    {equipped ? (
                      <View style={styles.cardCheckBadge}>
                        <Text style={styles.cardCheckText}>✓</Text>
                      </View>
                    ) : !owned ? (
                      <View style={styles.cardLockBadge}>
                        <Text style={styles.cardLockText}>🔒</Text>
                      </View>
                    ) : null}

                    {/* Visual Thumbnail */}
                    <View style={styles.cardVisualBox}>{renderCardPreview(item)}</View>

                    {/* Name */}
                    <Text style={styles.cardItemName} numberOfLines={1}>
                      {item.name}
                    </Text>

                    {/* Bottom Status Pill */}
                    {equipped ? (
                      <Text style={styles.cardStatusEquipped}>Equipped</Text>
                    ) : owned ? (
                      <Text style={styles.cardStatusOwned}>Owned</Text>
                    ) : (
                      <Text style={styles.cardStatusPrice}>🍯 {item.price}</Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
          </View>
        </View>

        {/* Sticky Bottom Google AdMob Banner */}
        <AdBanner variant="sticky" />
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  topStageSection: {
    flex: 0.44,
    minHeight: 290,
    backgroundColor: theme.colors.headerBg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    alignItems: 'center',
  },
  topStageInner: {
    flex: 1,
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    justifyContent: 'space-between',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    color: theme.colors.headerText,
    fontSize: 16,
    fontWeight: '800',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.headerText,
  },
  honeyPill: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.cta,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  honeyPillText: {
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.chipText,
  },
  avatarStageWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
  },
  previewActionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
    ...theme.shadows.card,
  },
  previewInfoCol: {
    flex: 1,
    minWidth: 0,
  },
  previewNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  previewItemName: {
    fontSize: 15,
    fontWeight: '800',
    color: theme.colors.headerText,
    flexShrink: 1,
  },
  rarityPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  rarityText: {
    fontSize: 10,
    fontWeight: '800',
  },
  previewItemDesc: {
    fontSize: 11.5,
    color: theme.colors.textSecondary,
    fontWeight: '500',
  },
  ctaBuyBtn: {
    backgroundColor: theme.colors.cta,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: theme.radius.sm,
    flexShrink: 0,
    ...theme.shadows.cta,
  },
  ctaBuyBtnDisabled: {
    backgroundColor: theme.colors.textMuted,
  },
  ctaBuyText: {
    color: theme.colors.ctaText,
    fontSize: 13,
    fontWeight: '800',
  },
  ctaEquipBtn: {
    backgroundColor: theme.colors.headerText,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: theme.radius.sm,
    flexShrink: 0,
  },
  ctaEquipText: {
    color: theme.colors.brandText,
    fontSize: 13,
    fontWeight: '800',
  },
  ctaEquippedBtn: {
    backgroundColor: theme.colors.successSoft,
    borderWidth: 1,
    borderColor: theme.colors.successBorder,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: theme.radius.sm,
    flexShrink: 0,
  },
  ctaEquippedText: {
    color: theme.colors.successText,
    fontSize: 13,
    fontWeight: '800',
  },
  bottomCatalogSection: {
    flex: 0.56,
    backgroundColor: theme.colors.background,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  bottomCatalogInner: {
    flex: 1,
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },
  pillTabsRow: {
    flexDirection: 'row',
    paddingTop: 14,
    paddingBottom: 10,
    gap: 8,
  },
  pillTab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
  },
  pillTabActive: {
    backgroundColor: theme.colors.cta,
    borderColor: theme.colors.cta,
  },
  pillTabText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: theme.colors.textSecondary,
  },
  pillTabTextActive: {
    color: theme.colors.ctaText,
    fontWeight: '800',
  },
  gridScroll: {
    flex: 1,
  },
  gridContent: {
    paddingBottom: 24,
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  gridCard: {
    width: '31.2%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 10,
    alignItems: 'center',
    position: 'relative',
    ...theme.shadows.card,
  },
  gridCardEquipped: {
    borderWidth: 2,
    borderColor: theme.colors.cta,
    backgroundColor: theme.colors.ctaSoft,
  },
  gridCardSelected: {
    borderWidth: 2,
    borderColor: theme.colors.headerText,
  },
  cardCheckBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: theme.colors.cta,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 4,
  },
  cardCheckText: {
    color: theme.colors.ctaText,
    fontSize: 11,
    fontWeight: '900',
  },
  cardLockBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    zIndex: 4,
  },
  cardLockText: {
    fontSize: 12,
  },
  cardVisualBox: {
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    marginBottom: 8,
  },
  gridCharThumb: {
    width: 56,
    height: 56,
  },
  gridFallbackEmoji: {
    fontSize: 38,
  },
  svgThumbBox: {
    width: 54,
    height: 54,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  svgFrameThumbBox: {
    width: 54,
    height: 54,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: theme.colors.surfaceMuted,
  },
  cardItemName: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    textAlign: 'center',
    marginBottom: 4,
  },
  cardStatusEquipped: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.ctaDark,
  },
  cardStatusOwned: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.success,
  },
  cardStatusPrice: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.chipText,
  },
});
