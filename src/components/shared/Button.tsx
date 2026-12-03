import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { COLORS, RADII, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'dangerSoft' | 'gold' | 'success';

interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  icon?: keyof typeof Ionicons.glyphMap;
  iconRight?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  style?: ViewStyle;
  compact?: boolean;
}

const PALETTE: Record<ButtonVariant, { bg: string; fg: string; border: string; hover: string }> = {
  primary: { bg: COLORS.primary, fg: COLORS.white, border: COLORS.primary, hover: COLORS.primaryDark },
  secondary: { bg: COLORS.surface, fg: COLORS.primary, border: COLORS.primarySoft, hover: COLORS.primaryLight },
  ghost: { bg: COLORS.transparent, fg: COLORS.textSecondary, border: COLORS.transparent, hover: '#eef2f8' },
  danger: { bg: COLORS.crimson, fg: COLORS.white, border: COLORS.crimson, hover: '#b3111c' },
  dangerSoft: { bg: COLORS.crimsonLight, fg: COLORS.crimson, border: '#f7cfd3', hover: '#fbdde0' },
  gold: { bg: COLORS.gold, fg: COLORS.textPrimary, border: COLORS.gold, hover: '#e0a700' },
  success: { bg: COLORS.success, fg: COLORS.white, border: COLORS.success, hover: '#12803c' },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  disabled,
  loading,
  fullWidth,
  style,
  compact,
}: ButtonProps) {
  const [hovered, setHovered] = useState(false);
  const palette = PALETTE[variant];
  const height = size === 'lg' ? 50 : size === 'sm' ? 36 : 44;
  const fontSize = size === 'lg' ? 15 : size === 'sm' ? 13 : 14;
  const paddingH = compact ? 10 : size === 'sm' ? 12 : 18;
  const inactive = disabled || loading;

  return (
    <Pressable
      onPress={inactive ? undefined : onPress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!inactive }}
      style={[
        styles.base,
        {
          height,
          minHeight: 44,
          paddingHorizontal: paddingH,
          borderRadius: RADII.md,
          backgroundColor: inactive ? (variant === 'ghost' ? COLORS.transparent : palette.bg) : hovered ? palette.hover : palette.bg,
          borderColor: palette.border,
          opacity: inactive ? 0.45 : 1,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={palette.fg} />
      ) : (
        <View style={styles.content}>
          {icon ? <Ionicons name={icon} size={size === 'sm' ? 15 : 17} color={palette.fg} /> : null}
          <Text style={[styles.label, { color: palette.fg, fontSize }]} numberOfLines={1}>
            {label}
          </Text>
          {iconRight ? <Ionicons name={iconRight} size={size === 'sm' ? 15 : 17} color={palette.fg} /> : null}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  label: {
    ...withFont({ fontWeight: '700' }),
    letterSpacing: -0.1,
  },
});
