import React, { useEffect, useRef, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { AdBanner } from '../components/AdBanner';
import { AvatarDisplay } from '../components/AvatarDisplay';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { theme } from '../theme/theme';
import {
  BADGES,
  checkSpellingAnswer,
  computeLetterDiff,
  resolveSpelledInputChange
} from '../utils/spellingUtils';
import {
  playCorrectSound,
  speakLettersOutLoud,
  speakText,
  speakWord,
  stopSpeaking,
  triggerHaptic
} from '../utils/speechUtils';
import {
  isWebSpeechSupported,
  startSpeechRecognition,
  stopSpeechRecognition
} from '../utils/webSpeechRecognition';
import { CharacterCustomization, WordEntry } from '../types/spelling';

interface PracticeScreenProps {
  sessionTitle: string;
  words: WordEntry[];
  isReviewMode: boolean;
  currentStreak: number;
  honeyPoints: number;
  customization?: CharacterCustomization;
  onRecordAttempt: (params: {
    wordId: number;
    isCorrect: boolean;
    typedAttempt: string;
    usedVoice: boolean;
  }) => Promise<{
    pointsEarned: number;
    newStreak: number;
    newlyUnlockedBadges: string[];
  }>;
  onExit: () => void;
  onRetryMissedWords: (missed: WordEntry[]) => void;
}

type ClueModalType = 'definition' | 'sentence' | 'hint' | null;

export const PracticeScreen: React.FC<PracticeScreenProps> = ({
  sessionTitle,
  words,
  isReviewMode,
  currentStreak,
  honeyPoints,
  customization,
  onRecordAttempt,
  onExit,
  onRetryMissedWords
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [typedSpelling, setTypedSpelling] = useState('');
  const [usedVoiceForCurrent, setUsedVoiceForCurrent] = useState(false);
  const [isAttempting, setIsAttempting] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speechStatusText, setSpeechStatusText] = useState<string | null>(null);
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const submittingRef = useRef(false);

  // Pop-up modal for Definition / Use in a Sentence / Hint (none selected by default)
  const [activeClueModal, setActiveClueModal] = useState<ClueModalType>(null);

  // Submission state
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [lastPointsEarned, setLastPointsEarned] = useState(0);
  const [unlockedBadgeIds, setUnlockedBadgeIds] = useState<string[]>([]);
  const [confettiTrigger, setConfettiTrigger] = useState(0);

  // Session stats
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [sessionHoney, setSessionHoney] = useState(0);
  const [missedInSession, setMissedInSession] = useState<WordEntry[]>([]);
  const [sessionFinished, setSessionFinished] = useState(false);

  const currentWord: WordEntry | undefined = words[currentIndex];

  useEffect(() => {
    return () => {
      stopSpeechRecognition();
    };
  }, []);

  const handleToggleVoiceInput = () => {
    if (isListening) {
      stopSpeechRecognition();
      setIsListening(false);
      setSpeechStatusText(null);
      return;
    }

    if (Platform.OS === 'web') {
      if (!isWebSpeechSupported()) {
        setSpeechStatusText('Voice recognition requires Chrome, Edge, or Safari.');
        setTimeout(() => setSpeechStatusText(null), 4000);
        return;
      }

      setUsedVoiceForCurrent(true);
      setIsListening(true);
      setSpeechStatusText('Listening... Say letters (B-E-E) or the word!');

      startSpeechRecognition({
        onStart: () => {
          setIsListening(true);
          setSpeechStatusText('Listening... Spell letter by letter (tap stop when done)');
        },
        onInterim: (rawInterim) => {
          setSpeechStatusText(`Hearing: "${rawInterim}"...`);
        },
        onFinalChunk: (letters) => {
          setTypedSpelling((prev) => prev + letters);
          setSpeechStatusText(`Added: "${letters}" — keep spelling or tap stop`);
        },
        onWholeWordRejected: () => {
          setSpeechStatusText('Please spell one letter at a time (e.g. B - E - E), not the whole word!');
        },
        onError: (errMessage) => {
          setIsListening(false);
          setSpeechStatusText(errMessage);
          setTimeout(() => setSpeechStatusText(null), 4000);
        },
        onEnd: () => {
          setIsListening(false);
          setTimeout(() => {
            setSpeechStatusText((prev) => (prev?.startsWith('Added:') ? prev : null));
          }, 2500);
        }
      });
    } else {
      // Native mobile: focus input & show hint
      inputRef.current?.focus();
      setSpeechStatusText('Tip: Tap the mic icon at the bottom-right of your keyboard to speak!');
      setTimeout(() => setSpeechStatusText(null), 3500);
    }
  };

  useEffect(() => {
    if (currentWord && !sessionFinished) {
      stopSpeechRecognition();
      setIsListening(false);
      setSpeechStatusText(null);
      submittingRef.current = false;
      setTypedSpelling('');
      setUsedVoiceForCurrent(false);
      setIsAttempting(false);
      setActiveClueModal(null);
      setSubmitted(false);
      setIsCorrect(false);
      setLastPointsEarned(0);
      setUnlockedBadgeIds([]);

      const timer = setTimeout(() => {
        speakWord(currentWord, false);
      }, 300);
      return () => {
        clearTimeout(timer);
        stopSpeaking();
      };
    }
  }, [currentIndex, currentWord, sessionFinished]);

  if (!currentWord) {
    return (
      <View style={styles.emptyWrap}>
        <Text style={styles.emptyTitle}>No words in this session!</Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={onExit}>
          <Text style={styles.primaryBtnText}>Back to Home</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handleCheckAnswer = async (overrideSpelling?: string, fromVoice?: boolean) => {
    if (submitted || submittingRef.current) return;
    const answerToCheck = overrideSpelling !== undefined ? overrideSpelling : typedSpelling;
    if (!answerToCheck.trim()) return;

    submittingRef.current = true;
    Keyboard.dismiss();
    stopSpeechRecognition();
    setIsListening(false);
    const voiceUsed = fromVoice || usedVoiceForCurrent;
    const check = checkSpellingAnswer(answerToCheck, currentWord);
    setSubmitted(true);
    setIsCorrect(check.isCorrect);

    if (check.isCorrect) {
      triggerHaptic('success');
      playCorrectSound();
      setConfettiTrigger((prev) => prev + 1);
      setSessionCorrect((prev) => prev + 1);
    } else {
      triggerHaptic('error');
      setMissedInSession((prev) =>
        prev.some((w) => w.id === currentWord.id) ? prev : [...prev, currentWord]
      );
    }

    try {
      const res = await onRecordAttempt({
        wordId: currentWord.id,
        isCorrect: check.isCorrect,
        typedAttempt: answerToCheck.trim(),
        usedVoice: voiceUsed
      });

      setLastPointsEarned(res.pointsEarned);
      setSessionHoney((prev) => prev + res.pointsEarned);
      setUnlockedBadgeIds(res.newlyUnlockedBadges);
    } catch (e) {
      console.warn('Record attempt warning:', e);
    }
  };

  const handleNextWord = () => {
    stopSpeechRecognition();
    setIsListening(false);
    setSpeechStatusText(null);
    if (currentIndex + 1 < words.length) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      setSessionFinished(true);
    }
  };

  // End-of-Session Summary Screen
  if (sessionFinished) {
    const accuracy = Math.round((sessionCorrect / words.length) * 100);
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.summaryContent}>
        <View style={styles.summaryCard}>
          <View style={{ marginBottom: 12 }}>
            <AvatarDisplay customization={customization} size={88} />
          </View>
          <Text style={styles.summaryEmoji}>
            {accuracy >= 90 ? '🏆' : accuracy >= 70 ? '🐝' : '🍯'}
          </Text>
          <Text style={styles.summaryTitle}>Stage Round Complete!</Text>
          <Text style={styles.summarySubtitle}>{sessionTitle}</Text>

          <View style={styles.summaryStatsRow}>
            <View style={styles.summaryStatBox}>
              <Text style={styles.summaryStatValue}>
                {sessionCorrect}/{words.length}
              </Text>
              <Text style={styles.summaryStatLabel}>Correct ({accuracy}%)</Text>
            </View>
            <View style={styles.summaryStatBox}>
              <Text style={styles.summaryStatValue}>+{sessionHoney} 🍯</Text>
              <Text style={styles.summaryStatLabel}>Honey Earned</Text>
            </View>
          </View>

          {missedInSession.length > 0 ? (
            <View style={styles.missedSection}>
              <Text style={styles.missedSectionTitle}>
                📌 Words Saved to Your Wrong Word Bank ({missedInSession.length}):
              </Text>
              {missedInSession.map((w) => (
                <View key={w.id} style={styles.missedItemRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.missedItemWord}>
                      #{w.id} {w.word}
                    </Text>
                    <Text style={styles.missedItemDef} numberOfLines={2}>
                      {w.definition}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.miniAudioBtn}
                    onPress={() => speakWord(w, false)}
                  >
                    <Text style={styles.miniAudioText}>🔊</Text>
                  </TouchableOpacity>
                </View>
              ))}

              <TouchableOpacity
                style={styles.retryMissedBtn}
                onPress={() => {
                  const toRetry = [...missedInSession];
                  setCurrentIndex(0);
                  setSessionCorrect(0);
                  setSessionHoney(0);
                  setMissedInSession([]);
                  setSessionFinished(false);
                  onRetryMissedWords(toRetry);
                }}
              >
                <Text style={styles.retryMissedBtnText}>
                  🔄 Practice These {missedInSession.length} Missed Words Now
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.perfectBox}>
              <Text style={styles.perfectText}>
                🌟 FLAWLESS ROUND! Every single word was spelled correctly!
              </Text>
            </View>
          )}

          <TouchableOpacity style={styles.primaryBtn} onPress={onExit}>
            <Text style={styles.primaryBtnText}>Return to Bee Hive Home</Text>
          </TouchableOpacity>
        </View>

        <AdBanner variant="card" style={{ width: '100%', maxWidth: 620, marginTop: 16 }} />
      </ScrollView>
    );
  }

  const hasSpace = currentWord.word.includes(' ');
  const hasHyphen = currentWord.word.includes('-');
  const hasCapital = /[A-Z]/.test(currentWord.word);

  return (
    <KeyboardAvoidingView
      style={styles.outerWrap}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ConfettiBurst triggerKey={confettiTrigger} />

      {/* Top Stage Header */}
      <View style={styles.stageHeader}>
        <TouchableOpacity style={styles.exitBtn} onPress={onExit}>
          <Text style={styles.exitBtnText}>← Exit</Text>
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.stageHeaderTitle}>{sessionTitle}</Text>
          <Text style={styles.stageProgressText}>
            Word {currentIndex + 1} of {words.length} • #{currentWord.id} ({currentWord.level})
          </Text>
        </View>

        <View style={styles.stageStatsRight}>
          <Text style={styles.stageStatPill}>🔥 {currentStreak}</Text>
          <Text style={styles.stageStatPill}>🍯 {honeyPoints}</Text>
        </View>
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* STAGE 1: Initial Prompt Card (Before clicking Attempt) */}
        {!isAttempting && !submitted && (
          <>
            <View style={styles.pronouncerCard}>
              <TouchableOpacity
                style={styles.hearSingleMainBtn}
                onPress={() => speakWord(currentWord, false)}
                activeOpacity={0.85}
              >
                <Text style={styles.hearMainEmoji}>🔊</Text>
                <Text style={styles.hearMainTitle}>Hear Word</Text>
              </TouchableOpacity>

              {/* 3 Clue Buttons Row: Definition / Sentence / Hint */}
              <View style={styles.cluePillsRow}>
                <TouchableOpacity
                  style={styles.cluePill}
                  onPress={() => setActiveClueModal('definition')}
                  activeOpacity={0.8}
                >
                  <Text style={styles.cluePillText}>📘 Definition</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.cluePill}
                  onPress={() => setActiveClueModal('sentence')}
                  activeOpacity={0.8}
                >
                  <Text style={styles.cluePillText}>💬 Sentence</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.cluePill}
                  onPress={() => setActiveClueModal('hint')}
                  activeOpacity={0.8}
                >
                  <Text style={styles.cluePillText}>💡 Hint</Text>
                </TouchableOpacity>
              </View>

              {/* Attempt Actions: Type or Speak */}
              <View style={styles.attemptActionsRow}>
                <TouchableOpacity
                  style={styles.attemptTriggerBtn}
                  onPress={() => {
                    triggerHaptic('light');
                    setIsAttempting(true);
                    setTimeout(() => {
                      inputRef.current?.focus();
                    }, 100);
                  }}
                  activeOpacity={0.85}
                >
                  <Text style={styles.attemptTriggerText}>✏️ Type</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.voiceAttemptTriggerBtn}
                  onPress={() => {
                    triggerHaptic('light');
                    setIsAttempting(true);
                    setTimeout(() => {
                      handleToggleVoiceInput();
                    }, 200);
                  }}
                  activeOpacity={0.85}
                >
                  <Ionicons name="mic-outline" size={22} color={theme.colors.brand} />
                  <Text style={styles.voiceAttemptTriggerText}>Speak</Text>
                </TouchableOpacity>
              </View>
            </View>
          </>
        )}

        {/* STAGE 2: Native Keyboard Input Mode (After clicking Attempt) */}
        {isAttempting && !submitted && (
          <View style={styles.nativeInputCard}>
            <View style={styles.nativeInputHeaderRow}>
              <View style={styles.promptWithIconRow}>
                <Text style={styles.nativeInputPrompt}>
                  {Platform.OS === 'web' ? 'Type spelling or tap' : 'Type on the keyboard or tap'}
                </Text>
                <Ionicons name="mic-outline" size={18} color={theme.colors.brand} style={{ marginLeft: 4 }} />
              </View>
              <TouchableOpacity
                style={styles.backToCluesBtn}
                onPress={() => {
                  Keyboard.dismiss();
                  stopSpeechRecognition();
                  setIsListening(false);
                  setSpeechStatusText(null);
                  setIsAttempting(false);
                }}
              >
                <Text style={styles.backToCluesText}>← Back</Text>
              </TouchableOpacity>
            </View>

            <View style={[styles.nativeTextInputWrap, isListening && styles.nativeTextInputWrapListening]}>
              <TextInput
                ref={inputRef}
                style={styles.nativeTextInput}
                value={typedSpelling}
                onChangeText={(nextText) => {
                  const res = resolveSpelledInputChange(typedSpelling, nextText);
                  setTypedSpelling(res.value);
                  if (res.rejectedWholeWord) {
                    setSpeechStatusText(
                      'Please spell one letter at a time (e.g. B - E - E), not the whole word!'
                    );
                  }
                }}
                placeholder={isListening ? "Listening... speak now" : "Type here or tap mic..."}
                placeholderTextColor={isListening ? theme.colors.infoText : theme.colors.textMuted}
                autoFocus={!isListening}
                autoCorrect={false}
                spellCheck={false}
                autoCapitalize="none"
                autoComplete="off"
                returnKeyType="done"
                onSubmitEditing={() => handleCheckAnswer()}
              />
              {typedSpelling.length > 0 && (
                <TouchableOpacity
                  style={styles.clearInputBtn}
                  onPress={() => setTypedSpelling('')}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessibilityRole="button"
                  accessibilityLabel="Clear typed word"
                >
                  <Text style={styles.clearInputBtnText}>✕</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[styles.voiceMicBtn, isListening && styles.voiceMicBtnActive]}
                onPress={handleToggleVoiceInput}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Voice microphone input"
              >
                <Ionicons
                  name={isListening ? 'stop-circle' : 'mic-outline'}
                  size={22}
                  color={isListening ? theme.colors.infoText : theme.colors.brand}
                />
              </TouchableOpacity>
            </View>

            {speechStatusText && (
              <View style={[styles.speechStatusBanner, isListening && styles.speechStatusBannerListening]}>
                <Ionicons
                  name={isListening ? 'mic' : 'mic-outline'}
                  size={15}
                  color={isListening ? theme.colors.infoText : theme.colors.textSecondary}
                  style={{ marginRight: 6 }}
                />
                <Text style={[styles.speechStatusText, isListening && styles.speechStatusTextListening]}>
                  {speechStatusText}
                </Text>
              </View>
            )}

            {typedSpelling.length > 0 && (
              <TouchableOpacity
                style={styles.hearMyLettersRow}
                onPress={() => speakLettersOutLoud(typedSpelling)}
              >
                <Text style={styles.hearLettersLink}>🔊 Hear My Letters</Text>
              </TouchableOpacity>
            )}

            {/* Hear Word button right below input box (as in sketch) + Submit button */}
            <View style={styles.inputModeActionsRow}>
              <TouchableOpacity
                style={styles.hearInInputModeBtn}
                onPress={() => speakWord(currentWord, false)}
                activeOpacity={0.85}
              >
                <Text style={styles.hearMainEmoji}>🔊</Text>
                <Text style={styles.hearMainTitle}>Hear Word</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.submitNativeBtn,
                  !typedSpelling.trim() && styles.submitNativeBtnDisabled
                ]}
                onPress={() => handleCheckAnswer()}
                disabled={!typedSpelling.trim()}
                activeOpacity={0.85}
              >
                <Text style={styles.submitNativeBtnText}>Submit ✓</Text>
              </TouchableOpacity>
            </View>

            {/* Quick Clues Row while in Input Mode */}
            <View style={[styles.cluePillsRow, { marginTop: 12 }]}>
              <TouchableOpacity
                style={styles.cluePill}
                onPress={() => setActiveClueModal('definition')}
                activeOpacity={0.8}
              >
                <Text style={styles.cluePillText}>📘 Definition</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cluePill}
                onPress={() => setActiveClueModal('sentence')}
                activeOpacity={0.8}
              >
                <Text style={styles.cluePillText}>💬 Sentence</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cluePill}
                onPress={() => setActiveClueModal('hint')}
                activeOpacity={0.8}
              >
                <Text style={styles.cluePillText}>💡 Hint</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* STAGE 3: Post-Submission Display & Feedback */}
        {submitted && (
          <View
            style={[
              styles.spellingDisplayCard,
              isCorrect ? styles.displayCardCorrect : styles.displayCardWrong
            ]}
          >
            <View style={styles.displayTopRow}>
              <Text style={styles.displayLabel}>✋ YOUR SPELLING:</Text>
              <TouchableOpacity onPress={() => speakWord(currentWord, false)}>
                <Text style={styles.hearLettersLink}>🔊 Hear Word</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.letterBoxesWrap}>
              {typedSpelling.split('').map((ch, idx) => (
                <View key={idx} style={styles.typedTile}>
                  <Text style={styles.typedTileText}>
                    {ch === ' ' ? '␣' : ch.toUpperCase()}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Post-Submission Feedback Card */}
        {submitted && (
          <View
            style={[
              styles.feedbackCard,
              isCorrect ? styles.feedbackCorrect : styles.feedbackWrong
            ]}
          >
            <View style={styles.feedbackHeaderRow}>
              <Text style={styles.feedbackTitle}>
                {isCorrect ? '🎉 Correct Spelling!' : '❌ Almost! Keep Practicing!'}
              </Text>
              <View style={styles.pointsBadge}>
                <Text style={styles.pointsBadgeText}>+{lastPointsEarned} 🍯</Text>
              </View>
            </View>

            <View style={styles.officialAnswerRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.officialWordLabel}>CORRECT SPELLING:</Text>
                <Text style={styles.officialWordText}>{currentWord.word}</Text>
                {currentWord.altSpellings && currentWord.altSpellings.length > 0 && (
                  <Text style={styles.altSpellingNote}>
                    Also accepted: {currentWord.altSpellings.join(', ')}
                  </Text>
                )}
              </View>

              <TouchableOpacity
                style={styles.hearOfficialBtn}
                onPress={() => speakLettersOutLoud(currentWord.word)}
              >
                <Text style={styles.hearOfficialBtnText}>🔊 Hear Letters</Text>
              </TouchableOpacity>
            </View>

            {/* Letter-by-letter comparison when wrong */}
            {!isCorrect && (
              <View style={styles.diffContainer}>
                <Text style={styles.diffLabel}>LETTER-BY-LETTER COMPARISON:</Text>
                <View style={styles.diffRow}>
                  {computeLetterDiff(typedSpelling, currentWord.word).map((d, i) => (
                    <View
                      key={i}
                      style={[
                        styles.diffTile,
                        d.status === 'match'
                          ? styles.diffTileMatch
                          : d.status === 'wrong'
                          ? styles.diffTileWrong
                          : styles.diffTileMissing
                      ]}
                    >
                      <Text style={styles.diffTileText}>{d.char.toUpperCase()}</Text>
                    </View>
                  ))}
                </View>
                <Text style={styles.savedToReviewNote}>
                  📌 Saved to your Wrong Word Bank! Spell it right twice in Review to master it.
                </Text>
              </View>
            )}

            {/* Full Example Sentence & Online Dictionary Search Link */}
            <View style={styles.postAnswerSentenceBox}>
              <Text style={styles.postAnswerSentenceLabel}>EXAMPLE SENTENCE:</Text>
              <Text style={styles.postAnswerSentenceText}>"{currentWord.exampleSentence}"</Text>
              {/* Kids Category Compliance: External web link commented out */}
              {/*
              <TouchableOpacity
                style={styles.mwLinkBtn}
                onPress={() =>
                  Linking.openURL(
                    `https://www.google.com/search?q=define+${encodeURIComponent(currentWord.word)}`
                  )
                }
              >
                <Text style={styles.mwLinkText}>
                  🔗 Look up "{currentWord.word}" in Dictionary ↗
                </Text>
              </TouchableOpacity>
              */}
            </View>

            {/* Newly Unlocked Badges Toast */}
            {unlockedBadgeIds.length > 0 && (
              <View style={styles.badgeUnlockedBanner}>
                {unlockedBadgeIds.map((bid) => {
                  const b = BADGES.find((item) => item.id === bid);
                  if (!b) return null;
                  return (
                    <Text key={bid} style={styles.badgeUnlockedText}>
                      🏅 NEW BADGE UNLOCKED: {b.emoji} {b.title}!
                    </Text>
                  );
                })}
              </View>
            )}

            <TouchableOpacity style={styles.nextWordBtn} onPress={handleNextWord}>
              <Text style={styles.nextWordBtnText}>
                {currentIndex + 1 < words.length ? 'Next Word ▸' : 'See Round Results 🏆'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Google Ad Banner Slot (Shown on Initial Screen & Post-Answer Result Screen) */}
        {(!isAttempting || submitted) && <AdBanner variant="card" />}
      </ScrollView>

      {/* Pop-up Modal for Definition / Use in a Sentence / Hint */}
      <Modal
        visible={activeClueModal !== null}
        animationType="fade"
        transparent
        onRequestClose={() => {
          stopSpeaking();
          setActiveClueModal(null);
        }}
      >
        <View style={styles.clueModalOverlay}>
          <View style={styles.clueModalCard}>
            <View style={styles.clueModalHeader}>
              <Text style={styles.clueModalTitle}>
                {activeClueModal === 'definition'
                  ? '📘 Definition'
                  : activeClueModal === 'sentence'
                  ? '💬 Use in a Sentence'
                  : '💡 Spelling Hint'}
              </Text>
              <TouchableOpacity
                style={styles.clueModalCloseIcon}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                onPress={() => {
                  stopSpeaking();
                  setActiveClueModal(null);
                }}
              >
                <Text style={styles.clueModalCloseIconText}>✕</Text>
              </TouchableOpacity>
            </View>

            {activeClueModal === 'definition' && (
              <View style={styles.clueModalContentBox}>
                <Text style={styles.clueModalBodyText}>{currentWord.definition}</Text>
                <TouchableOpacity
                  style={styles.clueModalAudioBtn}
                  onPress={() => speakText(currentWord.definition, false)}
                >
                  <Text style={styles.clueModalAudioBtnText}>🔊 Hear Definition</Text>
                </TouchableOpacity>
              </View>
            )}

            {activeClueModal === 'sentence' && (
              <View style={styles.clueModalContentBox}>
                <Text style={[styles.clueModalBodyText, styles.clueModalItalic]}>
                  "{submitted ? currentWord.exampleSentence : currentWord.blankedSentence}"
                </Text>
                <TouchableOpacity
                  style={styles.clueModalAudioBtn}
                  onPress={() => {
                    const spokenSentence = submitted
                      ? currentWord.exampleSentence
                      : currentWord.blankedSentence.replace(/_{2,}/g, 'blank');
                    speakText(spokenSentence, false);
                  }}
                >
                  <Text style={styles.clueModalAudioBtnText}>🔊 Hear Sentence</Text>
                </TouchableOpacity>
              </View>
            )}

            {activeClueModal === 'hint' && (
              <View style={styles.clueModalContentBox}>
                <Text style={styles.clueModalBodyText}>
                  Starts with the letter{' '}
                  <Text style={styles.clueModalHighlight}>
                    "{currentWord.word[0].toUpperCase()}"
                  </Text>{' '}
                  and has{' '}
                  <Text style={styles.clueModalHighlight}>
                    {currentWord.word.length} characters
                  </Text>
                  .
                </Text>
                {(hasCapital || hasSpace || hasHyphen) && (
                  <View style={styles.hintTagsRow}>
                    {hasCapital && (
                      <View style={styles.noteChip}>
                        <Text style={styles.noteChipText}>Capitalized Word</Text>
                      </View>
                    )}
                    {hasSpace && (
                      <View style={styles.noteChip}>
                        <Text style={styles.noteChipText}>Contains a Space (2 Words)</Text>
                      </View>
                    )}
                    {hasHyphen && (
                      <View style={styles.noteChip}>
                        <Text style={styles.noteChipText}>Contains a Hyphen (-)</Text>
                      </View>
                    )}
                  </View>
                )}
              </View>
            )}

            <TouchableOpacity
              style={styles.clueModalDoneBtn}
              onPress={() => {
                stopSpeaking();
                setActiveClueModal(null);
              }}
            >
              <Text style={styles.clueModalDoneBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  outerWrap: {
    flex: 1,
    backgroundColor: theme.colors.background
  },
  stageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.headerBg,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border
  },
  exitBtn: {
    backgroundColor: theme.colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  exitBtnText: {
    color: theme.colors.headerText,
    fontWeight: '700',
    fontSize: 14
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 8
  },
  stageHeaderTitle: {
    color: theme.colors.headerText,
    fontWeight: '800',
    fontSize: 15
  },
  stageProgressText: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2
  },
  stageStatsRight: {
    flexDirection: 'row',
    gap: 6
  },
  stageStatPill: {
    backgroundColor: theme.colors.surface,
    color: theme.colors.chipText,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    fontSize: 13,
    fontWeight: '800'
  },
  container: {
    flex: 1
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 28,
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center'
  },
  pronouncerCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 16,
    ...theme.shadows.card
  },
  hearSingleMainBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.headerBg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: theme.radius.md,
    marginBottom: 14
  },
  hearMainEmoji: {
    fontSize: 22,
    marginRight: 8
  },
  hearMainTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.headerText
  },
  attemptActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
    width: '100%'
  },
  attemptTriggerBtn: {
    flex: 1.2,
    backgroundColor: theme.colors.cta,
    paddingVertical: 16,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadows.cta
  },
  attemptTriggerText: {
    fontSize: 17,
    fontWeight: '800',
    color: theme.colors.ctaText,
    letterSpacing: 0.3
  },
  voiceAttemptTriggerBtn: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: theme.colors.surfaceMuted,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingVertical: 16,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6
  },
  voiceAttemptTriggerText: {
    fontSize: 17,
    fontWeight: '800',
    color: theme.colors.brand
  },
  adBannerContainer: {
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: theme.colors.borderStrong,
    paddingVertical: 18,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8
  },
  adBadgePill: {
    backgroundColor: theme.colors.border,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginBottom: 4
  },
  adBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: theme.colors.textSecondary,
    letterSpacing: 0.8
  },
  adBannerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary
  },
  adBannerSub: {
    fontSize: 11,
    fontWeight: '600',
    color: theme.colors.textMuted,
    marginTop: 2
  },
  nativeInputCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 14,
    ...theme.shadows.card
  },
  nativeInputHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14
  },
  promptWithIconRow: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  nativeInputPrompt: {
    fontSize: 15.5,
    fontWeight: '800',
    color: theme.colors.brand
  },
  backToCluesBtn: {
    backgroundColor: theme.colors.surfaceTint,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.radius.sm
  },
  backToCluesText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textSecondary
  },
  nativeTextInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderWidth: 1.5,
    borderColor: theme.colors.borderStrong,
    borderRadius: theme.radius.md,
    paddingHorizontal: 14,
    marginBottom: 10
  },
  nativeTextInputWrapListening: {
    backgroundColor: theme.colors.infoSoft,
    borderColor: theme.colors.info
  },
  nativeTextInput: {
    flex: 1,
    fontSize: 22,
    fontWeight: '800',
    color: theme.colors.brand,
    paddingVertical: 14,
    letterSpacing: 1
  },
  clearInputBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: theme.colors.surfaceTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6
  },
  clearInputBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.textSecondary
  },
  voiceMicBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: theme.colors.surfaceTint,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8
  },
  voiceMicBtnActive: {
    backgroundColor: theme.colors.infoSoft,
    borderColor: theme.colors.info
  },
  speechStatusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceTint,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: theme.radius.sm,
    marginBottom: 10
  },
  speechStatusBannerListening: {
    backgroundColor: theme.colors.infoSoft,
    borderWidth: 1,
    borderColor: theme.colors.infoBorder
  },
  speechStatusText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textSecondary,
    flex: 1
  },
  speechStatusTextListening: {
    color: theme.colors.infoText
  },
  hearMyLettersRow: {
    alignSelf: 'flex-end',
    marginBottom: 10
  },
  inputModeActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6
  },
  hearInInputModeBtn: {
    flex: 1.15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.headerBg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: 15,
    paddingHorizontal: 12,
    borderRadius: theme.radius.md
  },
  submitNativeBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.success,
    paddingVertical: 15,
    paddingHorizontal: 12,
    borderRadius: theme.radius.md
  },
  submitNativeBtnDisabled: {
    backgroundColor: theme.colors.borderStrong
  },
  submitNativeBtnText: {
    fontSize: 17,
    fontWeight: '800',
    color: theme.colors.brandText
  },
  cluePillsRow: {
    flexDirection: 'row',
    gap: 8
  },
  cluePill: {
    flex: 1,
    paddingVertical: 11,
    paddingHorizontal: 8,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surfaceMuted,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center'
  },
  cluePillText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: theme.colors.brand,
    textAlign: 'center'
  },
  spellingDisplayCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: 16,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    marginBottom: 12,
    ...theme.shadows.card
  },
  displayCardCorrect: {
    borderColor: theme.colors.success,
    backgroundColor: theme.colors.successSoft
  },
  displayCardWrong: {
    borderColor: theme.colors.error,
    backgroundColor: theme.colors.errorSoft
  },
  displayTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10
  },
  displayLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textSecondary,
    letterSpacing: 0.4
  },
  hearLettersLink: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.ctaDark
  },
  letterBoxesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    minHeight: 48,
    alignItems: 'center'
  },
  typedTile: {
    minWidth: 38,
    height: 44,
    paddingHorizontal: 8,
    backgroundColor: theme.colors.ctaSoft,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.cta,
    justifyContent: 'center',
    alignItems: 'center'
  },
  typedTileText: {
    fontSize: 22,
    fontWeight: '800',
    color: theme.colors.brand
  },
  placeholderText: {
    fontSize: 16,
    color: theme.colors.textMuted,
    fontStyle: 'italic'
  },
  clueModalOverlay: {
    flex: 1,
    backgroundColor: theme.colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  clueModalCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: 22,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card
  },
  clueModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16
  },
  clueModalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: theme.colors.brand
  },
  clueModalCloseIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: theme.colors.surfaceTint,
    justifyContent: 'center',
    alignItems: 'center'
  },
  clueModalCloseIconText: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.textSecondary
  },
  clueModalContentBox: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.md,
    padding: 18,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 18
  },
  clueModalBodyText: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.colors.brand,
    lineHeight: 28
  },
  clueModalItalic: {
    fontStyle: 'italic'
  },
  clueModalHighlight: {
    fontWeight: '800',
    color: theme.colors.ctaSoftText
  },
  clueModalAudioBtn: {
    marginTop: 14,
    backgroundColor: theme.colors.ctaSoft,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.ctaSoftBorder,
    alignItems: 'center'
  },
  clueModalAudioBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.ctaSoftText
  },
  hintTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14
  },
  noteChip: {
    backgroundColor: theme.colors.surfaceTint,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.radius.sm
  },
  noteChipText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: theme.colors.brand
  },
  clueModalDoneBtn: {
    backgroundColor: theme.colors.cta,
    paddingVertical: 14,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    ...theme.shadows.cta
  },
  clueModalDoneBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.ctaText
  },
  feedbackCard: {
    borderRadius: theme.radius.lg,
    padding: 18,
    borderWidth: 1.5,
    marginTop: 4,
    ...theme.shadows.card
  },
  feedbackCorrect: {
    backgroundColor: theme.colors.successSoft,
    borderColor: theme.colors.success
  },
  feedbackWrong: {
    backgroundColor: theme.colors.errorSoft,
    borderColor: theme.colors.error
  },
  feedbackHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12
  },
  feedbackTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: theme.colors.brand
  },
  pointsBadge: {
    backgroundColor: theme.colors.ctaSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.ctaSoftBorder
  },
  pointsBadgeText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: theme.colors.ctaSoftText
  },
  officialAnswerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    padding: 14,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 10
  },
  officialWordLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.textSecondary
  },
  officialWordText: {
    fontSize: 25,
    fontWeight: '800',
    color: theme.colors.brand,
    letterSpacing: 0.6
  },
  altSpellingNote: {
    fontSize: 13,
    color: theme.colors.infoText,
    fontWeight: '700',
    marginTop: 2
  },
  hearOfficialBtn: {
    backgroundColor: theme.colors.ctaSoft,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.ctaSoftBorder
  },
  hearOfficialBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.ctaSoftText
  },
  diffContainer: {
    backgroundColor: theme.colors.surface,
    padding: 14,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 10
  },
  diffLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.textSecondary,
    marginBottom: 6
  },
  diffRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    marginBottom: 8
  },
  diffTile: {
    width: 32,
    height: 36,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center'
  },
  diffTileMatch: {
    backgroundColor: theme.colors.successSoft,
    borderWidth: 1,
    borderColor: theme.colors.success
  },
  diffTileWrong: {
    backgroundColor: theme.colors.errorSoft,
    borderWidth: 1,
    borderColor: theme.colors.error
  },
  diffTileMissing: {
    backgroundColor: theme.colors.ctaSoft,
    borderWidth: 1,
    borderColor: theme.colors.cta
  },
  diffTileText: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.brand
  },
  savedToReviewNote: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.errorText
  },
  postAnswerSentenceBox: {
    backgroundColor: theme.colors.surface,
    padding: 14,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 12
  },
  postAnswerSentenceLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.textSecondary,
    marginBottom: 4
  },
  postAnswerSentenceText: {
    fontSize: 15.5,
    fontWeight: '500',
    color: theme.colors.textPrimary,
    fontStyle: 'italic',
    lineHeight: 23,
    marginBottom: 8
  },
  mwLinkBtn: {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.infoSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.infoBorder
  },
  mwLinkText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.infoText
  },
  badgeUnlockedBanner: {
    backgroundColor: theme.colors.ctaSoft,
    padding: 10,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.ctaSoftBorder,
    marginBottom: 12,
    alignItems: 'center'
  },
  badgeUnlockedText: {
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.ctaSoftText
  },
  nextWordBtn: {
    backgroundColor: theme.colors.cta,
    paddingVertical: 15,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    ...theme.shadows.cta
  },
  nextWordBtnText: {
    fontSize: 17,
    fontWeight: '800',
    color: theme.colors.ctaText
  },
  emptyWrap: {
    flex: 1,
    backgroundColor: theme.colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.brand,
    marginBottom: 14
  },
  primaryBtn: {
    backgroundColor: theme.colors.cta,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    ...theme.shadows.cta
  },
  primaryBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.ctaText
  },
  summaryContent: {
    padding: 18,
    maxWidth: 600,
    width: '100%',
    alignSelf: 'center'
  },
  summaryCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: 24,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    ...theme.shadows.card
  },
  summaryEmoji: {
    fontSize: 50,
    marginBottom: 8
  },
  summaryTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: theme.colors.brand
  },
  summarySubtitle: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    fontWeight: '600',
    marginBottom: 18
  },
  summaryStatsRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
    marginBottom: 18
  },
  summaryStatBox: {
    flex: 1,
    backgroundColor: theme.colors.background,
    padding: 14,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center'
  },
  summaryStatValue: {
    fontSize: 22,
    fontWeight: '800',
    color: theme.colors.brand
  },
  summaryStatLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textSecondary,
    marginTop: 2
  },
  missedSection: {
    width: '100%',
    backgroundColor: theme.colors.errorSoft,
    borderRadius: theme.radius.md,
    padding: 14,
    borderWidth: 1,
    borderColor: theme.colors.errorBorder,
    marginBottom: 18
  },
  missedSectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.errorText,
    marginBottom: 10
  },
  missedItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    padding: 12,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 8
  },
  missedItemWord: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.brand
  },
  missedItemDef: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginTop: 2
  },
  miniAudioBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.ctaSoft,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8
  },
  miniAudioText: {
    fontSize: 16
  },
  retryMissedBtn: {
    backgroundColor: theme.colors.error,
    paddingVertical: 13,
    borderRadius: theme.radius.sm,
    alignItems: 'center',
    marginTop: 6
  },
  retryMissedBtnText: {
    color: theme.colors.brandText,
    fontSize: 14,
    fontWeight: '800'
  },
  perfectBox: {
    backgroundColor: theme.colors.successSoft,
    padding: 14,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.successBorder,
    marginBottom: 18,
    width: '100%'
  },
  perfectText: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.successText,
    textAlign: 'center'
  }
});
