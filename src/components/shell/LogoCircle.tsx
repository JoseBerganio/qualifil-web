import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';

import { COLORS, RADII, withFont } from '../../theme/tokens';

interface LogoCircleProps {
  size?: number;
  style?: ViewStyle;
}

/** Brand emblem: a circle containing the exact lowercase text "logo". */
export function LogoCircle({ size = 40, style }: LogoCircleProps) {
  return (
    <View
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: Math.max(2, size * 0.055),
        },
        style,
      ]}
      accessibilityRole="image"
      accessibilityLabel="Qualifil logo"
    >
      <Text
        style={[
          styles.text,
          {
            fontSize: size * 0.3,
            lineHeight: size * 0.36,
            letterSpacing: -0.2,
          },
        ]}
      >
        logo
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.gold,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADII.pill,
  },
  text: {
    ...withFont({ fontSize: 14, fontWeight: '800', color: COLORS.white }),
    includeFontPadding: false,
  },
});
