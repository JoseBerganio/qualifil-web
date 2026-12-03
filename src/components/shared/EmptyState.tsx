import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { COLORS, RADII, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';
import { Button } from './Button';

interface EmptyStateProps {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: ViewStyle;
  compact?: boolean;
}

export function EmptyState({ icon = 'file-tray-outline', title, message, actionLabel, onAction, style, compact }: EmptyStateProps) {
  return (
    <View style={[styles.wrap, compact && styles.compact, style]}>
      <View style={styles.iconWrap}>
        <Ionicons name={icon} size={compact ? 20 : 24} color={COLORS.primary} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} variant="secondary" size="sm" style={{ marginTop: SPACING.sm }} />
      ) : null}
    </View>
  );
}

export function ProgressBar({
  value,
  color = COLORS.primary,
  height = 8,
  track = '#eef2f8',
  style,
}: {
  value: number;
  color?: string;
  height?: number;
  track?: string;
  style?: ViewStyle;
}) {
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View style={[styles.track, { height, backgroundColor: track, borderRadius: height / 2 }, style]}>
      <View style={{ width: `${pct * 100}%`, height, backgroundColor: color, borderRadius: height / 2 }} />
    </View>
  );
}

export function InfoRow({
  icon,
  label,
  value,
  valueColor,
  layout = 'inline',
  style,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  label: string;
  value: React.ReactNode;
  valueColor?: string;
  layout?: 'inline' | 'stacked';
  style?: ViewStyle;
}) {
  const stacked = layout === 'stacked';
  return (
    <View style={[styles.infoRow, stacked && styles.infoRowStacked, style]}>
      <View style={[styles.infoLabelWrap, stacked && styles.infoLabelWrapStacked]}>
        {icon ? <Ionicons name={icon} size={14} color={COLORS.textMuted} /> : null}
        <Text style={styles.infoLabel}>{label}</Text>
      </View>
      {typeof value === 'string' || typeof value === 'number' ? (
        <Text
          style={[styles.infoValue, stacked && styles.infoValueStacked, valueColor ? { color: valueColor } : null]}
          numberOfLines={2}
        >
          {value}
        </Text>
      ) : (
        <View style={[styles.infoValueNode, stacked && styles.infoValueNodeStacked]}>{value}</View>
      )}
    </View>
  );
}

export function InlineLink({
  label,
  onPress,
  icon = 'arrow-forward',
  tone = 'primary',
}: {
  label: string;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  tone?: 'primary' | 'muted';
}) {
  return (
    <Pressable onPress={onPress} style={styles.link} accessibilityRole="link">
      <Text style={[styles.linkText, tone === 'muted' && { color: COLORS.textSecondary }]}>{label}</Text>
      <Ionicons name={icon} size={14} color={tone === 'muted' ? COLORS.textSecondary : COLORS.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xl + 8,
    paddingHorizontal: SPACING.base,
    gap: 6,
  },
  compact: {
    paddingVertical: SPACING.base,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: RADII.base,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    ...withFont(TYPOGRAPHY.cardTitle),
    textAlign: 'center',
  },
  message: {
    ...withFont(TYPOGRAPHY.caption),
    color: COLORS.textMuted,
    textAlign: 'center',
    maxWidth: 380,
  },
  track: {
    width: '100%',
    overflow: 'hidden',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: SPACING.md,
    paddingVertical: 9,
  },
  infoRowStacked: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 3,
    paddingVertical: 7,
  },
  infoLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexShrink: 0,
    minWidth: 110,
  },
  infoLabelWrapStacked: {
    minWidth: 0,
  },
  infoLabel: {
    ...withFont(TYPOGRAPHY.caption),
    color: COLORS.textMuted,
  },
  infoValue: {
    ...withFont(TYPOGRAPHY.bodyStrong),
    flex: 1,
    textAlign: 'right',
  },
  infoValueStacked: {
    flex: 0,
    width: '100%',
    textAlign: 'left',
  },
  infoValueNode: {
    flex: 1,
    alignItems: 'flex-end',
  },
  infoValueNodeStacked: {
    flex: 0,
    alignItems: 'flex-start',
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 32,
  },
  linkText: {
    ...withFont({ fontSize: 13, fontWeight: '700', lineHeight: 18 }),
    color: COLORS.primary,
  },
});
