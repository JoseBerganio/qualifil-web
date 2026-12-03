import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { SPACING } from '../../theme/tokens';

interface SplitLayoutProps {
  main: React.ReactNode;
  side: React.ReactNode;
  mainFlex?: number;
  sideFlex?: number;
  gap?: number;
  style?: ViewStyle;
  sideFirstOnMobile?: boolean;
}

export function SplitLayout({
  main,
  side,
  mainFlex = 1.65,
  sideFlex = 1,
  gap = SPACING.sectionGap,
  style,
  sideFirstOnMobile,
}: SplitLayoutProps) {
  const { isMobile } = useBreakpoint();

  if (isMobile) {
    return (
      <View style={[styles.column, { gap }, style]}>
        {sideFirstOnMobile ? (
          <>
            <View style={styles.full}>{side}</View>
            <View style={styles.full}>{main}</View>
          </>
        ) : (
          <>
            <View style={styles.full}>{main}</View>
            <View style={styles.full}>{side}</View>
          </>
        )}
      </View>
    );
  }

  return (
    <View style={[styles.row, { gap }, style]}>
      <View style={[styles.col, { flex: mainFlex }]}>{main}</View>
      <View style={[styles.col, { flex: sideFlex }]}>{side}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  column: {
    flexDirection: 'column',
  },
  col: {
    gap: SPACING.base,
    minWidth: 0,
  },
  full: {
    width: '100%',
    gap: SPACING.base,
  },
});
