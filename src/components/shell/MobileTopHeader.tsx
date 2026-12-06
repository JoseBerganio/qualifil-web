import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../../context/AuthContext';
import { COLORS, RADII, SPACING, withFont } from '../../theme/tokens';
import { LogoCircle } from './LogoCircle';
import { RoleSwitcher } from './RoleSwitcher';

export function MobileTopHeader() {
  const { user, logout } = useAuth();
  if (!user) return null;
  const isLgu = user.role === 'LGU';
  const isAdmin = user.role === 'ADMIN';

  return (
    <View style={styles.header}>
      <View style={styles.left}>
        <LogoCircle size={37} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.scope} numberOfLines={1}>
            {isAdmin ? 'System Console' : user.scope_label}
          </Text>
          <Text style={styles.eyebrow} numberOfLines={1}>
            {isAdmin ? 'System Administration' : isLgu ? 'LGU Workspace' : 'Barangay Workspace'}
          </Text>
        </View>
      </View>
      <View style={styles.right}>
        <RoleSwitcher variant="compact" />
        <Pressable onPress={logout} style={styles.logout} accessibilityLabel="Sign out">
          <Ionicons name="log-out-outline" size={20} color={COLORS.textSecondary} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.screenX,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    zIndex: 10,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  eyebrow: {
    ...withFont({ fontSize: 12.5, fontWeight: '700', lineHeight: 15, letterSpacing: 0.4 }),
    color: COLORS.textMuted,
  },
  scope: {
    ...withFont({ fontSize: 17, fontWeight: '800', lineHeight: 21, letterSpacing: -0.2 }),
    color: COLORS.textPrimary,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  logout: {
    width: 44,
    height: 44,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
