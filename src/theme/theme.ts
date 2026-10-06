import { createTheme, createBox, createText, useTheme as useRestyleTheme } from '@shopify/restyle';

const palette = {
  // Deep Cyber Dark Palette
  black: '#000000',
  darkBg: '#0D0E15',
  darkSurface: '#151724',
  darkSurfaceElevated: '#1C1F30',
  darkSurfaceHighlight: '#25293E',
  darkSurfaceBorder: 'rgba(255, 255, 255, 0.09)',
  darkSurfaceBorderLight: 'rgba(255, 255, 255, 0.16)',

  // Neons & Accents
  violetPrimary: '#8B5CF6',
  violetLight: '#A78BFA',
  violetDark: '#6D28D9',
  violetGlow: 'rgba(139, 92, 246, 0.15)',

  fuchsiaPink: '#EC4899',
  fuchsiaPinkLight: '#F472B6',
  fuchsiaGlow: 'rgba(236, 72, 153, 0.15)',

  cyanElectric: '#06B6D4',
  cyanLight: '#22D3EE',
  cyanGlow: 'rgba(6, 182, 212, 0.15)',

  amberGold: '#F59E0B',
  amberGoldLight: '#FBBF24',
  amberGlow: 'rgba(245, 158, 11, 0.15)',

  emeraldGreen: '#10B981',
  emeraldLight: '#34D399',
  emeraldGlow: 'rgba(16, 185, 129, 0.15)',

  roseRed: '#EF4444',
  roseRedLight: '#F87171',
  roseGlow: 'rgba(239, 68, 68, 0.15)',

  // Neutrals & Text
  white: '#FFFFFF',
  textLight: '#F8FAFC',
  textMuted: '#94A3B8',
  textSubtle: '#64748B',
  textDim: '#475569',
  transparent: 'transparent',

  // Smooth Translucent Glass
  glassBackground: 'rgba(26, 29, 44, 0.72)',
  glassBackgroundLight: 'rgba(35, 39, 60, 0.82)',
  glassHighlight: 'rgba(255, 255, 255, 0.08)',
};

export const theme = createTheme({
  colors: {
    mainBackground: palette.darkBg,
    cardPrimaryBackground: palette.glassBackground,
    surface: palette.darkSurface,
    surfaceElevated: palette.darkSurfaceElevated,
    surfaceHighlight: palette.darkSurfaceHighlight,
    surfaceBorder: palette.darkSurfaceBorder,
    surfaceBorderLight: palette.darkSurfaceBorderLight,

    primary: palette.violetPrimary,
    primaryLight: palette.violetLight,
    primaryDark: palette.violetDark,
    primaryGlow: palette.violetGlow,

    secondary: palette.cyanElectric,
    secondaryLight: palette.cyanLight,
    secondaryGlow: palette.cyanGlow,

    accent: palette.amberGold,
    accentLight: palette.amberGoldLight,
    accentGlow: palette.amberGlow,

    fuchsia: palette.fuchsiaPink,
    fuchsiaLight: palette.fuchsiaPinkLight,
    fuchsiaGlow: palette.fuchsiaGlow,

    success: palette.emeraldGreen,
    successLight: palette.emeraldLight,
    successGlow: palette.emeraldGlow,

    danger: palette.roseRed,
    dangerLight: palette.roseRedLight,
    dangerGlow: palette.roseGlow,

    warning: palette.amberGold,
    info: palette.cyanElectric,

    text: palette.textLight,
    textMuted: palette.textMuted,
    textSubtle: palette.textSubtle,
    textDim: palette.textDim,
    textInverse: palette.black,
    white: palette.white,
    black: palette.black,
    transparent: palette.transparent,

    glass: palette.glassBackground,
    glassLight: palette.glassBackgroundLight,
    glassHighlight: palette.glassHighlight,

    // Playback & Queue Status
    playing: palette.emeraldGreen,
    pending: palette.violetPrimary,
    nextUp: palette.amberGold,
    skipped: palette.textSubtle,
  },
  spacing: {
    none: 0,
    xxs: 2,
    xs: 4,
    s: 8,
    m: 12,
    l: 16,
    xl: 20,
    xxl: 24,
    xxxl: 32,
    huge: 48,
    massive: 64,
  },
  borderRadii: {
    none: 0,
    xs: 4,
    s: 8,
    m: 12,
    l: 16,
    xl: 20,
    xxl: 24,
    round: 32,
    full: 9999,
  },
  textVariants: {
    defaults: {
      fontSize: 15,
      lineHeight: 22,
      color: 'text',
    },
    hero: {
      fontSize: 34,
      fontWeight: '800',
      lineHeight: 40,
      letterSpacing: -0.8,
      color: 'text',
    },
    h1: {
      fontSize: 28,
      fontWeight: '800',
      lineHeight: 34,
      letterSpacing: -0.5,
      color: 'text',
    },
    h2: {
      fontSize: 22,
      fontWeight: '700',
      lineHeight: 28,
      letterSpacing: -0.3,
      color: 'text',
    },
    h3: {
      fontSize: 18,
      fontWeight: '600',
      lineHeight: 24,
      color: 'text',
    },
    body: {
      fontSize: 15,
      fontWeight: '400',
      lineHeight: 22,
      color: 'text',
    },
    bodyBold: {
      fontSize: 15,
      fontWeight: '700',
      lineHeight: 22,
      color: 'text',
    },
    bodyMuted: {
      fontSize: 14,
      fontWeight: '400',
      lineHeight: 20,
      color: 'textMuted',
    },
    caption: {
      fontSize: 12,
      fontWeight: '500',
      lineHeight: 16,
      color: 'textMuted',
    },
    captionBold: {
      fontSize: 12,
      fontWeight: '700',
      lineHeight: 16,
      color: 'text',
    },
    badge: {
      fontSize: 11,
      fontWeight: '800',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
    },
    code: {
      fontSize: 24,
      fontWeight: '800',
      letterSpacing: 4,
      color: 'secondary',
    },
    button: {
      fontSize: 16,
      fontWeight: '700',
      letterSpacing: 0.2,
      color: 'white',
    },
  },
  cardVariants: {
    defaults: {
      backgroundColor: 'glass',
      borderRadius: 'l',
      padding: 'l',
      borderWidth: 1,
      borderColor: 'surfaceBorder',
    },
    elevated: {
      backgroundColor: 'surfaceElevated',
      borderRadius: 'xl',
      padding: 'l',
      borderWidth: 1,
      borderColor: 'surfaceBorderLight',
    },
    glass: {
      backgroundColor: 'glass',
      borderRadius: 'l',
      padding: 'l',
      borderWidth: 1,
      borderColor: 'surfaceBorder',
    },
    primaryHighlight: {
      backgroundColor: 'glass',
      borderRadius: 'xl',
      padding: 'l',
      borderWidth: 1.5,
      borderColor: 'primary',
    },
    accentHighlight: {
      backgroundColor: 'glass',
      borderRadius: 'xl',
      padding: 'l',
      borderWidth: 1.5,
      borderColor: 'accent',
    },
  },
  breakpoints: {
    phone: 0,
    tablet: 768,
  },
});

export type Theme = typeof theme;
export const Box = createBox<Theme>();
export const Text = createText<Theme>();
export const useTheme = () => useRestyleTheme<Theme>();
