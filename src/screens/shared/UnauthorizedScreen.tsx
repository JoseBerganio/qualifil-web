import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '../../components/shared/Button';
import { LogoCircle } from '../../components/shell/LogoCircle';
import { useAuth } from '../../context/AuthContext';
import { useRouter } from '../../lib/router';
import { COLORS, RADII, SHADOWS, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';

export function UnauthorizedScreen() {
  const { user, logout } = useAuth();
  const { navigate } = useRouter();
  const home =
    user?.role === 'ADMIN'
      ? '/admin/dashboard'
      : user?.role === 'LGU'
        ? '/lgu/dashboard'
        : '/brgy/dashboard';

  return (
    <View style={styles.root}>
      <View style={styles.card}>
        <LogoCircle size={59} />
        <View style={styles.iconWrap}>
          <Ionicons name="shield-half-outline" size={29} color={COLORS.crimson} />
        </View>
        <Text style={styles.title}>You are outside your workspace</Text>
        <Text style={styles.message}>
          This route belongs to a different operational role. Your session is still active and your database
          changes are intact — return to your own dashboard to continue.
        </Text>
        {user ? (
          <View style={styles.scope}>
            <Text style={styles.scopeLabel}>SIGNED IN AS</Text>
            <Text style={styles.scopeValue}>
              {user.full_name} · {user.role} · {user.scope_label}
            </Text>
          </View>
        ) : null}
        <View style={styles.actions}>
          <Button label="Go to my dashboard" onPress={() => navigate(home)} icon="arrow-forward" />
          <Button label="Sign out" onPress={logout} variant="ghost" icon="log-out-outline" />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.screenX,
  },
  card: {
    width: '100%',
    maxWidth: 520,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.hero,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.xl,
    alignItems: 'center',
    gap: SPACING.md,
    ...SHADOWS.raised,
  },
  iconWrap: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: COLORS.crimsonLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.sm,
  },
  title: {
    ...withFont(TYPOGRAPHY.screenTitle),
    textAlign: 'center',
  },
  message: {
    ...withFont(TYPOGRAPHY.body),
    color: COLORS.textMuted,
    textAlign: 'center',
    maxWidth: 400,
  },
  scope: {
    width: '100%',
    padding: SPACING.md,
    borderRadius: RADII.md,
    backgroundColor: '#f8fafd',
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 3,
  },
  scopeLabel: {
    ...withFont({ fontSize: 13, fontWeight: '800', lineHeight: 16, letterSpacing: 0.8 }),
    color: COLORS.textMuted,
  },
  scopeValue: {
    ...withFont({ fontSize: 16.5, fontWeight: '700', lineHeight: 21 }),
    color: COLORS.textPrimary,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
});
