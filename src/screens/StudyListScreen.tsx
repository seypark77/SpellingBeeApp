import React, { useMemo, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { theme } from '../theme/theme';
import { BeeLevel, WordEntry, WordProgress } from '../types/spelling';
import { speakLettersOutLoud, speakText, speakWord } from '../utils/speechUtils';

type StudyFilterKey = 'All' | BeeLevel | 'Mastered';

interface StudyListScreenProps {
  allWords: WordEntry[];
  progressMap: Record<number, WordProgress>;
}

export const StudyListScreen: React.FC<StudyListScreenProps> = ({
  allWords,
  progressMap
}) => {
  const [selectedLevel, setSelectedLevel] = useState<StudyFilterKey>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [hideSpellings, setHideSpellings] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Record<number, boolean>>({});

  const masteredCount = useMemo(() => {
    return allWords.filter((w) => {
      const p = progressMap[w.id];
      return p && (p.status === 'correct' || p.status === 'mastered_review');
    }).length;
  }, [allWords, progressMap]);

  const levelTabs: { key: StudyFilterKey; icon: string }[] = useMemo(() => [
    { key: 'All', icon: '🏆 450' },
    { key: 'Mastered', icon: `✅ ${masteredCount}` },
    { key: 'One Bee', icon: '🐝' },
    { key: 'Two Bee', icon: '🐝🐝' },
    { key: 'Three Bee', icon: '🐝🐝🐝' }
  ], [masteredCount]);

  const filteredWords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allWords.filter((w) => {
      const p = progressMap[w.id];
      const isMastered = p && (p.status === 'correct' || p.status === 'mastered_review');

      if (selectedLevel === 'Mastered') {
        if (!isMastered) return false;
      } else if (selectedLevel !== 'All' && w.level !== selectedLevel) {
        return false;
      }

      if (!q) return true;
      return (
        w.word.toLowerCase().includes(q) ||
        String(w.id) === q.replace('#', '') ||
        w.definition.toLowerCase().includes(q)
      );
    });
  }, [allWords, selectedLevel, searchQuery, progressMap]);

  const toggleRevealCard = (id: number) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <View style={styles.container}>
      {/* Duolingo-Style Search & Icon Filter Bar */}
      <View style={styles.topControls}>
        <View style={styles.searchRow}>
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="🔍  #1–450..."
            placeholderTextColor={theme.colors.textMuted}
            autoCorrect={false}
          />

          <TouchableOpacity
            style={[styles.hideToggleBtn, hideSpellings && styles.hideToggleBtnActive]}
            onPress={() => {
              setHideSpellings((prev) => !prev);
              setRevealedIds({});
            }}
          >
            <Text style={styles.hideToggleEmoji}>{hideSpellings ? '🙈' : '👁️'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.levelFilterRow}>
          {levelTabs.map((tab) => (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.levelPill,
                selectedLevel === tab.key && styles.levelPillActive
              ]}
              onPress={() => setSelectedLevel(tab.key)}
            >
              <Text
                style={[
                  styles.levelPillText,
                  selectedLevel === tab.key && styles.levelPillTextActive
                ]}
              >
                {tab.icon}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Virtualized List of 450 Words */}
      <FlatList
        data={filteredWords}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        initialNumToRender={15}
        maxToRenderPerBatch={20}
        windowSize={7}
        renderItem={({ item }) => {
          const prog = progressMap[item.id];
          const isHidden = hideSpellings && !revealedIds[item.id];
          const isMastered =
            prog?.status === 'correct' || prog?.status === 'mastered_review';
          const isNeedsReview = prog?.status === 'needs_review';

          return (
            <View style={styles.wordCard}>
              <View style={styles.cardHeader}>
                <View style={styles.wordLeft}>
                  <View style={styles.numBadge}>
                    <Text style={styles.numBadgeText}>#{item.id}</Text>
                  </View>

                  {isHidden ? (
                    <TouchableOpacity
                      style={styles.hiddenMaskBtn}
                      onPress={() => toggleRevealCard(item.id)}
                    >
                      <Text style={styles.hiddenMaskText}>👀</Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.wordNameRow}>
                      <Text style={styles.wordTitle}>{item.word}</Text>
                      {isMastered && <Text style={styles.statusEmoji}>✅</Text>}
                      {isNeedsReview && <Text style={styles.statusEmoji}>🎯</Text>}
                    </View>
                  )}
                </View>

                <View style={styles.audioRow}>
                  <TouchableOpacity
                    style={styles.hearBtn}
                    onPress={() => speakWord(item, false)}
                  >
                    <Text style={styles.actionEmoji}>🔊</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.slowBtn}
                    onPress={() => speakWord(item, true)}
                  >
                    <Text style={styles.actionEmoji}>🐢</Text>
                  </TouchableOpacity>
                  {!isHidden && (
                    <TouchableOpacity
                      style={styles.spellBtn}
                      onPress={() => speakLettersOutLoud(item.word)}
                    >
                      <Text style={styles.actionEmoji}>🔤</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              <Text style={styles.definitionText}>{item.definition}</Text>

              <View style={styles.exampleBox}>
                <Text style={styles.exampleText}>
                  "{isHidden ? item.blankedSentence : item.exampleSentence}"
                </Text>
                <View style={styles.cardBottomRow}>
                  <TouchableOpacity
                    style={styles.miniIconBtn}
                    onPress={() => speakText(item.exampleSentence, false)}
                  >
                    <Text style={styles.miniIconEmoji}>💬🔊</Text>
                  </TouchableOpacity>

                  {/* Kids Category Compliance: External web link commented out */}
                  {/*
                  <TouchableOpacity
                    style={styles.miniIconBtn}
                    onPress={() =>
                      Linking.openURL(
                        `https://www.google.com/search?q=define+${encodeURIComponent(item.word)}`
                      )
                    }
                  >
                    <Text style={styles.miniIconEmoji}>🔗</Text>
                  </TouchableOpacity>
                  */}
                </View>
              </View>
            </View>
          );
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background
  },
  topControls: {
    backgroundColor: theme.colors.headerBg,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border
  },
  searchRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12
  },
  searchInput: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    paddingHorizontal: 16,
    paddingVertical: 11,
    color: theme.colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  hideToggleBtn: {
    width: 50,
    height: 48,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  hideToggleBtnActive: {
    backgroundColor: theme.colors.cta,
    borderColor: theme.colors.ctaDark
  },
  hideToggleEmoji: {
    fontSize: 22
  },
  levelFilterRow: {
    flexDirection: 'row',
    gap: 8
  },
  levelPill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  levelPillActive: {
    backgroundColor: theme.colors.cta,
    borderColor: theme.colors.cta
  },
  levelPillText: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.headerText
  },
  levelPillTextActive: {
    color: theme.colors.ctaText,
    fontWeight: '800'
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center'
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
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10
  },
  wordLeft: {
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
  numBadgeText: {
    color: theme.colors.chipText,
    fontSize: 12.5,
    fontWeight: '800'
  },
  wordNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap'
  },
  wordTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: theme.colors.brand
  },
  statusEmoji: {
    fontSize: 17
  },
  hiddenMaskBtn: {
    backgroundColor: theme.colors.ctaSoft,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.ctaSoftBorder
  },
  hiddenMaskText: {
    fontSize: 20
  },
  audioRow: {
    flexDirection: 'row',
    gap: 8
  },
  hearBtn: {
    width: 44,
    height: 44,
    backgroundColor: theme.colors.cta,
    borderRadius: theme.radius.sm,
    justifyContent: 'center',
    alignItems: 'center'
  },
  slowBtn: {
    width: 44,
    height: 44,
    backgroundColor: theme.colors.infoSoft,
    borderRadius: theme.radius.sm,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.infoBorder
  },
  spellBtn: {
    width: 44,
    height: 44,
    backgroundColor: theme.colors.surfaceTint,
    borderRadius: theme.radius.sm,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  actionEmoji: {
    fontSize: 19
  },
  definitionText: {
    fontSize: 16.5,
    color: theme.colors.textPrimary,
    lineHeight: 24,
    fontWeight: '500',
    marginBottom: 12
  },
  exampleBox: {
    backgroundColor: theme.colors.background,
    padding: 14,
    borderRadius: theme.radius.md,
    borderLeftWidth: 3.5,
    borderLeftColor: theme.colors.cta
  },
  exampleText: {
    fontSize: 15,
    color: theme.colors.textPrimary,
    fontStyle: 'italic',
    lineHeight: 22,
    marginBottom: 8
  },
  cardBottomRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8
  },
  miniIconBtn: {
    backgroundColor: theme.colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  miniIconEmoji: {
    fontSize: 15
  }
});
