import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../../context/AuthContext';
import { useShellData } from '../../context/ShellContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';
import { COLORS, RADII, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';
import { ConfirmActionDialog } from '../shared/ConfirmActionDialog';
import { RoleSwitcher } from './RoleSwitcher';
import { isNavActive, navForRole } from './navConfig';

export function TopUtilityBar({ path }: { path: string }) {
  const { user } = useAuth();
  const { refresh } = useShellData();
  const { showToast } = useToast();
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  if (!user) return null;
  const items = navForRole(user.role);
  const active = items.find((item) => isNavActive(item, path));
  const workspace =
    user.role === 'ADMIN' ? 'Administrator Console' : user.role === 'BARANGAY' ? 'Barangay Workspace' : 'LGU Workspace';

  const handleReset = async () => {
    setResetting(true);
    try {
      await api.resetDemo();
      await refresh();
      showToast('Demo data restored to its original state.', 'success');
      setResetOpen(false);
      setTimeout(() => {
        if (typeof window !== 'undefined') window.location.reload();
      }, 600);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not reset demo data.', 'error');
    } finally {
      setResetting(false);
    }
  };

  return (
    <View style={styles.bar}>
      <View style={styles.left}>
        <Text style={styles.workspace}>{workspace}</Text>
        <Ionicons name="chevron-forward" size={15} color={COLORS.textMuted} />
        <Text style={styles.current}>{active?.label ?? 'Overview'}</Text>
      </View>
      <View style={styles.right}>
        <View style={styles.live}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>Live</Text>
        </View>
        <Pressable
          onPress={() => setResetOpen(true)}
          style={styles.iconButton}
          accessibilityRole="button"
          accessibilityLabel="Reset demo data"
        >
          <Ionicons name="refresh-outline" size={20} color={COLORS.textSecondary} />
        </Pressable>
        <View style={styles.divider} />
        <RoleSwitcher variant="bar" />
      </View>

      <ConfirmActionDialog
        visible={resetOpen}
        title="Reset demo data?"
        message="This restores the seeded residents, applications, programs, payouts and audit entries. Any changes made in this session will be discarded."
        confirmLabel="Reset demo data"
        variant="danger"
        icon="refresh-outline"
        loading={resetting}
        onCancel={() => setResetOpen(false)}
        onConfirm={handleReset}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    height: 68,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.base,
    paddingHorizontal: SPACING.sectionGap,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    zIndex: 10,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    minWidth: 0,
    flexShrink: 1,
  },
  workspace: {
    ...withFont({ fontSize: 16, fontWeight: '600', lineHeight: 20 }),
    color: COLORS.textMuted,
  },
  current: {
    ...withFont({ fontSize: 16.5, fontWeight: '700', lineHeight: 21 }),
    color: COLORS.textPrimary,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flexShrink: 0,
  },
  live: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.successLight,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.success,
  },
  liveText: {
    ...withFont({ fontSize: 14.5, fontWeight: '700', lineHeight: 18 }),
    color: COLORS.success,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  divider: {
    width: 1,
    height: 24,
    backgroundColor: COLORS.border,
    marginHorizontal: 2,
  },
});
