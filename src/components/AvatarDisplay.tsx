import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { getCatalogItemById } from '../data/shopCatalog';
import { CharacterCustomization } from '../types/spelling';

interface AvatarDisplayProps {
  characterId?: string;
  backgroundId?: string;
  frameId?: string;
  customization?: Partial<CharacterCustomization> | null;
  size?: number;
}

/**
 * 3-Layer Avatar Renderer:
 *   Layer 1 (zIndex: 1): Background image or soft tinted backdrop
 *   Layer 2 (zIndex: 2): Character skin transparent PNG (resizeMode="contain")
 *   Layer 3 (zIndex: 3): Frame overlay (PNG or styled border crest)
 *
 * Reusable across Shop (size: 160), Home (size: 96), Result Screen, and Header/TabBar.
 */
export const AvatarDisplay: React.FC<AvatarDisplayProps> = ({
  characterId,
  backgroundId,
  frameId,
  customization,
  size = 96,
}) => {
  const resolvedCharId = characterId || customization?.characterId || 'char_student';
  const resolvedBgId = backgroundId || customization?.backgroundId || 'bg_peach_cream';
  const resolvedFrameId = frameId || customization?.frameId || 'frame_none';

  const charItem = getCatalogItemById(resolvedCharId) || getCatalogItemById('char_student');
  const bgItem = getCatalogItemById(resolvedBgId) || getCatalogItemById('bg_peach_cream');
  const frameItem = getCatalogItemById(resolvedFrameId) || getCatalogItemById('frame_none');

  const borderRadius = Math.round(size * 0.22);
  const frameWidth = resolvedFrameId === 'frame_none' ? Math.max(1.5, size * 0.025) : Math.max(2.5, size * 0.05);
  const frameColor = frameItem?.frameColor || '#FDE6CD';

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius,
        },
      ]}
    >
      {/* Layer 1: Background */}
      <View
        style={[
          styles.layer,
          styles.bgLayer,
          {
            backgroundColor: bgItem?.bgColor || '#FFF7ED',
          },
        ]}
      >
        {bgItem?.imageSource ? (
          <Image source={bgItem.imageSource} style={styles.fullImage} resizeMode="cover" />
        ) : (
          <View
            style={[
              styles.bgAccentOrb,
              {
                width: size * 0.78,
                height: size * 0.78,
                borderRadius: size * 0.39,
                backgroundColor: bgItem?.bgAccentColor || '#FFEDD5',
              },
            ]}
          />
        )}
      </View>

      {/* Layer 2: Character Skin */}
      <View style={[styles.layer, styles.charLayer]}>
        {charItem?.imageSource ? (
          <Image
            source={charItem.imageSource}
            style={styles.charImage}
            resizeMode="contain"
          />
        ) : (
          <Text style={{ fontSize: Math.round(size * 0.52) }}>
            {charItem?.fallbackEmoji || '🐝'}
          </Text>
        )}
      </View>

      {/* Layer 3: Frame Overlay */}
      <View
        pointerEvents="none"
        style={[
          styles.layer,
          styles.frameLayer,
          {
            borderRadius,
            borderWidth: frameWidth,
            borderColor: frameColor,
          },
        ]}
      >
        {frameItem?.imageSource ? (
          <Image source={frameItem.imageSource} style={styles.fullImage} resizeMode="stretch" />
        ) : (
          frameItem?.frameBadge &&
          size >= 64 && (
            <View
              style={[
                styles.frameCornerBadge,
                {
                  backgroundColor: frameColor,
                  paddingHorizontal: Math.max(4, size * 0.045),
                  paddingVertical: Math.max(2, size * 0.02),
                  borderRadius: Math.max(6, size * 0.08),
                },
              ]}
            >
              <Text style={{ fontSize: Math.max(10, Math.round(size * 0.13)) }}>
                {frameItem.frameBadge}
              </Text>
            </View>
          )
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#FFF7ED',
  },
  layer: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  bgLayer: {
    zIndex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bgAccentOrb: {
    opacity: 0.85,
  },
  charLayer: {
    zIndex: 2,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingTop: '4%',
    paddingHorizontal: '4%',
  },
  charImage: {
    width: '100%',
    height: '100%',
  },
  fullImage: {
    width: '100%',
    height: '100%',
  },
  frameLayer: {
    zIndex: 3,
  },
  frameCornerBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
