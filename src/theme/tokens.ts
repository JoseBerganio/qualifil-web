/**
 * Qualifil Web design tokens.
 * Palette ratio: 70% #2562dd / 15% #d81522 / 15% #f8ba09 on #f6f8fc.
 * Spacing follows the mandatory 8pt grid from DESIGN_SYSTEMS.md.
 */

import { Platform, TextStyle } from 'react-native';

export const COLORS = {
  primary: '#2562dd',
  primaryDark: '#1b49a8',
  primaryLight: '#eef3fd',
  primarySoft: '#dbe6fc',

  crimson: '#d81522',
  crimsonLight: '#fdecee',

  gold: '#f8ba09',
  goldDark: '#9a7000',
  goldLight: '#fef8e6',

  background: '#f6f8fc',
  surface: '#ffffff',
  surfaceAlt: '#fbfcfe',
  border: '#e4e9f2',
  borderStrong: '#d3dbe8',
  textPrimary: '#0f172a',
  textSecondary: '#475569',
  textMuted: '#94a3b8',
  white: '#ffffff',
  success: '#16a34a',
  successLight: '#dcfce7',
  backdrop: 'rgba(15, 23, 42, 0.45)',
  transparent: 'transparent',
} as const;

export const SPACING = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  screenX: 20,
  cardPad: 20,
  sectionGap: 24,
  xl: 32,
  xxl: 48,
  bottomSafe: 116,
  navBottom: 20,
} as const;

export const RADII = {
  xs: 6,
  sm: 10,
  md: 14,
  base: 16,
  card: 18,
  hero: 24,
  pill: 999,
} as const;

export const FONT_FAMILY = Platform.select({
  web: '"Inter", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif',
  default: undefined,
});

/**
 * Readable typography scale for a government operations portal.
 * Body copy is 18px; form inputs and buttons are 16px; labels and table
 * data sit at 15–16px. Line heights keep a 1.45–1.5 ratio for scanning.
 */
export const TYPOGRAPHY = {
  pageTitle: {
    fontSize: 32,
    fontWeight: '800' as const,
    lineHeight: 40,
    letterSpacing: -0.6,
    color: COLORS.textPrimary,
  },
  screenTitle: {
    fontSize: 27,
    fontWeight: '800' as const,
    lineHeight: 34,
    letterSpacing: -0.4,
    color: COLORS.textPrimary,
  },
  kpiValue: {
    fontSize: 36,
    fontWeight: '800' as const,
    lineHeight: 42,
    letterSpacing: -0.8,
    color: COLORS.textPrimary,
  },
  sectionTitle: {
    fontSize: 21,
    fontWeight: '700' as const,
    lineHeight: 28,
    letterSpacing: -0.2,
    color: COLORS.textPrimary,
  },
  cardTitle: {
    fontSize: 19,
    fontWeight: '700' as const,
    lineHeight: 25,
    letterSpacing: -0.1,
    color: COLORS.textPrimary,
  },
  body: {
    fontSize: 18,
    fontWeight: '400' as const,
    lineHeight: 27,
    color: COLORS.textSecondary,
  },
  bodyStrong: {
    fontSize: 18,
    fontWeight: '600' as const,
    lineHeight: 27,
    color: COLORS.textPrimary,
  },
  caption: {
    fontSize: 15,
    fontWeight: '500' as const,
    lineHeight: 21,
    color: COLORS.textSecondary,
  },
  eyebrow: {
    fontSize: 13,
    fontWeight: '700' as const,
    lineHeight: 17,
    letterSpacing: 0.8,
    color: COLORS.textMuted,
  },
} as const;

export const SHADOWS = {
  card: {
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  raised: {
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 6,
  },
  nav: {
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 18,
    elevation: 8,
  },
  drawer: {
    shadowColor: '#0f172a',
    shadowOffset: { width: -8, height: 0 },
    shadowOpacity: 0.14,
    shadowRadius: 24,
    elevation: 14,
  },
  modal: {
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.18,
    shadowRadius: 30,
    elevation: 18,
  },
} as const;

export const withFont = (style: TextStyle): TextStyle => ({
  fontFamily: FONT_FAMILY,
  ...style,
});

export const LAYOUT = {
  sidebarWidth: 260,
  sidebarRail: 76,
  topBarHeight: 64,
  mobileHeaderHeight: 58,
  contentMaxWidth: 1360,
  drawerWidth: 420,
  tablet: 768,
  desktop: 1024,
} as const;
