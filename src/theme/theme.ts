import { Platform } from 'react-native';

/**
 * Soft Peach & Honey Design System (A-1)
 * Warm, gentle, eye-friendly palette for upper-elementary to middle-school learners.
 * Replaces harsh black/navy with soft peach (#FFEDD5) & warm cocoa (#7C2D12).
 */
export const theme = {
  colors: {
    // Primary Background
    background: '#FFFBF7',

    // Header & Navigation Bar (Soft Peach)
    headerBg: '#FFEDD5',
    headerText: '#7C2D12',

    // Surfaces & Borders
    surface: '#FFFFFF',
    surfaceMuted: '#FFF7ED',
    surfaceTint: '#FFF7ED',
    border: '#FDE6CD',
    borderStrong: '#FBD3A8',

    // Brand / Primary Accent (Soft Peach & Cocoa)
    brand: '#7C2D12',
    brandLight: '#9A3412',
    brandText: '#FFFFFF',

    // Emphasis / Action Button (CTA)
    cta: '#F59E0B',
    ctaDark: '#D97706',
    ctaText: '#FFFFFF',
    ctaSoft: '#FFF7ED',
    ctaSoftBorder: '#FDE6CD',
    ctaSoftText: '#9A3412',

    // Hint Chips / Secondary Highlights
    chipBg: '#FFF7ED',
    chipText: '#9A3412',

    // Typography
    textHeading: '#7C2D12',
    textPrimary: '#44403C',
    textSecondary: '#78716C',
    textMuted: '#A8A29E',

    // Semantic Feedback
    success: '#10B981',
    successDark: '#059669',
    successSoft: '#ECFDF5',
    successBorder: '#A7F3D0',
    successText: '#065F46',

    error: '#EF4444',
    errorDark: '#DC2626',
    errorSoft: '#FEF2F2',
    errorBorder: '#FECACA',
    errorText: '#991B1B',

    // Voice / Info Accent
    info: '#0EA5E9',
    infoSoft: '#F0F9FF',
    infoBorder: '#BAE6FD',
    infoText: '#0369A1',

    // Modal Backdrop
    overlay: 'rgba(68, 64, 60, 0.45)',
  },
  radius: {
    sm: 14,
    md: 14,
    lg: 16,
    pill: 999,
  },
  spacing: {
    xs: 6,
    sm: 10,
    md: 14,
    lg: 18,
    xl: 24,
  },
  shadows: {
    card: Platform.select({
      web: {
        boxShadow: '0px 2px 10px rgba(124, 45, 18, 0.05)',
      },
      default: {
        shadowColor: '#7C2D12',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
      },
    }) as any,
    cta: Platform.select({
      web: {
        boxShadow: '0px 3px 10px rgba(245, 158, 11, 0.22)',
      },
      default: {
        shadowColor: '#F59E0B',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.2,
        shadowRadius: 6,
        elevation: 3,
      },
    }) as any,
  },
} as const;
