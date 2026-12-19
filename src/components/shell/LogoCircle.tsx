import React from 'react';
import { Image, StyleSheet, View, ViewStyle } from 'react-native';

import { COLORS } from '../../theme/tokens';

const LOGO_SOURCE = require('../../../assets/logo.png');

interface LogoCircleProps {
  size?: number;
  style?: ViewStyle;
}

/** Brand emblem: the official Qualifil logo mark, clipped into a circle. */
export function LogoCircle({ size = 40, style }: LogoCircleProps) {
  return (
    <View
      style={[
        styles.frame,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: Math.max(1, size * 0.04),
        },
        style,
      ]}
      accessibilityRole="image"
      accessibilityLabel="Qualifil logo"
    >
      <Image source={LOGO_SOURCE} style={styles.image} resizeMode="cover" />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    backgroundColor: COLORS.white,
    borderColor: COLORS.white,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
