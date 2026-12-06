import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { COLORS, RADII, SHADOWS, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';

export interface KpiItem {
  key: string;
  label: string;
  value: string | number;
  hint?: string;
  icon: keyof typeof Ionicons.glyphMap;
  tone?: 'primary' | 'gold' | 'crimson' | 'success' | 'neutral';
  onPress?: () => void;
}

const TONE = {
  primary: { bg: COLORS.primaryLight, fg: COLORS.primary },
  gold: { bg: COLORS.goldLight, fg: COLORS.goldDark },
  crimson: { bg: COLORS.crimsonLight, fg: COLORS.crimson },
  success: { bg: COLORS.successLight, fg: COLORS.success },
  neutral: { bg: '#eef2f8', fg: COLORS.textSecondary },
};

export function KpiCardGrid({ items, style }: { items: KpiItem[]; style?: ViewStyle }) {
  const { isMobile } = useBreakpoint();
  return (
    <View style={[styles.grid, isMobile && styles.gridMobile, style]}>
      {items.map((item) => (
        <KpiCard key={item.key} item={item} mobile={isMobile} />
      ))}
    </View>
  );
}

function KpiCard({ item, mobile }: { item: KpiItem; mobile: boolean }) {
  const [hovered, setHovered] = useState(false);
  const tone = TONE[item.tone ?? 'primary'];
  const Container: any = item.onPress ? Pressable : View;
  return (
    <Container
      onPress={item.onPress}
      onHoverIn={item.onPress ? () => setHovered(true) : undefined}
      onHoverOut={item.onPress ? () => setHovered(false) : undefined}
      style={[
        styles.card,
        { flexBasis: mobile ? '47%' : 0, flexGrow: 1 },
        item.onPress && hovered ? styles.cardHover : null,
      ]}
    >
      <View style={styles.cardTop}>
        <View style={[styles.iconTile, { backgroundColor: tone.bg }]}>
          <Ionicons name={item.icon} size={20} color={tone.fg} />
        </View>
        {item.onPress ? <Ionicons name="arrow-forward" size={17} color={COLORS.textMuted} /> : null}
      </View>
      <Text style={[styles.value, mobile && styles.valueMobile]} numberOfLines={1}>
        {item.value}
      </Text>
      <Text style={styles.label}>{item.label}</Text>
      {item.hint ? <Text style={styles.hint}>{item.hint}</Text> : null}
    </Container>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    gap: SPACING.base,
  },
  gridMobile: {
    flexWrap: 'wrap',
    gap: SPACING.md,
  },
  card: {
    minWidth: 0,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.cardPad,
    gap: 2,
    ...SHADOWS.card,
  },
  cardHover: {
    borderColor: COLORS.primarySoft,
    transform: [{ translateY: -1 }],
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  iconTile: {
    width: 36,
    height: 36,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: {
    ...withFont(TYPOGRAPHY.kpiValue),
  },
  valueMobile: {
    fontSize: 28,
    lineHeight: 32,
  },
  label: {
    ...withFont(TYPOGRAPHY.caption),
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  hint: {
    ...withFont(TYPOGRAPHY.caption),
    fontSize: 15.5,
    color: COLORS.textMuted,
    marginTop: 2,
  },
});
