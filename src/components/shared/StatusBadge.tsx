import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';

import { statusStyle } from '../../theme/status';
import { RADII, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';

interface StatusBadgeProps {
  state?: string | null;
  label?: string;
  size?: 'sm' | 'md';
  showDot?: boolean;
  style?: ViewStyle;
}

export function StatusBadge({ state, label, size = 'md', showDot = true, style }: StatusBadgeProps) {
  const tone = statusStyle(state);
  const small = size === 'sm';
  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: tone.bg,
          paddingVertical: small ? 3 : 5,
          paddingHorizontal: small ? 8 : 10,
          borderRadius: RADII.pill,
        },
        style,
      ]}
    >
      {showDot ? <View style={[styles.dot, { backgroundColor: tone.dot, width: small ? 5 : 6, height: small ? 5 : 6 }]} /> : null}
      <Text
        style={[
          styles.label,
          { color: tone.fg, fontSize: small ? 11 : 12, lineHeight: small ? 14 : 16 },
        ]}
        numberOfLines={1}
      >
        {label ?? tone.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    flexShrink: 0,
    gap: 6,
    borderWidth: 0,
  },
  dot: {
    borderRadius: RADII.pill,
  },
  label: {
    ...withFont({ fontWeight: '700', letterSpacing: 0.1 }),
    textTransform: 'none',
  },
});
