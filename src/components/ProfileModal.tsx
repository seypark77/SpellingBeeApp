import React, { useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { CharacterAvatar } from './CharacterAvatar';
import { theme } from '../theme/theme';
import { SpellerProfile } from '../types/spelling';
import { AVATAR_OPTIONS, getBeeRank } from '../utils/spellingUtils';

interface ProfileModalProps {
  visible: boolean;
  profiles: SpellerProfile[];
  activeProfileId: number;
  onClose: () => void;
  onSelectProfile: (profileId: number) => void;
  onCreateProfile: (name: string, avatar: string, grade: string) => void;
  onDeleteProfile: (profileId: number) => void;
}

const GRADE_OPTIONS = [
  { label: '🐝 Beginner', value: 'Level 1 • Beginner (One Bee)' },
  { label: '🐝🐝 Intermediate', value: 'Level 2 • Intermediate (Two Bee)' },
  { label: '🐝🐝🐝 Advanced', value: 'Level 3 • Advanced (Three Bee)' }
];

export const ProfileModal: React.FC<ProfileModalProps> = ({
  visible,
  profiles,
  activeProfileId,
  onClose,
  onSelectProfile,
  onCreateProfile,
  onDeleteProfile
}) => {
  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState('🐝');
  const [selectedGrade, setSelectedGrade] = useState(GRADE_OPTIONS[1].value);

  const handleCreate = () => {
    if (!newName.trim()) return;
    onCreateProfile(newName.trim(), selectedAvatar, selectedGrade);
    setNewName('');
    setSelectedAvatar('🐝');
    setIsCreating(false);
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.headerRow}>
            <Text style={styles.headerEmoji}>👤</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          {!isCreating ? (
            <>
              <ScrollView style={styles.listScroll}>
                {profiles.map((prof) => {
                  const isActive = prof.id === activeProfileId;
                  const rank = getBeeRank(prof.honeyPoints);
                  return (
                    <TouchableOpacity
                      key={prof.id}
                      style={[styles.profileItem, isActive && styles.profileItemActive]}
                      onPress={() => {
                        onSelectProfile(prof.id);
                        onClose();
                      }}
                    >
                      <View style={styles.avatarCircle}>
                        <CharacterAvatar
                          customization={prof.customization}
                          size={42}
                          showBackdrop={false}
                        />
                      </View>
                      <View style={styles.profileInfo}>
                        <View style={styles.nameRow}>
                          <Text style={styles.profileName}>{prof.name}</Text>
                          {isActive && <Text style={styles.activeCheck}>✅</Text>}
                        </View>
                        <Text style={styles.profileStats}>
                          {rank.emoji}  •  🍯 {prof.honeyPoints}  •  🔥 {prof.bestStreak}  •  ✅{' '}
                          {prof.totalCorrect}
                        </Text>
                      </View>
                      {profiles.length > 1 && (
                        <TouchableOpacity
                          style={styles.deleteBtn}
                          onPress={() => onDeleteProfile(prof.id)}
                        >
                          <Text style={styles.deleteBtnText}>🗑️</Text>
                        </TouchableOpacity>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <TouchableOpacity
                style={styles.addProfileBtn}
                onPress={() => setIsCreating(true)}
              >
                <Text style={styles.addProfileBtnText}>➕</Text>
              </TouchableOpacity>
            </>
          ) : (
            <View style={styles.createForm}>
              <TextInput
                style={styles.input}
                value={newName}
                onChangeText={setNewName}
                placeholder="👤 Name..."
                placeholderTextColor="#94A3B8"
                autoFocus
              />

              <View style={styles.avatarGrid}>
                {AVATAR_OPTIONS.map((av) => (
                  <TouchableOpacity
                    key={av}
                    style={[
                      styles.avatarChoice,
                      selectedAvatar === av && styles.avatarChoiceSelected
                    ]}
                    onPress={() => setSelectedAvatar(av)}
                  >
                    <Text style={styles.avatarChoiceEmoji}>{av}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.gradeList}>
                {GRADE_OPTIONS.map((gr) => (
                  <TouchableOpacity
                    key={gr.value}
                    style={[
                      styles.gradeOption,
                      selectedGrade === gr.value && styles.gradeOptionSelected
                    ]}
                    onPress={() => setSelectedGrade(gr.value)}
                  >
                    <Text
                      style={[
                        styles.gradeOptionText,
                        selectedGrade === gr.value && styles.gradeOptionTextSelected
                      ]}
                    >
                      {gr.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.formActions}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => setIsCreating(false)}
                >
                  <Text style={styles.cancelBtnText}>↩️</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.saveBtn, !newName.trim() && styles.disabledBtn]}
                  disabled={!newName.trim()}
                  onPress={handleCreate}
                >
                  <Text style={styles.saveBtnText}>✓</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: theme.colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16
  },
  card: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '88%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: 22,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14
  },
  headerEmoji: {
    fontSize: 32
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
  listScroll: {
    maxHeight: 320,
    marginBottom: 14
  },
  profileItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surfaceMuted,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 10
  },
  profileItemActive: {
    backgroundColor: theme.colors.ctaSoft,
    borderColor: theme.colors.cta
  },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.ctaSoft,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    borderWidth: 1,
    borderColor: theme.colors.ctaSoftBorder
  },
  avatarEmoji: {
    fontSize: 26
  },
  profileInfo: {
    flex: 1
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4
  },
  profileName: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.brand
  },
  activeCheck: {
    fontSize: 17
  },
  profileStats: {
    fontSize: 13.5,
    color: theme.colors.textPrimary,
    fontWeight: '700'
  },
  deleteBtn: {
    padding: 8,
    marginLeft: 6
  },
  deleteBtnText: {
    fontSize: 18
  },
  addProfileBtn: {
    backgroundColor: theme.colors.headerBg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: 14,
    borderRadius: theme.radius.md,
    alignItems: 'center'
  },
  addProfileBtnText: {
    fontSize: 22
  },
  createForm: {
    marginTop: 4
  },
  input: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1.5,
    borderColor: theme.colors.borderStrong,
    borderRadius: theme.radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 17,
    color: theme.colors.brand,
    fontWeight: '700',
    marginBottom: 14
  },
  avatarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 14,
    justifyContent: 'center'
  },
  avatarChoice: {
    width: 48,
    height: 48,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surfaceMuted,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    justifyContent: 'center',
    alignItems: 'center'
  },
  avatarChoiceSelected: {
    backgroundColor: theme.colors.ctaSoft,
    borderColor: theme.colors.cta
  },
  avatarChoiceEmoji: {
    fontSize: 24
  },
  gradeList: {
    gap: 8,
    marginBottom: 16
  },
  gradeOption: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surfaceMuted,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    alignItems: 'center'
  },
  gradeOptionSelected: {
    backgroundColor: theme.colors.ctaSoft,
    borderColor: theme.colors.cta
  },
  gradeOptionText: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary
  },
  gradeOptionTextSelected: {
    color: theme.colors.ctaSoftText,
    fontWeight: '800'
  },
  formActions: {
    flexDirection: 'row',
    gap: 10
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surfaceTint,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  cancelBtnText: {
    fontSize: 20
  },
  saveBtn: {
    flex: 1.5,
    paddingVertical: 14,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.cta,
    alignItems: 'center',
    ...theme.shadows.cta
  },
  saveBtnText: {
    fontSize: 20,
    fontWeight: '800',
    color: theme.colors.ctaText
  },
  disabledBtn: {
    opacity: 0.45
  }
});
