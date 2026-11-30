/**
 * VEXO Design Tokens
 * Hard Rule:
 * bg #0A0A0A, surface #141414, elevated #1E1E1E,
 * accent #CAFF00 (CTAs and active states only),
 * purple #7F77DD (match), teal #1D9E75 (CPW/verified).
 * Flat, no shadows. Design for 390px phones. Touch targets 44px minimum.
 */

export const colors = {
  bg: '#0A0A0A',
  surface: '#141414',
  elevated: '#1E1E1E',
  accent: '#CAFF00', // CTAs and active states only
  purple: '#7F77DD', // match score
  teal: '#1D9E75',   // CPW / verified
  text: '#FFFFFF',
  textSecondary: '#A0A0A0',
  textMuted: '#666666',
  border: '#262626',
  error: '#FF4D4F',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 40,
} as const;

export const typography = {
  fontFamily: 'Inter_400Regular',
  fontFamilyMedium: 'Inter_500Medium',
  fontFamilySemiBold: 'Inter_600SemiBold',
  fontFamilyBold: 'Inter_700Bold',
} as const;

export const layout = {
  minTouchTarget: 44,
  borderRadius: 8,
} as const;

