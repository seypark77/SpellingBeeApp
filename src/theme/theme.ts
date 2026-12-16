import { Platform } from 'react-native';

/**
 * Modern Honey & Navy Design System
 * Tailored for upper-elementary to middle-school learners.
 * Follows the 60-30-10 color rule:
 * - 60% Warm Off-White Background (#FAF8F5)
 * - 30% Clean White Cards (#FFFFFF) & Navy/Slate Typography (#1E293B / #334155)
 * - 10% Honey Amber CTA Accents (#F59E0B)
 */
export const theme = {
  colors: {
    // 60% Primary Background
    background: '#FAF8F5',

    // 30% Surfaces & Borders
    surface: '#FFFFFF',
    surfaceMuted: '#F8FAFC',
    surfaceTint: '#F1F5F9',
    border: '#E2E8F0',
    borderStrong: '#CBD5E1',

    // Main Brand (Navy / Slate)
    brand: '#1E293B',
    brandLight: '#334155',
    brandText: '#FFFFFF',

    // 10% Emphasis / CTA (Honey Amber)
    cta: '#F59E0B',
    ctaDark: '#D97706',
    ctaText: '#FFFFFF',
    ctaSoft: '#FEF3C7',
    ctaSoftBorder: '#FDE68A',
    ctaSoftText: '#B45309',

    // Typography
    textHeading: '#1E293B',
    textPrimary: '#334155',
    textSecondary: '#64748B',
    textMuted: '#94A3B8',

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
    overlay: 'rgba(15, 23, 42, 0.48)',
  },
  radius: {
    sm: 12,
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
        boxShadow: '0px 2px 10px rgba(30, 41, 59, 0.05)',
      },
      default: {
        shadowColor: '#1E293B',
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
