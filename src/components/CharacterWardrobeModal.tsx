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
  CharacterCustomization,
  ShopCategory,
  ShopItem,
  SpellerProfile,
} from '../types/spelling';
import { SHOP_ITEM_THUMBNAILS } from '../utils/characterAssets';
import {
  DEFAULT_CUSTOMIZATION,
  MASTER_PREVIEW_CUSTOMIZATION,
  SHOP_CATEGORIES,
  SHOP_ITEMS,
  getOwnedItems,
  getSpendableHoney,
  normalizeCustomization,
} from '../utils/characterShopData';
import { playCorrectSound, triggerHaptic } from '../utils/speechUtils';
import { AdBanner } from './AdBanner';
import { CharacterAvatar } from './CharacterAvatar';
import { theme } from '../theme/theme';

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

function applyItemToCustomization(
  base: CharacterCustomization,
  item: ShopItem
): CharacterCustomization {
  const next = { ...base };
  switch (item.category) {
    case 'character':
      next.baseCharacter = item.slotValue as CharacterCustomization['baseCharacter'];
      break;
    case 'hat':
      next.hat = item.slotValue as CharacterCustomization['hat'];
      break;
    case 'eyewear':
      next.eyewear = item.slotValue as CharacterCustomization['eyewear'];
      break;
    case 'outfit':
      next.outfit = item.slotValue as CharacterCustomization['outfit'];
      break;
    case 'prop':
      next.prop = item.slotValue as CharacterCustomization['prop'];
      break;
    case 'bgAura':
      next.bgAura = item.slotValue as CharacterCustomization['bgAura'];
      break;
  }
  return next;
}

function isItemEquipped(cfg: CharacterCustomization, item: ShopItem): boolean {
  switch (item.category) {
    case 'character':
      return cfg.baseCharacter === item.slotValue;
    case 'hat':
      return cfg.hat === item.slotValue;
    case 'eyewear':
      return cfg.eyewear === item.slotValue;
    case 'outfit':
      return cfg.outfit === item.slotValue;
    case 'prop':
      return cfg.prop === item.slotValue;
    case 'bgAura':
      return cfg.bgAura === item.slotValue;
  }
}

export const CharacterWardrobeModal: React.FC<CharacterWardrobeModalProps> = ({
  visible,
  profile,
  onClose,
  onSaveCustomization,
}) => {
  const [activeCategory, setActiveCategory] = useState<ShopCategory>('hat');
  const [masterPreviewOn, setMasterPreviewOn] = useState(false);
  const [previewItem, setPreviewItem] = useState<ShopItem | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const equippedCustomization = useMemo(
    () => normalizeCustomization(profile.customization || DEFAULT_CUSTOMIZATION),
    [profile.customization]
  );

  const ownedItems = useMemo(() => getOwnedItems(profile), [profile]);
  const spendableHoney = getSpendableHoney(profile);

  const displayCustomization = useMemo(() => {
    if (masterPreviewOn) {
      return MASTER_PREVIEW_CUSTOMIZATION;
    }
    if (previewItem) {
      return applyItemToCustomization(equippedCustomization, previewItem);
    }
    return equippedCustomization;
  }, [masterPreviewOn, previewItem, equippedCustomization]);

  const categoryItems = useMemo(
    () => SHOP_ITEMS.filter((item) => item.category === activeCategory),
    [activeCategory]
  );

  const handlePreview = (item: ShopItem) => {
    setMasterPreviewOn(false);
    triggerHaptic('light');
    if (previewItem?.id === item.id) {
      setPreviewItem(null);
      setStatusNotice(null);
      return;
    }
    setPreviewItem(item);
    const canAfford = spendableHoney >= item.price;
    if (canAfford) {
      setStatusNotice(`👀 Previewing "${item.nameEn}"! Tap "Unlock" to purchase.`);
    } else {
      const diff = item.price - spendableHoney;
      setStatusNotice(`👀 Previewing "${item.nameEn}"! Need ${diff} more 🍯 to unlock.`);
    }
  };

  const handleEquip = async (item: ShopItem) => {
    if (busy) return;
    setMasterPreviewOn(false);
    setPreviewItem(null);
    setStatusNotice(`Equipped "${item.nameEn}"!`);
    setBusy(true);
    try {
      triggerHaptic('light');
      const nextCustom = applyItemToCustomization(equippedCustomization, item);
      await onSaveCustomization({
        spentHoney: profile.spentHoney || 0,
        ownedItems,
        customization: nextCustom,
      });
    } finally {
      setBusy(false);
    }
  };

  const executePurchase = async (item: ShopItem) => {
    setMasterPreviewOn(false);
    setPreviewItem(null);
    setBusy(true);
    try {
      await triggerHaptic('success');
      await playCorrectSound();
      const nextOwned = Array.from(new Set([...ownedItems, item.id]));
      const nextSpent = (profile.spentHoney || 0) + item.price;
      const nextCustom = applyItemToCustomization(equippedCustomization, item);
      await onSaveCustomization({
        spentHoney: nextSpent,
        ownedItems: nextOwned,
        customization: nextCustom,
      });
      setStatusNotice(`🎉 Unlocked & equipped "${item.nameEn}"!`);
    } finally {
      setBusy(false);
    }
  };

  const handleUnlock = (item: ShopItem) => {
    if (busy) return;
    const canAfford = spendableHoney >= item.price;
    if (!canAfford) {
      triggerHaptic('error');
      setMasterPreviewOn(false);
      setPreviewItem(item);
      const diff = item.price - spendableHoney;
      setStatusNotice(`You need ${diff} more 🍯 to unlock "${item.nameEn}".`);
      return;
    }

    const confirmMsg = `Spend ${item.price} 🍯 to unlock "${item.nameEn}"?`;
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(confirmMsg)) {
        executePurchase(item);
      }
    } else {
      Alert.alert(
        'Unlock Item',
        confirmMsg,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: `Unlock (${item.price} 🍯)`,
            style: 'default',
            onPress: () => executePurchase(item),
          },
        ]
      );
    }
  };

  const handleClose = () => {
    setMasterPreviewOn(false);
    setPreviewItem(null);
    setStatusNotice(null);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={handleClose}>
      <SafeAreaView style={styles.safeArea}>
        {/* Top Modal Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerTitle}>✨ Bee Wardrobe & Shop</Text>
            <Text style={styles.headerSub}>
              Rank XP: {profile.honeyPoints} 🍯 • Shopping never lowers your Rank!
            </Text>
          </View>
          <View style={styles.headerRight}>
            <View style={styles.honeyPill}>
              <Text style={styles.honeyPillIcon}>🍯</Text>
              <Text style={styles.honeyPillText}>{spendableHoney}</Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={handleClose} activeOpacity={0.8}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Live Character Stage */}
        <View style={styles.stageCard}>
          <CharacterAvatar customization={displayCustomization} size={172} showBackdrop={true} />

          <View style={styles.stageControlsRow}>
            {previewItem && !ownedItems.includes(previewItem.id) ? (
              <>
                <TouchableOpacity
                  style={[
                    styles.stageUnlockBtn,
                    spendableHoney < previewItem.price && styles.stageUnlockBtnDisabled,
                  ]}
                  onPress={() => handleUnlock(previewItem)}
                  activeOpacity={0.85}
                >
                  <Text style={styles.stageUnlockBtnText}>
                    {spendableHoney >= previewItem.price
                      ? `🍯 Unlock (${previewItem.price} 🍯)`
                      : `🔒 Need ${previewItem.price - spendableHoney} more 🍯`}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.resetPreviewBtn}
                  onPress={() => {
                    setPreviewItem(null);
                    setStatusNotice(null);
                  }}
                  activeOpacity={0.85}
                >
                  <Text style={styles.resetPreviewText}>Reset</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <TouchableOpacity
                  style={[
                    styles.masterPreviewBtn,
                    masterPreviewOn && styles.masterPreviewBtnActive,
                  ]}
                  onPress={() => {
                    triggerHaptic('light');
                    setPreviewItem(null);
                    setMasterPreviewOn((prev) => {
                      const next = !prev;
                      setStatusNotice(
                        next ? '👑 Previewing Master Bee set!' : null
                      );
                      return next;
                    });
                  }}
                  activeOpacity={0.85}
                >
                  <Text
                    style={[
                      styles.masterPreviewBtnText,
                      masterPreviewOn && styles.masterPreviewBtnTextActive,
                    ]}
                  >
                    {masterPreviewOn ? '↩ Back to My Bee' : '👑 Preview Master Bee'}
                  </Text>
                </TouchableOpacity>

                {masterPreviewOn && (
                  <TouchableOpacity
                    style={styles.resetPreviewBtn}
                    onPress={() => {
                      setMasterPreviewOn(false);
                      setPreviewItem(null);
                      setStatusNotice(null);
                    }}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.resetPreviewText}>Reset Preview</Text>
                  </TouchableOpacity>
                )}
              </>
            )}
          </View>

          {statusNotice && (
            <View style={styles.noticePill}>
              <Text style={styles.noticePillText}>{statusNotice}</Text>
            </View>
          )}
        </View>

        {/* Category Tabs */}
        <View style={styles.tabsWrap}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabsScroll}
          >
            {SHOP_CATEGORIES.map((cat) => {
              const active = activeCategory === cat.key;
              return (
                <TouchableOpacity
                  key={cat.key}
                  style={[styles.catTab, active && styles.catTabActive]}
                  onPress={() => setActiveCategory(cat.key)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.catTabIcon}>{cat.icon}</Text>
                  <Text style={[styles.catTabLabel, active && styles.catTabLabelActive]}>
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Shop Item Grid */}
        <ScrollView style={styles.gridScroll} contentContainerStyle={styles.gridContent}>
          <View style={styles.gridRow}>
            {categoryItems.map((item) => {
              const isOwned =
                item.isDefault || item.price === 0 || ownedItems.includes(item.id);
              const equipped = isItemEquipped(equippedCustomization, item);
              const isPreviewing = previewItem?.id === item.id;
              const canAfford = spendableHoney >= item.price;

              return (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.itemCard,
                    equipped && styles.itemCardEquipped,
                    isPreviewing && !equipped && styles.itemCardPreviewing,
                  ]}
                  onPress={() => {
                    if (isOwned) {
                      handleEquip(item);
                    } else {
                      handlePreview(item);
                    }
                  }}
                  activeOpacity={0.85}
                >
                  <View style={styles.itemTopRow}>
                    <View
                      style={[
                        styles.itemIconCircle,
                        { backgroundColor: `${item.accentColor}20` },
                      ]}
                    >
                      {SHOP_ITEM_THUMBNAILS[item.id] ? (
                        <Image
                          source={SHOP_ITEM_THUMBNAILS[item.id]}
                          style={styles.itemThumbnail}
                          resizeMode="contain"
                        />
                      ) : (
                        <Text style={styles.itemIconText}>{item.icon}</Text>
                      )}
                    </View>
                    {equipped ? (
                      <View style={styles.equippedTag}>
                        <Text style={styles.equippedTagText}>✓ Equipped</Text>
                      </View>
                    ) : isOwned ? (
                      <View style={styles.ownedTag}>
                        <Text style={styles.ownedTagText}>Owned</Text>
                      </View>
                    ) : (
                      <View
                        style={[
                          styles.priceTag,
                          !canAfford && styles.priceTagLocked,
                          isPreviewing && styles.priceTagPreviewing,
                        ]}
                      >
                        <Text
                          style={[
                            styles.priceTagText,
                            !canAfford && styles.priceTagTextLocked,
                          ]}
                        >
                          🍯 {item.price}
                        </Text>
                      </View>
                    )}
                  </View>

                  <Text style={styles.itemName} numberOfLines={1}>
                    {item.nameEn}
                  </Text>
                  <Text style={styles.itemDesc} numberOfLines={2}>
                    {item.description}
                  </Text>

                  {/* Action Button */}
                  {isOwned ? (
                    <TouchableOpacity
                      style={[
                        styles.actionBtn,
                        equipped ? styles.actionBtnEquipped : styles.actionBtnOwned,
                      ]}
                      onPress={() => handleEquip(item)}
                      activeOpacity={0.8}
                    >
                      <Text
                        style={[
                          styles.actionBtnText,
                          equipped ? styles.actionBtnTextEquipped : styles.actionBtnTextOwned,
                        ]}
                      >
                        {equipped ? '✓ Equipped' : 'Equip'}
                      </Text>
                    </TouchableOpacity>
                  ) : isPreviewing ? (
                    <TouchableOpacity
                      style={[
                        styles.actionBtn,
                        canAfford ? styles.actionBtnBuy : styles.actionBtnLocked,
                      ]}
                      onPress={() => handleUnlock(item)}
                      activeOpacity={0.85}
                    >
                      <Text
                        style={[
                          styles.actionBtnText,
                          canAfford ? styles.actionBtnTextBuy : styles.actionBtnTextLocked,
                        ]}
                      >
                        {canAfford ? `🍯 ${item.price} Unlock` : `🔒 Need ${item.price - spendableHoney} 🍯`}
                      </Text>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      style={[styles.actionBtn, styles.actionBtnPreview]}
                      onPress={() => handlePreview(item)}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.actionBtnText, styles.actionBtnTextPreview]}>
                        👀 Try On
                      </Text>
                    </TouchableOpacity>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>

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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.headerBg,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  headerLeft: {
    flex: 1,
    paddingRight: 10,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.headerText,
  },
  headerSub: {
    fontSize: 11,
    fontWeight: '600',
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  honeyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.cta,
    borderRadius: theme.radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 5,
    gap: 4,
  },
  honeyPillIcon: {
    fontSize: 15,
  },
  honeyPillText: {
    fontSize: 15,
    fontWeight: '800',
    color: theme.colors.chipText,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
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
  stageCard: {
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: theme.colors.ctaSoft,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.ctaSoftBorder,
  },
  stageControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  masterPreviewBtn: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1.5,
    borderColor: theme.colors.cta,
    borderRadius: theme.radius.sm,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  masterPreviewBtnActive: {
    backgroundColor: theme.colors.headerBg,
    borderColor: theme.colors.cta,
  },
  masterPreviewBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.ctaSoftText,
  },
  masterPreviewBtnTextActive: {
    color: theme.colors.headerText,
  },
  resetPreviewBtn: {
    backgroundColor: theme.colors.surfaceTint,
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
    borderRadius: theme.radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  resetPreviewText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textSecondary,
  },
  noticePill: {
    marginTop: 8,
    backgroundColor: theme.colors.headerBg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: theme.radius.sm,
  },
  noticePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.headerText,
  },
  tabsWrap: {
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  tabsScroll: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  catTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surfaceMuted,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: 5,
  },
  catTabActive: {
    backgroundColor: theme.colors.ctaSoft,
    borderColor: theme.colors.cta,
  },
  catTabIcon: {
    fontSize: 15,
  },
  catTabLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textSecondary,
  },
  catTabLabelActive: {
    color: theme.colors.ctaSoftText,
    fontWeight: '800',
  },
  gridScroll: {
    flex: 1,
  },
  gridContent: {
    padding: 14,
    paddingBottom: 30,
  },
  gridRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  itemCard: {
    width: '48%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 12,
    justifyContent: 'space-between',
    ...theme.shadows.card,
  },
  itemCardEquipped: {
    backgroundColor: theme.colors.successSoft,
    borderColor: theme.colors.success,
  },
  itemCardPreviewing: {
    backgroundColor: theme.colors.infoSoft,
    borderColor: theme.colors.info,
  },
  itemTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  itemIconCircle: {
    width: 44,
    height: 44,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
  itemThumbnail: {
    width: 34,
    height: 34,
  },
  itemIconText: {
    fontSize: 22,
  },
  equippedTag: {
    backgroundColor: theme.colors.success,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.sm,
  },
  equippedTagText: {
    color: theme.colors.brandText,
    fontSize: 11,
    fontWeight: '800',
  },
  ownedTag: {
    backgroundColor: theme.colors.infoSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.sm,
  },
  ownedTagText: {
    color: theme.colors.infoText,
    fontSize: 11,
    fontWeight: '800',
  },
  priceTag: {
    backgroundColor: theme.colors.ctaSoft,
    borderWidth: 1,
    borderColor: theme.colors.cta,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.sm,
  },
  priceTagLocked: {
    backgroundColor: theme.colors.surfaceTint,
    borderColor: theme.colors.border,
  },
  priceTagPreviewing: {
    borderColor: theme.colors.info,
    backgroundColor: theme.colors.infoSoft,
  },
  priceTagText: {
    color: theme.colors.ctaSoftText,
    fontSize: 12,
    fontWeight: '800',
  },
  priceTagTextLocked: {
    color: theme.colors.textSecondary,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.brand,
    marginBottom: 3,
  },
  itemDesc: {
    fontSize: 11,
    fontWeight: '500',
    color: theme.colors.textSecondary,
    lineHeight: 15,
    marginBottom: 10,
    minHeight: 30,
  },
  actionBtn: {
    borderRadius: theme.radius.sm,
    paddingVertical: 8,
    alignItems: 'center',
  },
  actionBtnEquipped: {
    backgroundColor: theme.colors.successSoft,
    borderWidth: 1,
    borderColor: theme.colors.successBorder,
  },
  actionBtnOwned: {
    backgroundColor: theme.colors.headerBg,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  actionBtnBuy: {
    backgroundColor: theme.colors.cta,
  },
  actionBtnLocked: {
    backgroundColor: theme.colors.surfaceTint,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  actionBtnPreview: {
    backgroundColor: theme.colors.infoSoft,
    borderWidth: 1,
    borderColor: theme.colors.infoBorder,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '800',
  },
  actionBtnTextEquipped: {
    color: theme.colors.successText,
  },
  actionBtnTextOwned: {
    color: theme.colors.headerText,
  },
  actionBtnTextBuy: {
    color: theme.colors.ctaText,
  },
  actionBtnTextLocked: {
    color: theme.colors.textSecondary,
  },
  actionBtnTextPreview: {
    color: theme.colors.infoText,
  },
  stageUnlockBtn: {
    backgroundColor: theme.colors.cta,
    borderRadius: theme.radius.sm,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  stageUnlockBtnDisabled: {
    backgroundColor: theme.colors.textMuted,
  },
  stageUnlockBtnText: {
    color: theme.colors.ctaText,
    fontSize: 12,
    fontWeight: '800',
  },
});
