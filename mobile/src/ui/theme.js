// The dashboard's visual tokens. Other role screens still use components/ui.js
// until their redesign lands.
export const colors = {
  primary: '#0B2F66',
  primaryEnd: '#1565A8',
  success: '#14A7A0',
  accent: '#C9A227',
  danger: '#B3261E',
  dangerSurface: '#FDECEA',
  warning: '#9A5B00',
  warningSurface: '#FFF4E5',
  background: '#F4F7FB',
  text: '#13233F',
  muted: '#5B6B84',
  statusSurface: '#DCEEF8',
  card: '#FFFFFF',
  border: '#E3EAF3',
};

export const fonts = {
  regular: 'IBMPlexSansArabic_400Regular',
  medium: 'IBMPlexSansArabic_500Medium',
  semibold: 'IBMPlexSansArabic_600SemiBold',
  bold: 'IBMPlexSansArabic_700Bold',
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 18,
  pill: 999,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
};

export const cardShadow = {
  shadowColor: colors.primary,
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: 0.07,
  shadowRadius: 16,
  elevation: 3,
};

export const tones = {
  primary: { color: colors.primary, surface: colors.statusSurface },
  success: { color: colors.success, surface: colors.statusSurface },
  danger: { color: colors.danger, surface: colors.dangerSurface },
  warning: { color: colors.warning, surface: colors.warningSurface },
};
