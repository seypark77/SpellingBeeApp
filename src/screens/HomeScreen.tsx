import React, { useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { CharacterWardrobeModal } from '../components/CharacterWardrobeModal';
import { theme } from '../theme/theme';
import {
  BadgeInfo,
  BeeLevel,
  BeeRank,
  CharacterCustomization,
  QuizCount,
  QuizOrder,
  QuizPoolFilter,
  QuizSessionConfig,
  SpellerProfile,
  WordEntry,
  WordProgress
} from '../types/spelling';
import { getSpendableHoney } from '../utils/characterShopData';
import { BADGES, BEE_RANKS, getBeeRank } from '../utils/spellingUtils';

interface HomeScreenProps {
  profile: SpellerProfile;
  allWords: WordEntry[];
  progressMap: Record<number, WordProgress>;
  onOpenProfileModal: () => void;
  onStartQuiz: (config: QuizSessionConfig) => void;
  onNavigateTab: (tab: 'home' | 'study' | 'review') => void;
  onSaveCustomization: (payload: {
    spentHoney: number;
    ownedItems: string[];
    customization: CharacterCustomization;
  }) => Promise<void>;
}

const LEVEL_CARDS: {
  level: BeeLevel;
  bees: string;
  title: string;
  grade: string;
  accentColor: string;
  pillBg: string;
  pillText: string;
}[] = [
  {
    level: 'One Bee',
    bees: '🐝',
    title: 'One Bee',
    grade: 'Beginner',
    accentColor: theme.colors.cta,
    pillBg: theme.colors.ctaSoft,
    pillText: theme.colors.ctaSoftText
  },
  {
    level: 'Two Bee',
    bees: '🐝🐝',
    title: 'Two Bee',
    grade: 'Intermediate',
    accentColor: theme.colors.brand,
    pillBg: theme.colors.surfaceTint,
    pillText: theme.colors.brand
  },
  {
    level: 'Three Bee',
    bees: '🐝🐝🐝',
    title: 'Three Bee',
    grade: 'Advanced',
    accentColor: theme.colors.brandLight,
    pillBg: theme.colors.surfaceTint,
    pillText: theme.colors.brandLight
  }
];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  profile,
  allWords,
  progressMap,
  onStartQuiz,
  onSaveCustomization
}) => {
  const [setupLevel, setSetupLevel] = useState<BeeLevel | 'All' | null>(null);
  const [selectedCount, setSelectedCount] = useState<QuizCount>(10);
  const [selectedOrder, setSelectedOrder] = useState<QuizOrder>('random');
  const [selectedOffset, setSelectedOffset] = useState<number>(0);
  const [selectedPoolFilter, setSelectedPoolFilter] = useState<QuizPoolFilter>('unmastered_only');

  // Detail popup state for Evolution Rank and Badge
  const [selectedRankDetail, setSelectedRankDetail] = useState<BeeRank | null>(null);
  const [selectedBadgeDetail, setSelectedBadgeDetail] = useState<BadgeInfo | null>(null);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);

  const spendableHoney = getSpendableHoney(profile);
  const rank = getBeeRank(profile.honeyPoints);
  const progressPercent = rank.nextHoney
    ? Math.min(
        100,
        Math.round(
          ((profile.honeyPoints - rank.minHoney) / (rank.nextHoney - rank.minHoney)) * 100
        )
      )
    : 100;

  const getLevelStats = (lvl: BeeLevel | 'All') => {
    const words = lvl === 'All' ? allWords : allWords.filter((w) => w.level === lvl);
    let mastered = 0;
    let needsReview = 0;
    for (const w of words) {
      const p = progressMap[w.id];
      if (!p) continue;
      if (p.status === 'correct' || p.status === 'mastered_review') mastered++;
      if (p.status === 'needs_review') needsReview++;
    }
    return { total: words.length, mastered, needsReview };
  };

  const activeWrongWordsCount = Object.values(progressMap).filter(
    (p) => p.status === 'needs_review'
  ).length;

  const openLevelSetup = (lvl: BeeLevel | 'All') => {
    setSetupLevel(lvl);
    setSelectedCount(10);
    setSelectedOrder('random');
    setSelectedOffset(0);
    setSelectedPoolFilter('unmastered_only');
  };

  const handleConfirmSetup = () => {
    if (!setupLevel) return;
    const cfg: QuizSessionConfig = {
      mode: 'level',
      level: setupLevel,
      count: selectedCount,
      order: selectedOrder,
      poolFilter: selectedPoolFilter,
      startOffset: selectedOrder === 'sequential' ? selectedOffset : 0
    };
    setSetupLevel(null);
    onStartQuiz(cfg);
  };

  const allStats = getLevelStats('All');
  const allPct = Math.round((allStats.mastered / Math.max(1, allStats.total)) * 100);

  return (
    <View style={styles.outerWrap}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Duolingo-Style Character Showcase & Rank Progress Card */}
      <View style={styles.heroCard}>
        <View style={styles.characterHeroRow}>
          <TouchableOpacity
            style={styles.characterStageTouchable}
            onPress={() => setWardrobeOpen(true)}
            activeOpacity={0.88}
          >
            <CharacterAvatar
              customization={profile.customization}
              size={96}
              showBackdrop={true}
            />
          </TouchableOpacity>

          <View style={styles.characterMetaCol}>
            <View style={styles.rankHeaderRow}>
              <Text style={styles.rankTitle} numberOfLines={1}>
                {rank.emoji} {rank.title}
              </Text>
              <View style={styles.rankPtsBadge}>
                <Text style={styles.rankPtsText}>
                  {rank.nextHoney ? `🍯 ${profile.honeyPoints}/${rank.nextHoney}` : '🏆 MAX'}
                </Text>
              </View>
            </View>

            <View style={styles.progressBarBg}>
              <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
            </View>

            <View style={styles.characterShopActionRow}>
              <View style={styles.spendableHoneyPill}>
                <Text style={styles.spendableHoneyLabel}>Shop Honey</Text>
                <Text style={styles.spendableHoneyValue}>🍯 {spendableHoney}</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.dressUpShopBtn}
              onPress={() => setWardrobeOpen(true)}
              activeOpacity={0.85}
            >
              <Text style={styles.dressUpShopBtnText}>✨ Dress Up & Shop</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Active Wrong Words Quick Play Card */}
      {activeWrongWordsCount > 0 && (
        <TouchableOpacity
          style={styles.reviewBanner}
          onPress={() =>
            onStartQuiz({
              mode: 'review_active',
              count: 20,
              order: 'random'
            })
          }
          activeOpacity={0.85}
        >
          <View style={styles.reviewBannerLeft}>
            <Text style={styles.reviewBannerEmoji}>🎯</Text>
            <Text style={styles.reviewBannerTitle}>
              {activeWrongWordsCount} Tricky {activeWrongWordsCount === 1 ? 'Word' : 'Words'}
            </Text>
          </View>
          <View style={styles.reviewPlayCircle}>
            <Text style={styles.reviewPlayIcon}>▶</Text>
          </View>
        </TouchableOpacity>
      )}

      {/* Compact Level Cards */}
      {LEVEL_CARDS.map((card) => {
        const stats = getLevelStats(card.level);
        const pct = Math.round((stats.mastered / stats.total) * 100);
        return (
          <TouchableOpacity
            key={card.level}
            style={styles.levelCard}
            onPress={() => openLevelSetup(card.level)}
            activeOpacity={0.85}
          >
            <View style={styles.levelCardTop}>
              <View style={styles.levelLeft}>
                <Text style={styles.levelBees}>{card.bees}</Text>
                <View style={styles.levelTitleRow}>
                  <Text style={styles.levelTitle}>{card.title}</Text>
                  <View style={[styles.gradePill, { backgroundColor: card.pillBg }]}>
                    <Text style={[styles.gradePillText, { color: card.pillText }]}>{card.grade}</Text>
                  </View>
                </View>
              </View>

              <View style={[styles.playCircleBtn, { backgroundColor: card.accentColor }]}>
                <Text style={styles.playCircleIcon}>▶</Text>
              </View>
            </View>

            <View style={styles.levelProgressSection}>
              <View style={styles.levelBarBg}>
                <View
                  style={[
                    styles.levelBarFill,
                    { width: `${pct}%`, backgroundColor: card.accentColor }
                  ]}
                />
              </View>
              <View style={styles.levelProgressLabels}>
                <Text style={styles.levelProgressText}>
                  ✅ {stats.mastered}/{stats.total}
                </Text>
                {stats.needsReview > 0 && (
                  <Text style={styles.levelNeedsReviewText}>🎯 {stats.needsReview}</Text>
                )}
              </View>
            </View>
          </TouchableOpacity>
        );
      })}

      {/* All 450 Words Card */}
      <TouchableOpacity
        style={styles.allWordsCard}
        onPress={() => openLevelSetup('All')}
        activeOpacity={0.85}
      >
        <View style={styles.levelCardTop}>
          <View style={styles.levelLeft}>
            <Text style={styles.allWordsTrophy}>🏆</Text>
            <View style={styles.levelTitleRow}>
              <Text style={styles.allWordsTitle}>All 450</Text>
              <Text style={styles.allWordsCount}>✅ {allStats.mastered}/450</Text>
            </View>
          </View>
          <View style={styles.allWordsPlayBtn}>
            <Text style={styles.allWordsPlayIcon}>▶</Text>
          </View>
        </View>
        <View style={styles.allWordsBarBg}>
          <View style={[styles.allWordsBarFill, { width: `${allPct}%` }]} />
        </View>
      </TouchableOpacity>

      {/* Bee Evolution Path (Pure Icon Strip) */}
      <View style={styles.iconSectionHeader}>
        <Text style={styles.iconSectionEmoji}>👑</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.ranksScroll}
      >
        {BEE_RANKS.map((r) => {
          const unlocked = profile.honeyPoints >= r.minHoney;
          const isCurrent = r.level === rank.level;
          return (
            <TouchableOpacity
              key={r.level}
              style={[
                styles.rankStepCard,
                unlocked && styles.rankStepUnlocked,
                isCurrent && styles.rankStepCurrent
              ]}
              onPress={() => setSelectedRankDetail(r)}
              activeOpacity={0.8}
            >
              <Text style={styles.rankStepEmoji}>{r.emoji}</Text>
              <Text style={styles.rankStepPts}>🍯 {r.minHoney}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Trophy & Badge Grid (Icon-First) */}
      <View style={styles.iconSectionHeader}>
        <Text style={styles.iconSectionEmoji}>🏅</Text>
        <Text style={styles.iconSectionCount}>
          {profile.unlockedBadges.length}/{BADGES.length}
        </Text>
      </View>

      <View style={styles.badgeGrid}>
        {BADGES.map((b) => {
          const isUnlocked = profile.unlockedBadges.includes(b.id);
          return (
            <TouchableOpacity
              key={b.id}
              style={[styles.badgeCard, isUnlocked && styles.badgeCardUnlocked]}
              onPress={() => setSelectedBadgeDetail(b)}
              activeOpacity={0.8}
            >
              <Text style={[styles.badgeEmoji, !isUnlocked && styles.badgeEmojiLocked]}>
                {b.emoji}
              </Text>
              <Text style={styles.badgeTitle} numberOfLines={1}>
                {b.title}
              </Text>
              <Text style={styles.badgeLockIcon}>{isUnlocked ? '✅' : '🔒'}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Duolingo-Style Session Setup Modal */}
      <Modal
        visible={setupLevel !== null}
        animationType="fade"
        transparent
        onRequestClose={() => setSetupLevel(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {setupLevel === 'One Bee'
                  ? '🐝 One Bee'
                  : setupLevel === 'Two Bee'
                  ? '🐝🐝 Two Bee'
                  : setupLevel === 'Three Bee'
                  ? '🐝🐝🐝 Three Bee'
                  : '🏆 All 450'}
              </Text>
              <TouchableOpacity
                onPress={() => setSetupLevel(null)}
                style={styles.closeBtn}
              >
                <Text style={styles.closeBtnText}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Pool Filter Toggle (Unmastered vs All) */}
            <View style={styles.optionRow}>
              <TouchableOpacity
                style={[
                  styles.filterTile,
                  selectedPoolFilter === 'unmastered_only' && styles.optionBtnActive
                ]}
                onPress={() => setSelectedPoolFilter('unmastered_only')}
              >
                <Text
                  style={[
                    styles.filterTileText,
                    selectedPoolFilter === 'unmastered_only' && styles.optionBtnTextActive
                  ]}
                >
                  🌱 New & Tricky Only
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.filterTile,
                  selectedPoolFilter === 'all' && styles.optionBtnActive
                ]}
                onPress={() => setSelectedPoolFilter('all')}
              >
                <Text
                  style={[
                    styles.filterTileText,
                    selectedPoolFilter === 'all' && styles.optionBtnTextActive
                  ]}
                >
                  🔄 All Words
                </Text>
              </TouchableOpacity>
            </View>

            {/* Count Selection (Big Number Tiles) */}
            <View style={styles.optionRow}>
              {([10, 20, 50, 150] as QuizCount[]).map((cnt) => (
                <TouchableOpacity
                  key={cnt}
                  style={[
                    styles.countTile,
                    selectedCount === cnt && styles.optionBtnActive
                  ]}
                  onPress={() => setSelectedCount(cnt)}
                >
                  <Text
                    style={[
                      styles.countTileNumber,
                      selectedCount === cnt && styles.optionBtnTextActive
                    ]}
                  >
                    {cnt}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Order Selection (Big Icon Toggle) */}
            <View style={styles.optionRow}>
              <TouchableOpacity
                style={[
                  styles.orderTile,
                  selectedOrder === 'random' && styles.optionBtnActive
                ]}
                onPress={() => setSelectedOrder('random')}
              >
                <Text style={styles.orderTileEmoji}>🔀</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.orderTile,
                  selectedOrder === 'sequential' && styles.optionBtnActive
                ]}
                onPress={() => setSelectedOrder('sequential')}
              >
                <Text style={styles.orderTileEmoji}>🔢</Text>
              </TouchableOpacity>
            </View>

            {selectedOrder === 'sequential' && setupLevel !== 'All' && (
              <View style={styles.optionRow}>
                {[
                  { label: '1–50', offset: 0 },
                  { label: '51–100', offset: 50 },
                  { label: '101–150', offset: 100 }
                ].map((item) => (
                  <TouchableOpacity
                    key={item.offset}
                    style={[
                      styles.rangeTile,
                      selectedOffset === item.offset && styles.optionBtnActive
                    ]}
                    onPress={() => setSelectedOffset(item.offset)}
                  >
                    <Text
                      style={[
                        styles.rangeTileText,
                        selectedOffset === item.offset && styles.optionBtnTextActive
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <TouchableOpacity style={styles.launchQuizBtn} onPress={handleConfirmSetup}>
              <Text style={styles.launchQuizBtnText}>▶ Start</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Character Wardrobe & Shop Modal */}
      <CharacterWardrobeModal
        visible={wardrobeOpen}
        profile={profile}
        onClose={() => setWardrobeOpen(false)}
        onSaveCustomization={onSaveCustomization}
      />

      {/* Rank Detail Popup Modal */}
      <Modal
        visible={selectedRankDetail !== null}
        animationType="fade"
        transparent
        onRequestClose={() => setSelectedRankDetail(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.detailPopupCard}>
            <View style={styles.detailPopupHeader}>
              <Text style={styles.detailPopupEmoji}>{selectedRankDetail?.emoji}</Text>
              <TouchableOpacity
                onPress={() => setSelectedRankDetail(null)}
                style={styles.closeBtn}
              >
                <Text style={styles.closeBtnText}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.detailPopupTitle}>
              Rank {selectedRankDetail?.level}: {selectedRankDetail?.title}
            </Text>

            <View style={styles.detailPointsPill}>
              <Text style={styles.detailPointsText}>
                🍯 Requires {selectedRankDetail?.minHoney} Honey Points
              </Text>
            </View>

            <Text style={styles.detailPopupDesc}>{selectedRankDetail?.description}</Text>

            <View style={styles.detailStatusRow}>
              {profile.honeyPoints >= (selectedRankDetail?.minHoney || 0) ? (
                <View style={[styles.detailStatusBadge, styles.statusBadgeUnlocked]}>
                  <Text style={styles.statusBadgeTextUnlocked}>✅ UNLOCKED</Text>
                </View>
              ) : (
                <View style={[styles.detailStatusBadge, styles.statusBadgeLocked]}>
                  <Text style={styles.statusBadgeTextLocked}>
                    🔒 Need {(selectedRankDetail?.minHoney || 0) - profile.honeyPoints} more 🍯
                  </Text>
                </View>
              )}
            </View>

            <TouchableOpacity
              style={styles.detailDoneBtn}
              onPress={() => setSelectedRankDetail(null)}
            >
              <Text style={styles.detailDoneBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Badge Detail Popup Modal */}
      <Modal
        visible={selectedBadgeDetail !== null}
        animationType="fade"
        transparent
        onRequestClose={() => setSelectedBadgeDetail(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.detailPopupCard}>
            <View style={styles.detailPopupHeader}>
              <Text style={styles.detailPopupEmoji}>{selectedBadgeDetail?.emoji}</Text>
              <TouchableOpacity
                onPress={() => setSelectedBadgeDetail(null)}
                style={styles.closeBtn}
              >
                <Text style={styles.closeBtnText}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.detailPopupTitle}>{selectedBadgeDetail?.title}</Text>

            <Text style={styles.detailPopupDesc}>{selectedBadgeDetail?.description}</Text>

            <View style={styles.detailStatusRow}>
              {selectedBadgeDetail && profile.unlockedBadges.includes(selectedBadgeDetail.id) ? (
                <View style={[styles.detailStatusBadge, styles.statusBadgeUnlocked]}>
                  <Text style={styles.statusBadgeTextUnlocked}>✅ UNLOCKED</Text>
                </View>
              ) : (
                <View style={[styles.detailStatusBadge, styles.statusBadgeLocked]}>
                  <Text style={styles.statusBadgeTextLocked}>🔒 LOCKED</Text>
                </View>
              )}
            </View>

            <TouchableOpacity
              style={styles.detailDoneBtn}
              onPress={() => setSelectedBadgeDetail(null)}
            >
              <Text style={styles.detailDoneBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  outerWrap: {
    flex: 1,
    backgroundColor: theme.colors.background
  },
  container: {
    flex: 1,
    backgroundColor: theme.colors.background
  },
  content: {
    padding: 18,
    paddingBottom: 28,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center'
  },
  stickyAdBar: {
    backgroundColor: theme.colors.surfaceMuted,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingVertical: 8,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center'
  },
  stickyAdInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: theme.colors.borderStrong,
    borderRadius: theme.radius.sm,
    paddingVertical: 8,
    paddingHorizontal: 14,
    maxWidth: 680,
    width: '100%',
    gap: 10
  },
  adBadgePill: {
    backgroundColor: theme.colors.border,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6
  },
  adBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: theme.colors.textSecondary,
    letterSpacing: 0.8
  },
  stickyAdTextCol: {
    alignItems: 'flex-start'
  },
  stickyAdTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textPrimary
  },
  stickyAdSub: {
    fontSize: 10,
    fontWeight: '600',
    color: theme.colors.textMuted
  },
  heroCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card
  },
  rankBox: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  rankIconBox: {
    width: 60,
    height: 60,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.ctaSoft,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    borderWidth: 1,
    borderColor: theme.colors.ctaSoftBorder
  },
  rankBigEmoji: {
    fontSize: 34
  },
  rankInfo: {
    flex: 1
  },
  rankHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    flexWrap: 'wrap',
    gap: 4
  },
  rankTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: theme.colors.brand,
    flexShrink: 1
  },
  rankPtsText: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.ctaSoftText
  },
  rankPtsBadge: {
    backgroundColor: theme.colors.ctaSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.ctaSoftBorder,
    flexShrink: 0
  },
  progressBarBg: {
    height: 10,
    backgroundColor: theme.colors.surfaceTint,
    borderRadius: theme.radius.pill,
    overflow: 'hidden'
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: theme.colors.cta,
    borderRadius: theme.radius.pill
  },
  reviewBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.errorSoft,
    borderWidth: 1,
    borderColor: theme.colors.errorBorder,
    borderRadius: theme.radius.lg,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 12,
    ...theme.shadows.card
  },
  reviewBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1
  },
  reviewBannerEmoji: {
    fontSize: 24
  },
  reviewBannerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.errorText
  },
  reviewPlayCircle: {
    width: 36,
    height: 36,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.error,
    justifyContent: 'center',
    alignItems: 'center'
  },
  reviewPlayIcon: {
    color: theme.colors.brandText,
    fontSize: 14,
    fontWeight: '800'
  },
  levelCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card
  },
  levelCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10
  },
  levelLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1
  },
  levelTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap'
  },
  levelBees: {
    fontSize: 22
  },
  levelTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.brand
  },
  gradePill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: theme.radius.pill
  },
  gradePillText: {
    fontSize: 11,
    fontWeight: '800'
  },
  playCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: theme.radius.sm,
    justifyContent: 'center',
    alignItems: 'center'
  },
  playCircleIcon: {
    color: theme.colors.brandText,
    fontSize: 15,
    fontWeight: '800'
  },
  levelProgressSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  levelBarBg: {
    flex: 1,
    height: 8,
    backgroundColor: theme.colors.surfaceTint,
    borderRadius: theme.radius.pill,
    overflow: 'hidden'
  },
  levelBarFill: {
    height: '100%',
    borderRadius: theme.radius.pill
  },
  levelProgressLabels: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  levelProgressText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: theme.colors.textPrimary
  },
  levelNeedsReviewText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: theme.colors.error
  },
  allWordsCard: {
    backgroundColor: theme.colors.headerBg,
    borderRadius: theme.radius.lg,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card
  },
  allWordsTrophy: {
    fontSize: 24
  },
  allWordsTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.headerText
  },
  allWordsCount: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.chipText
  },
  allWordsPlayBtn: {
    width: 38,
    height: 38,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.cta,
    justifyContent: 'center',
    alignItems: 'center'
  },
  allWordsPlayIcon: {
    fontSize: 15,
    fontWeight: '800',
    color: theme.colors.ctaText
  },
  allWordsBarBg: {
    height: 8,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.pill,
    overflow: 'hidden'
  },
  allWordsBarFill: {
    height: '100%',
    backgroundColor: theme.colors.cta,
    borderRadius: theme.radius.pill
  },
  iconSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
    marginTop: 4
  },
  iconSectionEmoji: {
    fontSize: 24
  },
  iconSectionCount: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.brand
  },
  ranksScroll: {
    gap: 10,
    paddingBottom: 18
  },
  rankStepCard: {
    width: 90,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
    opacity: 0.6
  },
  rankStepUnlocked: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.cta,
    opacity: 1,
    ...theme.shadows.card
  },
  rankStepCurrent: {
    borderWidth: 2,
    borderColor: theme.colors.cta,
    backgroundColor: theme.colors.ctaSoft
  },
  rankStepEmoji: {
    fontSize: 32,
    marginBottom: 6
  },
  rankStepPts: {
    fontSize: 12.5,
    fontWeight: '800',
    color: theme.colors.ctaSoftText
  },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  badgeCard: {
    width: '30%',
    flexGrow: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center'
  },
  badgeCardUnlocked: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.cta,
    ...theme.shadows.card
  },
  badgeEmoji: {
    fontSize: 32,
    marginBottom: 6
  },
  badgeEmojiLocked: {
    opacity: 0.3
  },
  badgeTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.brand,
    textAlign: 'center',
    marginBottom: 4
  },
  badgeLockIcon: {
    fontSize: 14
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: theme.colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: 22,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: theme.colors.brand
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: theme.colors.surfaceTint,
    justifyContent: 'center',
    alignItems: 'center'
  },
  closeBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.textSecondary
  },
  optionRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16
  },
  filterTile: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surfaceMuted,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center'
  },
  filterTileText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: theme.colors.textPrimary
  },
  countTile: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surfaceMuted,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center'
  },
  countTileNumber: {
    fontSize: 20,
    fontWeight: '800',
    color: theme.colors.textPrimary
  },
  orderTile: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surfaceMuted,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center'
  },
  orderTileEmoji: {
    fontSize: 26
  },
  rangeTile: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surfaceMuted,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center'
  },
  rangeTileText: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary
  },
  optionBtnActive: {
    backgroundColor: theme.colors.ctaSoft,
    borderColor: theme.colors.cta
  },
  optionBtnTextActive: {
    color: theme.colors.ctaSoftText
  },
  launchQuizBtn: {
    backgroundColor: theme.colors.cta,
    paddingVertical: 15,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    marginTop: 4,
    ...theme.shadows.cta
  },
  launchQuizBtnText: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.ctaText,
    letterSpacing: 0.4
  },
  detailPopupCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: 22,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    ...theme.shadows.card
  },
  detailPopupHeader: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8
  },
  detailPopupEmoji: {
    fontSize: 44
  },
  detailPopupTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: theme.colors.brand,
    textAlign: 'center',
    marginBottom: 8
  },
  detailPointsPill: {
    backgroundColor: theme.colors.ctaSoft,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.ctaSoftBorder,
    marginBottom: 10
  },
  detailPointsText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.ctaSoftText
  },
  detailPopupDesc: {
    fontSize: 15,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    fontWeight: '500',
    marginBottom: 16
  },
  detailStatusRow: {
    marginBottom: 16,
    width: '100%',
    alignItems: 'center'
  },
  detailStatusBadge: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: theme.radius.sm,
    borderWidth: 1
  },
  statusBadgeUnlocked: {
    backgroundColor: theme.colors.successSoft,
    borderColor: theme.colors.successBorder
  },
  statusBadgeTextUnlocked: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.successText
  },
  statusBadgeLocked: {
    backgroundColor: theme.colors.surfaceTint,
    borderColor: theme.colors.border
  },
  statusBadgeTextLocked: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textSecondary
  },
  detailDoneBtn: {
    width: '100%',
    backgroundColor: theme.colors.cta,
    paddingVertical: 14,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    ...theme.shadows.cta
  },
  detailDoneBtnText: {
    color: theme.colors.ctaText,
    fontSize: 16,
    fontWeight: '800'
  },
  characterHeroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14
  },
  characterStageTouchable: {
    borderRadius: theme.radius.lg,
    flexShrink: 0
  },
  characterMetaCol: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center'
  },
  characterShopActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 8,
    flexWrap: 'wrap'
  },
  spendableHoneyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.ctaSoft,
    borderWidth: 1,
    borderColor: theme.colors.ctaSoftBorder,
    borderRadius: theme.radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 3,
    gap: 5
  },
  spendableHoneyLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.ctaSoftText
  },
  spendableHoneyValue: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.ctaSoftText
  },
  dressUpShopBtn: {
    backgroundColor: theme.colors.cta,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: theme.radius.sm,
    alignItems: 'center',
    ...theme.shadows.cta
  },
  dressUpShopBtnText: {
    color: theme.colors.ctaText,
    fontSize: 13,
    fontWeight: '800'
  }
});
