import React, { useId } from 'react';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

interface ShopBackgroundsProps {
  backgroundId?: string;
}

/**
 * Vector SVG Background Illustrations (512x512 responsive viewBox)
 * Supports:
 * - bg_peach_cream / soft_peach
 * - bg_sky_breeze / sky_breeze
 * - bg_mint_meadow / mint_meadow
 * - bg_lavender_dream / lavender
 * - bg_starry_night / starry_night
 */
export const ShopBackgrounds: React.FC<ShopBackgroundsProps> = ({
  backgroundId = 'bg_peach_cream',
}) => {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, '');
  const gradId = `bgGrad_${uid}`;
  const glowId = `bgGlow_${uid}`;

  switch (backgroundId) {
    case 'bg_sky_breeze':
    case 'sky_breeze':
      return (
        <Svg width="100%" height="100%" viewBox="0 0 512 512" preserveAspectRatio="xMidYMid slice">
          <Defs>
            <LinearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="#BAE6FD" />
              <Stop offset="55%" stopColor="#E0F2FE" />
              <Stop offset="100%" stopColor="#F0F9FF" />
            </LinearGradient>
            <RadialGradient id={glowId} cx="78%" cy="20%" r="40%">
              <Stop offset="0%" stopColor="#FEF08A" stopOpacity="0.85" />
              <Stop offset="100%" stopColor="#FEF08A" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect width="512" height="512" fill={`url(#${gradId})`} />
          <Circle cx="400" cy="100" r="160" fill={`url(#${glowId})`} />
          <Circle cx="400" cy="100" r="46" fill="#FDE68A" opacity="0.85" />

          {/* Back Cloud */}
          <G fill="#FFFFFF" opacity="0.65">
            <Circle cx="120" cy="150" r="46" />
            <Circle cx="165" cy="135" r="56" />
            <Circle cx="215" cy="152" r="42" />
            <Rect x="105" y="150" width="125" height="46" rx="23" />
          </G>

          {/* Soft Rolling Bottom Clouds */}
          <G fill="#FFFFFF" opacity="0.9">
            <Circle cx="70" cy="445" r="70" />
            <Circle cx="160" cy="425" r="82" />
            <Circle cx="275" cy="440" r="76" />
            <Circle cx="385" cy="420" r="88" />
            <Circle cx="465" cy="450" r="65" />
            <Rect x="0" y="440" width="512" height="80" />
          </G>

          {/* Tiny Sparkles */}
          <Path d="M88 86 L93 99 L106 104 L93 109 L88 122 L83 109 L70 104 L83 99 Z" fill="#FFFFFF" opacity="0.8" />
          <Circle cx="315" cy="82" r="6" fill="#FFFFFF" opacity="0.7" />
        </Svg>
      );

    case 'bg_mint_meadow':
    case 'mint_meadow':
      return (
        <Svg width="100%" height="100%" viewBox="0 0 512 512" preserveAspectRatio="xMidYMid slice">
          <Defs>
            <LinearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#ECFDF5" />
              <Stop offset="55%" stopColor="#D1FAE5" />
              <Stop offset="100%" stopColor="#A7F3D0" />
            </LinearGradient>
            <RadialGradient id={glowId} cx="50%" cy="35%" r="50%">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.8" />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect width="512" height="512" fill={`url(#${gradId})`} />
          <Circle cx="256" cy="180" r="190" fill={`url(#${glowId})`} />

          {/* Rolling Mint Hills */}
          <Path d="M0 390 Q140 330 280 390 T512 375 L512 512 L0 512 Z" fill="#6EE7B7" opacity="0.45" />
          <Path d="M0 430 Q180 375 350 430 T512 415 L512 512 L0 512 Z" fill="#34D399" opacity="0.35" />

          {/* Botanical Leaves Left & Right */}
          <G opacity="0.45" fill="#10B981">
            <Ellipse cx="52" cy="120" rx="22" ry="44" transform="rotate(-25 52 120)" />
            <Ellipse cx="88" cy="152" rx="16" ry="34" transform="rotate(20 88 152)" />
            <Ellipse cx="458" cy="135" rx="20" ry="42" transform="rotate(30 458 135)" />
            <Ellipse cx="425" cy="168" rx="15" ry="30" transform="rotate(-20 425 168)" />
          </G>

          {/* Soft Bokeh Dots */}
          <Circle cx="135" cy="90" r="18" fill="#FFFFFF" opacity="0.55" />
          <Circle cx="385" cy="92" r="12" fill="#FFFFFF" opacity="0.6" />
          <Circle cx="440" cy="270" r="24" fill="#FFFFFF" opacity="0.35" />
        </Svg>
      );

    case 'bg_lavender_dream':
    case 'lavender':
      return (
        <Svg width="100%" height="100%" viewBox="0 0 512 512" preserveAspectRatio="xMidYMid slice">
          <Defs>
            <LinearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#FAF5FF" />
              <Stop offset="50%" stopColor="#EDE9FE" />
              <Stop offset="100%" stopColor="#DDD6FE" />
            </LinearGradient>
            <RadialGradient id={glowId} cx="50%" cy="45%" r="48%">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect width="512" height="512" fill={`url(#${gradId})`} />
          <Circle cx="256" cy="230" r="200" fill={`url(#${glowId})`} />

          {/* Pastel Bokeh Orbs */}
          <Circle cx="95" cy="120" r="44" fill="#C4B5FD" opacity="0.3" />
          <Circle cx="425" cy="145" r="56" fill="#F9A8D4" opacity="0.24" />
          <Circle cx="82" cy="375" r="52" fill="#A78BFA" opacity="0.2" />
          <Circle cx="430" cy="385" r="40" fill="#C4B5FD" opacity="0.28" />

          {/* Dreamy 4-Point Sparkles */}
          <Path d="M110 80 L116 96 L132 102 L116 108 L110 124 L104 108 L88 102 L104 96 Z" fill="#FFFFFF" opacity="0.9" />
          <Path d="M402 88 L407 100 L419 105 L407 110 L402 122 L397 110 L385 105 L397 100 Z" fill="#FDE68A" opacity="0.9" />
          <Path d="M432 270 L436 280 L446 284 L436 288 L432 298 L428 288 L418 284 L428 280 Z" fill="#FFFFFF" opacity="0.8" />
          <Circle cx="76" cy="235" r="7" fill="#FFFFFF" opacity="0.75" />
        </Svg>
      );

    case 'bg_starry_night':
    case 'starry_night':
      return (
        <Svg width="100%" height="100%" viewBox="0 0 512 512" preserveAspectRatio="xMidYMid slice">
          <Defs>
            <LinearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#0F172A" />
              <Stop offset="55%" stopColor="#1E293B" />
              <Stop offset="100%" stopColor="#312E81" />
            </LinearGradient>
            <RadialGradient id={glowId} cx="75%" cy="22%" r="36%">
              <Stop offset="0%" stopColor="#FDE68A" stopOpacity="0.38" />
              <Stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect width="512" height="512" fill={`url(#${gradId})`} />
          <Circle cx="385" cy="112" r="150" fill={`url(#${glowId})`} />

          {/* Glowing Crescent Moon */}
          <Path
            d="M398 72 A42 42 0 1 0 434 134 A34 34 0 1 1 398 72 Z"
            fill="#FDE68A"
          />

          {/* Twinkling Stars */}
          <Path d="M98 84 L104 99 L119 105 L104 111 L98 126 L92 111 L77 105 L92 99 Z" fill="#FDE68A" />
          <Path d="M168 148 L172 158 L182 162 L172 166 L168 176 L164 166 L154 162 L164 158 Z" fill="#FFFFFF" opacity="0.85" />
          <Path d="M430 236 L435 248 L447 253 L435 258 L430 270 L425 258 L413 253 L425 248 Z" fill="#FDE68A" opacity="0.9" />
          <Path d="M72 288 L76 298 L86 302 L76 306 L72 316 L68 306 L58 302 L68 298 Z" fill="#93C5FD" opacity="0.85" />

          {/* Stardust Dots */}
          <Circle cx="240" cy="68" r="4" fill="#FFFFFF" opacity="0.7" />
          <Circle cx="305" cy="110" r="3" fill="#FDE68A" opacity="0.8" />
          <Circle cx="130" cy="230" r="3.5" fill="#FFFFFF" opacity="0.55" />
          <Circle cx="448" cy="360" r="4" fill="#FFFFFF" opacity="0.6" />
          <Circle cx="90" cy="400" r="5" fill="#FDE68A" opacity="0.45" />
        </Svg>
      );

    case 'bg_peach_cream':
    case 'soft_peach':
    default:
      return (
        <Svg width="100%" height="100%" viewBox="0 0 512 512" preserveAspectRatio="xMidYMid slice">
          <Defs>
            <LinearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#FFFBF7" />
              <Stop offset="55%" stopColor="#FFF7ED" />
              <Stop offset="100%" stopColor="#FFEDD5" />
            </LinearGradient>
            <RadialGradient id={glowId} cx="50%" cy="42%" r="50%">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect width="512" height="512" fill={`url(#${gradId})`} />
          <Circle cx="256" cy="215" r="210" fill={`url(#${glowId})`} />

          {/* Subtle Honeycomb Hexagons */}
          <G fill="#FDBA74" opacity="0.22">
            <Polygon points="95,70 125,87 125,121 95,138 65,121 65,87" />
            <Polygon points="158,105 188,122 188,156 158,173 128,156 128,122" />
            <Polygon points="420,350 450,367 450,401 420,418 390,401 390,367" />
          </G>

          {/* Soft Pastel Light Orbs */}
          <Circle cx="410" cy="110" r="48" fill="#FED7AA" opacity="0.35" />
          <Circle cx="88" cy="370" r="54" fill="#FDE68A" opacity="0.3" />
          <Circle cx="365" cy="150" r="14" fill="#FFFFFF" opacity="0.7" />
        </Svg>
      );
  }
};
