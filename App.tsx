import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AdBanner, configureAdMob } from './src/components/AdBanner';
import { CharacterAvatar } from './src/components/CharacterAvatar';
import { ProfileModal } from './src/components/ProfileModal';
import { theme } from './src/theme/theme';
import {
  createProfile,
  deleteProfile,
  getAllWordsFromDb,
  getProfiles,
  getWordProgressMap,
  initDatabase,
  recordWordAttempt,
  saveProfileCustomization,
  setActiveProfile,
  toggleWordReviewMastery
} from './src/db/database';
import { configureAudioSession } from './src/utils/speechUtils';
import { HomeScreen } from './src/screens/HomeScreen';
import { PracticeScreen } from './src/screens/PracticeScreen';
import { ReviewScreen } from './src/screens/ReviewScreen';
import { StudyListScreen } from './src/screens/StudyListScreen';
import {
  CharacterCustomization,
  QuizSessionConfig,
  SpellerProfile,
  WordEntry,
  WordProgress
} from './src/types/spelling';
import {
  DEFAULT_CUSTOMIZATION,
  DEFAULT_OWNED_ITEMS
} from './src/utils/characterShopData';

type ActiveTab = 'home' | 'study' | 'review';

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function App() {
  const [isReady, setIsReady] = useState(false);
  const [allWords, setAllWords] = useState<WordEntry[]>([]);
  const [profiles, setProfiles] = useState<SpellerProfile[]>([]);
  const [activeProfileId, setActiveProfileIdState] = useState<number>(1);
  const [progressMap, setProgressMap] = useState<Record<number, WordProgress>>({});

  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  // Active Practice Session state
  const [activeQuiz, setActiveQuiz] = useState<{
    title: string;
    words: WordEntry[];
    isReviewMode: boolean;
  } | null>(null);

  const refreshData = useCallback(async () => {
    const { profiles: loadedProfiles, activeProfileId: actId } = await getProfiles();
    setProfiles(loadedProfiles);
    setActiveProfileIdState(actId);
    const prog = await getWordProgressMap(actId);
    setProgressMap(prog);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await configureAudioSession();
        configureAdMob();
        await initDatabase();
        const words = await getAllWordsFromDb();
        if (cancelled) return;
        setAllWords(words);
        await refreshData();
      } catch (e) {
        console.warn('Database initialization error:', e);
      } finally {
        if (!cancelled) {
          setIsReady(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshData]);

  const activeProfile: SpellerProfile =
    profiles.find((p) => p.id === activeProfileId) ||
    profiles[0] || {
      id: 1,
      name: 'Speller #1',
      avatar: '🐝',
      grade: 'Level 2 • Intermediate',
      honeyPoints: 0,
      spentHoney: 0,
      ownedItems: DEFAULT_OWNED_ITEMS,
      customization: DEFAULT_CUSTOMIZATION,
      currentStreak: 0,
      bestStreak: 0,
      totalPracticed: 0,
      totalCorrect: 0,
      voiceSpellsCount: 0,
      unlockedBadges: [],
      createdAt: ''
    };

  const handleSelectProfile = async (profileId: number) => {
    await setActiveProfile(profileId);
    await refreshData();
  };

  const handleCreateProfile = async (name: string, avatar: string, grade: string) => {
    await createProfile(name, avatar, grade);
    await refreshData();
  };

  const handleDeleteProfile = async (profileId: number) => {
    await deleteProfile(profileId);
    await refreshData();
  };

  const handleStartQuiz = (config: QuizSessionConfig) => {
    if (config.customWords && config.customWords.length > 0) {
      setActiveQuiz({
        title: 'Retry Missed Words',
        words: config.customWords,
        isReviewMode: true
      });
      return;
    }

    if (config.mode === 'review_active' || config.mode === 'review_all') {
      const reviewWords = allWords.filter((w) => {
        const p = progressMap[w.id];
        if (!p) return false;
        if (config.mode === 'review_active') {
          return p.status === 'needs_review';
        }
        return p.wrongCount > 0 || p.status === 'needs_review' || p.status === 'mastered_review';
      });

      const ordered =
        config.order === 'random' ? shuffleArray(reviewWords) : reviewWords;
      const sliced = ordered.slice(0, config.count);

      setActiveQuiz({
        title:
          config.mode === 'review_active'
            ? '🎯 Wrong Word Review'
            : '🔄 All Past Mistakes Review',
        words: sliced,
        isReviewMode: true
      });
      return;
    }

    // Standard Level Quiz
    let pool =
      config.level && config.level !== 'All'
        ? allWords.filter((w) => w.level === config.level)
        : allWords;

    // Filter out mastered words if poolFilter is 'unmastered_only'
    if (config.poolFilter === 'unmastered_only') {
      const unmastered = pool.filter((w) => {
        const p = progressMap[w.id];
        return !p || (p.status !== 'correct' && p.status !== 'mastered_review');
      });
      // If there are unmastered words, use them; if user finished all words, fall back to pool
      if (unmastered.length > 0) {
        pool = unmastered;
      }
    }

    let selectedWords: WordEntry[] = [];
    if (config.order === 'random') {
      selectedWords = shuffleArray(pool).slice(0, config.count);
    } else {
      const start = config.startOffset || 0;
      selectedWords = pool.slice(start, start + config.count);
      if (selectedWords.length === 0) {
        selectedWords = pool.slice(0, config.count);
      }
    }

    setActiveQuiz({
      title: `${config.level || 'All Levels'} (${selectedWords.length} Words)`,
      words: selectedWords,
      isReviewMode: false
    });
  };

  const handleRecordAttempt = async (params: {
    wordId: number;
    isCorrect: boolean;
    typedAttempt: string;
    usedVoice: boolean;
  }) => {
    const res = await recordWordAttempt({
      profileId: activeProfile.id,
      wordId: params.wordId,
      isCorrect: params.isCorrect,
      typedAttempt: params.typedAttempt,
      usedVoice: params.usedVoice,
      isReviewMode: Boolean(activeQuiz?.isReviewMode)
    });
    await refreshData();
    return {
      pointsEarned: res.pointsEarned,
      newStreak: res.newStreak,
      newlyUnlockedBadges: res.newlyUnlockedBadges
    };
  };

  const handleToggleMastery = async (wordId: number, markMastered: boolean) => {
    await toggleWordReviewMastery(activeProfile.id, wordId, markMastered);
    await refreshData();
  };

  const handleSaveCustomization = async (payload: {
    spentHoney: number;
    ownedItems: string[];
    customization: CharacterCustomization;
  }) => {
    await saveProfileCustomization(activeProfile.id, payload);
    await refreshData();
  };

  if (!isReady) {
    return (
      <SafeAreaProvider>
        <SafeAreaView style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={theme.colors.cta} />
          <Text style={styles.loadingText}>Loading BeeReady: Spelling Bee Study...</Text>
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  const activeWrongCount = Object.values(progressMap).filter(
    (p) => p.status === 'needs_review'
  ).length;

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />

      {/* Duolingo-Style Top Status Bar */}
      {!activeQuiz && (
        <View style={styles.brandBar}>
          <TouchableOpacity
            style={styles.switchProfileBtn}
            onPress={() => setProfileModalOpen(true)}
            activeOpacity={0.8}
          >
            <View style={styles.beeLogoBadge}>
              <CharacterAvatar
                customization={activeProfile.customization}
                size={32}
                showBackdrop={false}
              />
            </View>
            <Text style={styles.switchProfileName} numberOfLines={1}>
              {activeProfile.name}
            </Text>
          </TouchableOpacity>

          <View style={styles.topStatsRow}>
            <View style={styles.topStatPill}>
              <Text style={styles.topStatIcon}>🔥</Text>
              <Text style={styles.topStatValue}>{activeProfile.currentStreak}</Text>
            </View>
            <View style={styles.topStatPill}>
              <Text style={styles.topStatIcon}>🍯</Text>
              <Text style={styles.topStatValue}>{activeProfile.honeyPoints}</Text>
            </View>
          </View>
        </View>
      )}

      {/* Main Content Area */}
      <View style={styles.mainBody}>
        {activeQuiz ? (
          <PracticeScreen
            sessionTitle={activeQuiz.title}
            words={activeQuiz.words}
            isReviewMode={activeQuiz.isReviewMode}
            currentStreak={activeProfile.currentStreak}
            honeyPoints={activeProfile.honeyPoints}
            onRecordAttempt={handleRecordAttempt}
            onExit={() => setActiveQuiz(null)}
            onRetryMissedWords={(missed) =>
              setActiveQuiz({
                title: '🔄',
                words: missed,
                isReviewMode: true
              })
            }
          />
        ) : activeTab === 'home' ? (
          <HomeScreen
            profile={activeProfile}
            allWords={allWords}
            progressMap={progressMap}
            onOpenProfileModal={() => setProfileModalOpen(true)}
            onStartQuiz={handleStartQuiz}
            onNavigateTab={(tab) => setActiveTab(tab)}
            onSaveCustomization={handleSaveCustomization}
          />
        ) : activeTab === 'study' ? (
          <StudyListScreen allWords={allWords} progressMap={progressMap} />
        ) : (
          <ReviewScreen
            allWords={allWords}
            progressMap={progressMap}
            onStartReviewQuiz={handleStartQuiz}
            onToggleMastery={handleToggleMastery}
          />
        )}
      </View>

      {/* Sticky Bottom Google AdMob Banner (Shown on Home, Study List, and Review Tabs) */}
      {!activeQuiz && <AdBanner variant="sticky" />}

      {/* Duolingo-Style Icon-Only Bottom Navigation Tab Bar */}
      {!activeQuiz && (
        <View style={styles.tabBar}>
          <TouchableOpacity
            style={[styles.tabItem, activeTab === 'home' && styles.tabItemActive]}
            onPress={() => setActiveTab('home')}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Home Tab"
          >
            <Text style={styles.tabIcon}>🏠</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabItem, activeTab === 'study' && styles.tabItemActive]}
            onPress={() => setActiveTab('study')}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="450 Study Word List Tab"
          >
            <Text style={styles.tabIcon}>📖</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabItem, activeTab === 'review' && styles.tabItemActive]}
            onPress={() => setActiveTab('review')}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Wrong Words Review Tab"
          >
            <View style={styles.tabIconWrap}>
              <Text style={styles.tabIcon}>🎯</Text>
              {activeWrongCount > 0 && (
                <View style={styles.badgeCountBubble}>
                  <Text style={styles.badgeCountText}>{activeWrongCount}</Text>
                </View>
              )}
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.tabItem}
            onPress={() => setProfileModalOpen(true)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Switch Speller Profile"
          >
            <View style={styles.tabProfileAvatarCircle}>
              <CharacterAvatar
                customization={activeProfile.customization}
                size={34}
                showBackdrop={false}
              />
            </View>
          </TouchableOpacity>
        </View>
      )}

      {/* Multi-Profile Switcher & Creator Modal */}
      <ProfileModal
        visible={profileModalOpen}
        profiles={profiles}
        activeProfileId={activeProfile.id}
        onClose={() => setProfileModalOpen(false)}
        onSelectProfile={handleSelectProfile}
        onCreateProfile={handleCreateProfile}
        onDeleteProfile={handleDeleteProfile}
      />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.brand
  },
  loadingWrap: {
    flex: 1,
    backgroundColor: theme.colors.background,
    justifyContent: 'center',
    alignItems: 'center'
  },
  loadingText: {
    color: theme.colors.brand,
    fontSize: 18,
    fontWeight: '800',
    marginTop: 12
  },
  brandBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: theme.colors.brand,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.brandLight
  },
  beeLogoBadge: {
    width: 34,
    height: 34,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.ctaSoft,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8
  },
  switchProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.brandLight,
    paddingRight: 14,
    paddingLeft: 4,
    paddingVertical: 4,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    maxWidth: 190
  },
  switchProfileEmoji: {
    fontSize: 20
  },
  switchProfileName: {
    fontSize: 15,
    fontWeight: '800',
    color: theme.colors.brandText
  },
  topStatsRow: {
    flexDirection: 'row',
    gap: 8
  },
  topStatPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.brandLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    gap: 5
  },
  topStatIcon: {
    fontSize: 16
  },
  topStatValue: {
    fontSize: 15,
    fontWeight: '800',
    color: theme.colors.cta
  },
  mainBody: {
    flex: 1,
    backgroundColor: theme.colors.background
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: theme.colors.brand,
    borderTopWidth: 1,
    borderTopColor: theme.colors.brandLight,
    paddingVertical: 8,
    paddingHorizontal: 12,
    gap: 8
  },
  tabItem: {
    flex: 1,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.md,
    borderWidth: 1.5,
    borderColor: 'transparent'
  },
  tabItemActive: {
    backgroundColor: theme.colors.brandLight,
    borderColor: theme.colors.cta
  },
  tabIconWrap: {
    position: 'relative'
  },
  tabIcon: {
    fontSize: 24
  },
  tabProfileAvatarCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.ctaSoft,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: theme.colors.cta
  },
  tabProfileAvatarEmoji: {
    fontSize: 20
  },
  badgeCountBubble: {
    position: 'absolute',
    top: -6,
    right: -12,
    backgroundColor: theme.colors.error,
    borderRadius: theme.radius.pill,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: theme.colors.brand
  },
  badgeCountText: {
    color: theme.colors.brandText,
    fontSize: 11,
    fontWeight: '800'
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
  }
});
