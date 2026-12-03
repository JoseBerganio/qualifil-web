import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';

import { COLORS, RADII, SHADOWS, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  padding?: number;
  flat?: boolean;
}

export function Card({ children, style, padding = SPACING.cardPad, flat }: CardProps) {
  return (
    <View style={[styles.card, { padding }, flat && styles.flat, style]}>{children}</View>
  );
}

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  action?: React.ReactNode;
  style?: ViewStyle;
}

export function SectionHeader({ title, subtitle, eyebrow, action, style }: SectionHeaderProps) {
  return (
    <View style={[styles.header, style]}>
      <View style={styles.headerText}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow.toUpperCase()}</Text> : null}
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {action ? <View style={styles.headerAction}>{action}</View> : null}
    </View>
  );
}

export function Divider({ style }: { style?: ViewStyle }) {
  return <View style={[styles.divider, style]} />;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  flat: {
    shadowOpacity: 0,
    elevation: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  headerText: {
    flex: 1,
    gap: 3,
  },
  eyebrow: {
    ...withFont(TYPOGRAPHY.eyebrow),
    color: COLORS.primary,
  },
  title: {
    ...withFont(TYPOGRAPHY.sectionTitle),
  },
  subtitle: {
    ...withFont(TYPOGRAPHY.caption),
    color: COLORS.textMuted,
  },
  headerAction: {
    flexShrink: 0,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
});
