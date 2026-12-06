import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { COLORS, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  actions?: React.ReactNode;
  onBack?: () => void;
  backLabel?: string;
  style?: ViewStyle;
}

export function PageHeader({ title, subtitle, eyebrow, actions, onBack, backLabel = 'Back', style }: PageHeaderProps) {
  const { isMobile } = useBreakpoint();
  return (
    <View style={[styles.wrap, style]}>
      {onBack ? (
        <Pressable onPress={onBack} style={styles.back} accessibilityRole="button" accessibilityLabel={backLabel}>
          <Ionicons name="arrow-back" size={18} color={COLORS.textSecondary} />
          <Text style={styles.backText}>{backLabel}</Text>
        </Pressable>
      ) : null}
      <View style={[styles.row, isMobile && styles.rowMobile]}>
        <View style={styles.text}>
          {eyebrow ? <Text style={styles.eyebrow}>{eyebrow.toUpperCase()}</Text> : null}
          <Text style={[styles.title, isMobile && styles.titleMobile]}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
        {actions ? <View style={[styles.actions, isMobile && styles.actionsMobile]}>{actions}</View> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: SPACING.sm,
  },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    minHeight: 32,
    paddingRight: 8,
  },
  backText: {
    ...withFont(TYPOGRAPHY.caption),
    color: COLORS.textSecondary,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: SPACING.base,
  },
  rowMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: SPACING.md,
  },
  text: {
    flex: 1,
    gap: 4,
  },
  eyebrow: {
    ...withFont(TYPOGRAPHY.eyebrow),
    color: COLORS.primary,
  },
  title: {
    ...withFont(TYPOGRAPHY.pageTitle),
  },
  titleMobile: {
    ...withFont(TYPOGRAPHY.screenTitle),
  },
  subtitle: {
    ...withFont(TYPOGRAPHY.body),
    color: COLORS.textMuted,
    maxWidth: 720,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flexShrink: 0,
  },
  actionsMobile: {
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
  },
});
