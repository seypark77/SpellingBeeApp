import React, { useId } from 'react';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
} from 'react-native-svg';

interface ShopFramesProps {
  frameId?: string;
}

/**
 * Transparent-Center Decorative Vector Frames (512x512 responsive viewBox)
 * Supports:
 * - frame_none / soft_peach (Classic Soft Peach)
 * - frame_honey_gold / honey_gold (Honeycomb Gold)
 * - frame_emerald / botanical_mint (Botanical Mint)
 * - frame_royal_violet / starry_navy (Starry Navy)
 * - frame_champion / champion_crown (Champion Crown Gold)
 */
export const ShopFrames: React.FC<ShopFramesProps> = ({ frameId = 'frame_none' }) => {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, '');
  const strokeGradId = `frameStroke_${uid}`;

  switch (frameId) {
    case 'frame_honey_gold':
    case 'honey_gold':
      return (
        <Svg width="100%" height="100%" viewBox="0 0 512 512" fill="none">
          <Defs>
            <LinearGradient id={strokeGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#FBBF24" />
              <Stop offset="50%" stopColor="#F59E0B" />
              <Stop offset="100%" stopColor="#D97706" />
            </LinearGradient>
          </Defs>
          {/* Outer & Inner Clean Border */}
          <Rect
            x="10"
            y="10"
            width="492"
            height="492"
            rx="106"
            stroke={`url(#${strokeGradId})`}
            strokeWidth="20"
          />
          <Rect
            x="24"
            y="24"
            width="464"
            height="464"
            rx="94"
            stroke="#FEF3C7"
            strokeWidth="4"
            opacity="0.85"
          />
          {/* Honeycomb Hexagons at Top-Right & Bottom-Left */}
          <G fill="#F59E0B" stroke="#FFFFFF" strokeWidth="4">
            <Polygon points="440,34 466,49 466,79 440,94 414,79 414,49" />
            <Polygon points="72,418 98,433 98,463 72,478 46,463 46,433" />
          </G>
          <Circle cx="440" cy="64" r="9" fill="#FEF3C7" />
          <Circle cx="72" cy="448" r="9" fill="#FEF3C7" />
        </Svg>
      );

    case 'frame_emerald':
    case 'botanical_mint':
      return (
        <Svg width="100%" height="100%" viewBox="0 0 512 512" fill="none">
          <Defs>
            <LinearGradient id={strokeGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#34D399" />
              <Stop offset="100%" stopColor="#059669" />
            </LinearGradient>
          </Defs>
          <Rect
            x="10"
            y="10"
            width="492"
            height="492"
            rx="106"
            stroke={`url(#${strokeGradId})`}
            strokeWidth="18"
          />
          <Rect
            x="24"
            y="24"
            width="464"
            height="464"
            rx="94"
            stroke="#D1FAE5"
            strokeWidth="4"
            opacity="0.9"
          />
          {/* Botanical Leaves at Corners */}
          <G fill="#10B981" stroke="#FFFFFF" strokeWidth="3.5">
            <Ellipse cx="58" cy="66" rx="16" ry="30" transform="rotate(-40 58 66)" />
            <Ellipse cx="88" cy="48" rx="13" ry="24" transform="rotate(15 88 48)" />
            <Ellipse cx="454" cy="446" rx="16" ry="30" transform="rotate(-40 454 446)" />
            <Ellipse cx="424" cy="464" rx="13" ry="24" transform="rotate(15 424 464)" />
          </G>
          <Circle cx="448" cy="64" r="8" fill="#A7F3D0" stroke="#059669" strokeWidth="3" />
        </Svg>
      );

    case 'frame_royal_violet':
    case 'starry_navy':
      return (
        <Svg width="100%" height="100%" viewBox="0 0 512 512" fill="none">
          <Defs>
            <LinearGradient id={strokeGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#312E81" />
              <Stop offset="50%" stopColor="#4338CA" />
              <Stop offset="100%" stopColor="#1E293B" />
            </LinearGradient>
          </Defs>
          <Rect
            x="10"
            y="10"
            width="492"
            height="492"
            rx="106"
            stroke={`url(#${strokeGradId})`}
            strokeWidth="20"
          />
          <Rect
            x="24"
            y="24"
            width="464"
            height="464"
            rx="94"
            stroke="#C7D2FE"
            strokeWidth="3.5"
            opacity="0.85"
          />
          {/* Starry Sparkles */}
          <Path
            d="M442 36 L449 56 L469 63 L449 70 L442 90 L435 70 L415 63 L435 56 Z"
            fill="#FDE68A"
            stroke="#312E81"
            strokeWidth="3"
          />
          <Path
            d="M70 422 L76 439 L93 445 L76 451 L70 468 L64 451 L47 445 L64 439 Z"
            fill="#FDE68A"
            stroke="#312E81"
            strokeWidth="3"
          />
          <Circle cx="70" cy="64" r="6" fill="#E0E7FF" />
          <Circle cx="442" cy="448" r="6" fill="#E0E7FF" />
        </Svg>
      );

    case 'frame_champion':
    case 'champion_crown':
      return (
        <Svg width="100%" height="100%" viewBox="0 0 512 512" fill="none">
          <Defs>
            <LinearGradient id={strokeGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#FDE047" />
              <Stop offset="45%" stopColor="#F59E0B" />
              <Stop offset="100%" stopColor="#B45309" />
            </LinearGradient>
          </Defs>
          <Rect
            x="10"
            y="10"
            width="492"
            height="492"
            rx="106"
            stroke={`url(#${strokeGradId})`}
            strokeWidth="22"
          />
          <Rect
            x="25"
            y="25"
            width="462"
            height="462"
            rx="93"
            stroke="#FFFBEB"
            strokeWidth="4"
          />
          {/* Top-Center Champion Crown Crest */}
          <G transform="translate(196, 2)">
            <Path
              d="M14 58 L22 20 L46 40 L60 12 L74 40 L98 20 L106 58 Z"
              fill="#FBBF24"
              stroke="#7C2D12"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <Rect
              x="14"
              y="56"
              width="92"
              height="14"
              rx="6"
              fill="#D97706"
              stroke="#7C2D12"
              strokeWidth="4"
            />
            <Circle cx="60" cy="10" r="6" fill="#FEF08A" stroke="#7C2D12" strokeWidth="3" />
            <Circle cx="20" cy="18" r="5" fill="#FEF08A" stroke="#7C2D12" strokeWidth="3" />
            <Circle cx="100" cy="18" r="5" fill="#FEF08A" stroke="#7C2D12" strokeWidth="3" />
          </G>
          {/* Corner Sparkles */}
          <Path d="M68 424 L74 438 L88 444 L74 450 L68 464 L62 450 L48 444 L62 438 Z" fill="#FEF08A" />
          <Path d="M444 424 L450 438 L464 444 L450 450 L444 464 L438 450 L424 444 L438 438 Z" fill="#FEF08A" />
        </Svg>
      );

    case 'frame_none':
    case 'soft_peach':
    default:
      return (
        <Svg width="100%" height="100%" viewBox="0 0 512 512" fill="none">
          <Rect
            x="6"
            y="6"
            width="500"
            height="500"
            rx="108"
            stroke="#FDE6CD"
            strokeWidth="12"
          />
          <Rect
            x="14"
            y="14"
            width="484"
            height="484"
            rx="100"
            stroke="#FFFFFF"
            strokeWidth="3"
            opacity="0.7"
          />
        </Svg>
      );
  }
};
