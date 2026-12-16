import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { theme } from '../theme/theme';
import { QuizSessionConfig, WordEntry, WordProgress } from '../types/spelling';
import { speakWord } from '../utils/speechUtils';

interface ReviewScreenProps {
  allWords: WordEntry[];
  progressMap: Record<number, WordProgress>;
  onStartReviewQuiz: (config: QuizSessionConfig) => void;
  onToggleMastery: (wordId: number, markMastered: boolean) => void;
}

type ReviewFilter = 'active' | 'mastered' | 'all';

export const ReviewScreen: React.FC<ReviewScreenProps> = ({
  allWords,
  progressMap,
  onStartReviewQuiz,
  onToggleMastery
}) => {
  const [filter, setFilter] = useState<ReviewFilter>('active');

  const { activeList, masteredList, allMissedList } = useMemo(() => {
    const active: { word: WordEntry; prog: WordProgress }[] = [];
    const mastered: { word: WordEntry; prog: WordProgress }[] = [];
    const allMissed: { word: WordEntry; prog: WordProgress }[] = [];

    for (const w of allWords) {
      const p = progressMap[w.id];
      if (!p) continue;
      if (p.wrongCount > 0 || p.status === 'needs_review' || p.status === 'mastered_review') {
        allMissed.push({ word: w, prog: p });
        if (p.status === 'needs_review') {
          active.push({ word: w, prog: p });
        } else if (p.status === 'mastered_review') {
          mastered.push({ word: w, prog: p });
        }
      }
    }
    return { activeList: active, masteredList: mastered, allMissedList: allMissed };
  }, [allWords, progressMap]);

  const displayedItems =
    filter === 'active'
      ? activeList
      : filter === 'mastered'
      ? masteredList
      : allMissedList;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Big Chunky Play Buttons for Review */}
      <View style={styles.actionRow}>
        <TouchableOpacity
          style={[
            styles.practiceActiveBtn,
            activeList.length === 0 && styles.disabledBtn
          ]}
          disabled={activeList.length === 0}
          onPress={() =>
            onStartReviewQuiz({
              mode: 'review_active',
              count: 50,
              order: 'random'
            })
          }
        >
          <Text style={styles.bigBtnEmoji}>🎯</Text>
          <Text style={styles.practiceActiveBtnText}>▶ ({activeList.length})</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.practiceAllBtn,
            allMissedList.length === 0 && styles.disabledBtn
          ]}
          disabled={allMissedList.length === 0}
          onPress={() =>
            onStartReviewQuiz({
              mode: 'review_all',
              count: 50,
              order: 'random'
            })
          }
        >
          <Text style={styles.bigBtnEmoji}>🔄</Text>
          <Text style={styles.practiceAllBtnText}>▶ ({allMissedList.length})</Text>
        </TouchableOpacity>
      </View>

      {/* Visual Icon Filter Tabs */}
      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[styles.filterTab, filter === 'active' && styles.filterTabActive]}
          onPress={() => setFilter('active')}
        >
          <Text style={[styles.filterTabText, filter === 'active' && styles.filterTabTextActive]}>
            🎯 {activeList.length}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterTab, filter === 'mastered' && styles.filterTabActive]}
          onPress={() => setFilter('mastered')}
        >
          <Text
            style={[
              styles.filterTabText,
              filter === 'mastered' && styles.filterTabTextActive
            ]}
          >
            ✅ {masteredList.length}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterTab, filter === 'all' && styles.filterTabActive]}
          onPress={() => setFilter('all')}
        >
          <Text style={[styles.filterTabText, filter === 'all' && styles.filterTabTextActive]}>
            📚 {allMissedList.length}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Word Cards */}
      {displayedItems.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyEmoji}>🎉</Text>
        </View>
      ) : (
        displayedItems.map(({ word, prog }) => {
          const isMastered = prog.status === 'mastered_review';
          const streakProgress = Math.min(2, prog.reviewStreak);
          return (
            <View key={word.id} style={styles.wordCard}>
              <View style={styles.cardTopRow}>
                <View style={styles.wordTitleWrap}>
                  <View style={styles.numBadge}>
                    <Text style={styles.wordNumber}>#{word.id}</Text>
                  </View>
                  <Text style={styles.wordText}>{word.word}</Text>
                </View>

                <View style={styles.audioBtns}>
                  <TouchableOpacity
                    style={styles.audioPill}
                    onPress={() => speakWord(word, false)}
                  >
                    <Text style={styles.actionEmoji}>🔊</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.audioPillSlow}
                    onPress={() => speakWord(word, true)}
                  >
                    <Text style={styles.actionEmoji}>🐢</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Visual Progress Dots & Actions */}
              <View style={styles.metaRow}>
                <View
                  style={[
                    styles.statusBadge,
                    isMastered ? styles.statusMastered : styles.statusNeedsReview
                  ]}
                >
                  <Text
                    style={[
                      styles.statusBadgeText,
                      isMastered ? styles.statusTextMastered : styles.statusTextNeedsReview
                    ]}
                  >
                    {isMastered ? '✅ 2/2' : `🎯 ${streakProgress}/2`}
                  </Text>
                </View>

                <View style={styles.cardFooterRight}>
                  {/* Kids Category Compliance: External web link commented out */}
                  {/*
                  <TouchableOpacity
                    style={styles.iconBtn}
                    onPress={() =>
                      Linking.openURL(
                        `https://www.google.com/search?q=define+${encodeURIComponent(word.word)}`
                      )
                    }
                  >
                    <Text style={styles.iconBtnText}>🔗</Text>
                  </TouchableOpacity>
                  */}

                  <TouchableOpacity
                    style={styles.toggleMasteryBtn}
                    onPress={() => onToggleMastery(word.id, !isMastered)}
                  >
                    <Text style={styles.toggleMasteryText}>{isMastered ? '↩️' : '✅'}</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <Text style={styles.posAndDef}>{word.definition}</Text>
            </View>
          );
        })
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background
  },
  content: {
    padding: 18,
    paddingBottom: 36,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center'
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16
  },
  practiceActiveBtn: {
    flex: 1,
    backgroundColor: theme.colors.cta,
    paddingVertical: 16,
    borderRadius: theme.radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
    ...theme.shadows.cta
  },
  practiceActiveBtnText: {
    color: theme.colors.ctaText,
    fontWeight: '800',
    fontSize: 19
  },
  practiceAllBtn: {
    flex: 1,
    backgroundColor: theme.colors.headerBg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: 16,
    borderRadius: theme.radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
    ...theme.shadows.card
  },
  practiceAllBtnText: {
    color: theme.colors.headerText,
    fontWeight: '800',
    fontSize: 19
  },
  bigBtnEmoji: {
    fontSize: 24
  },
  disabledBtn: {
    opacity: 0.4
  },
  filterRow: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surfaceTint,
    borderRadius: theme.radius.md,
    padding: 4,
    marginBottom: 16,
    gap: 6,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  filterTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: theme.radius.sm,
    alignItems: 'center'
  },
  filterTabActive: {
    backgroundColor: theme.colors.surface,
    ...theme.shadows.card
  },
  filterTabText: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textSecondary
  },
  filterTabTextActive: {
    color: theme.colors.brand,
    fontWeight: '800'
  },
  emptyCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    paddingVertical: 48,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card
  },
  emptyEmoji: {
    fontSize: 56
  },
  wordCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10
  },
  wordTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1
  },
  numBadge: {
    backgroundColor: theme.colors.chipBg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radius.sm
  },
  wordNumber: {
    fontSize: 12.5,
    fontWeight: '800',
    color: theme.colors.chipText
  },
  wordText: {
    fontSize: 22,
    fontWeight: '800',
    color: theme.colors.brand
  },
  audioBtns: {
    flexDirection: 'row',
    gap: 8
  },
  audioPill: {
    width: 44,
    height: 44,
    backgroundColor: theme.colors.cta,
    borderRadius: theme.radius.sm,
    justifyContent: 'center',
    alignItems: 'center'
  },
  audioPillSlow: {
    width: 44,
    height: 44,
    backgroundColor: theme.colors.infoSoft,
    borderRadius: theme.radius.sm,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.infoBorder
  },
  actionEmoji: {
    fontSize: 19
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: theme.radius.sm
  },
  statusNeedsReview: {
    backgroundColor: theme.colors.errorSoft,
    borderWidth: 1,
    borderColor: theme.colors.errorBorder
  },
  statusMastered: {
    backgroundColor: theme.colors.successSoft,
    borderWidth: 1,
    borderColor: theme.colors.successBorder
  },
  statusBadgeText: {
    fontSize: 13.5,
    fontWeight: '800'
  },
  statusTextNeedsReview: {
    color: theme.colors.errorText
  },
  statusTextMastered: {
    color: theme.colors.successText
  },
  cardFooterRight: {
    flexDirection: 'row',
    gap: 8
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surfaceTint,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  iconBtnText: {
    fontSize: 17
  },
  toggleMasteryBtn: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surfaceTint,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  toggleMasteryText: {
    fontSize: 17
  },
  posAndDef: {
    fontSize: 16,
    color: theme.colors.textPrimary,
    lineHeight: 24,
    fontWeight: '500'
  }
});
