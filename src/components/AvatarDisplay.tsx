import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { getCatalogItemById } from '../data/shopCatalog';
import { CharacterCustomization } from '../types/spelling';
import { ShopBackgrounds } from './ShopBackgrounds';
import { ShopFrames } from './ShopFrames';

interface AvatarDisplayProps {
  characterId?: string;
  backgroundId?: string;
  frameId?: string;
  customization?: Partial<CharacterCustomization> | null;
  size?: number;
}

/**
 * 3-Layer Avatar Renderer:
 *   Layer 1 (zIndex: 1): SVG Vector Background (or PNG if imageSource provided)
 *   Layer 2 (zIndex: 2): Character skin transparent PNG (resizeMode="contain")
 *   Layer 3 (zIndex: 3): SVG Vector Frame overlay (or PNG if imageSource provided)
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
      {/* Layer 1: Vector SVG Background */}
      <View style={[styles.layer, styles.bgLayer]}>
        {bgItem?.imageSource ? (
          <Image source={bgItem.imageSource} style={styles.fullImage} resizeMode="cover" />
        ) : (
          <ShopBackgrounds backgroundId={resolvedBgId} />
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

      {/* Layer 3: Vector SVG Frame Overlay */}
      <View pointerEvents="none" style={[styles.layer, styles.frameLayer]}>
        {frameItem?.imageSource ? (
          <Image source={frameItem.imageSource} style={styles.fullImage} resizeMode="stretch" />
        ) : (
          <ShopFrames frameId={resolvedFrameId} />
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
});
