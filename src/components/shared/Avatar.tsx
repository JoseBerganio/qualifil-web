import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';

import { initials } from '../../lib/format';
import { COLORS, RADII, withFont } from '../../theme/tokens';

interface AvatarProps {
  name?: string | null;
  size?: number;
  tone?: 'primary' | 'gold' | 'crimson' | 'neutral' | 'success';
  style?: ViewStyle;
}

const TONES = {
  primary: { bg: COLORS.primaryLight, fg: COLORS.primary },
  gold: { bg: COLORS.goldLight, fg: COLORS.goldDark },
  crimson: { bg: COLORS.crimsonLight, fg: COLORS.crimson },
  neutral: { bg: '#eef2f8', fg: COLORS.textSecondary },
  success: { bg: COLORS.successLight, fg: COLORS.success },
};

export function Avatar({ name, size = 40, tone = 'primary', style }: AvatarProps) {
  const palette = TONES[tone];
  return (
    <View
      style={[
        styles.base,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: palette.bg,
        },
        style,
      ]}
    >
      <Text style={[styles.text, { color: palette.fg, fontSize: size * 0.36, lineHeight: size * 0.44 }]}>
        {initials(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADII.pill,
  },
  text: {
    ...withFont({ fontWeight: '800', letterSpacing: -0.2 }),
    includeFontPadding: false,
  },
});
