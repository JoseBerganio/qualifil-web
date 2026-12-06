import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useRouter } from '../../lib/router';
import { COLORS, RADII, SHADOWS, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';
import { Avatar } from '../shared/Avatar';

interface RoleSwitcherProps {
  variant?: 'bar' | 'compact';
}

export function RoleSwitcher({ variant = 'bar' }: RoleSwitcherProps) {
  const { user, accounts, switchRole, refreshAccounts } = useAuth();
  const { navigate } = useRouter();
  const { showToast } = useToast();
  const { isMobile } = useBreakpoint();
  const [open, setOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (open) void refreshAccounts();
  }, [open, refreshAccounts]);

  if (!user) return null;

  const isLgu = user.role === 'LGU';
  const isAdmin = user.role === 'ADMIN';
  const roleLabel = isAdmin ? 'ADMIN' : isLgu ? 'LGU' : 'BRGY';
  const scopeLabel = isAdmin
    ? 'System Administration'
    : isLgu
      ? user.lgu_short_name ?? user.lgu_name ?? ''
      : user.barangay_name ?? '';

  const handleSelect = async (staffId: string) => {
    if (staffId === user.id) {
      setOpen(false);
      return;
    }
    setBusyId(staffId);
    try {
      const next = await switchRole(staffId);
      setOpen(false);
      navigate(
        next.role === 'ADMIN' ? '/admin/dashboard' : next.role === 'BARANGAY' ? '/brgy/dashboard' : '/lgu/dashboard',
      );
      showToast(
        `Now working as ${next.role === 'ADMIN' ? 'Administrator' : next.role === 'BARANGAY' ? 'Barangay' : 'LGU'} — ${next.scope_label}`,
        'success',
      );
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not switch role.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={[
          styles.trigger,
          variant === 'compact' && styles.triggerCompact,
          isLgu && styles.triggerLgu,
          isAdmin && styles.triggerAdmin,
        ]}
        accessibilityRole="button"
        accessibilityLabel="Switch role"
      >
        <View style={[styles.roleTag, isAdmin ? styles.roleTagAdmin : isLgu ? styles.roleTagLgu : styles.roleTagBrgy]}>
          <Text
            style={[
              styles.roleTagText,
              isAdmin ? styles.roleTagTextAdmin : isLgu ? styles.roleTagTextLgu : styles.roleTagTextBrgy,
            ]}
          >
            {roleLabel}
          </Text>
        </View>
        {variant === 'bar' ? (
          <Text style={[styles.scope, (isLgu || isAdmin) && styles.scopeLgu]} numberOfLines={1}>
            {scopeLabel}
          </Text>
        ) : null}
        <Ionicons name="chevron-down" size={15} color={isLgu || isAdmin ? COLORS.textPrimary : COLORS.textSecondary} />
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable
            style={[styles.sheet, isMobile && styles.sheetMobile]}
            onPress={(event) => event.stopPropagation()}
          >
            <View style={styles.sheetHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetTitle}>Switch workspace</Text>
                <Text style={styles.sheetSubtitle}>
                  Role switching keeps every database change. Choose the desk you need right now.
                </Text>
              </View>
              <Pressable onPress={() => setOpen(false)} style={styles.close} accessibilityLabel="Close">
                <Ionicons name="close" size={22} color={COLORS.textSecondary} />
              </Pressable>
            </View>
            <ScrollView style={{ maxHeight: 420 }} contentContainerStyle={{ gap: SPACING.sm }}>
              {accounts.map((account) => {
                const active = account.id === user.id;
                const accountLgu = account.role === 'LGU';
                const accountAdmin = account.role === 'ADMIN';
                return (
                  <Pressable
                    key={account.id}
                    onPress={() => handleSelect(account.id)}
                    disabled={!!busyId}
                    style={[styles.account, active && styles.accountActive]}
                  >
                    <Avatar
                      name={account.full_name}
                      size={43}
                      tone={accountAdmin ? 'neutral' : accountLgu ? 'gold' : 'primary'}
                    />
                    <View style={{ flex: 1, gap: 1 }}>
                      <Text style={styles.accountName}>{account.full_name}</Text>
                      <Text style={styles.accountMeta}>
                        {account.position} · {account.scope_label}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.accountRole,
                        accountAdmin ? styles.accountRoleAdmin : accountLgu ? styles.accountRoleLgu : styles.accountRoleBrgy,
                      ]}
                    >
                      <Text
                        style={[
                          styles.accountRoleText,
                          accountLgu && { color: COLORS.goldDark },
                          accountAdmin && { color: COLORS.textSecondary },
                        ]}
                      >
                        {account.role}
                      </Text>
                    </View>
                    {busyId === account.id ? (
                      <ActivityIndicator size="small" color={COLORS.primary} />
                    ) : active ? (
                      <Ionicons name="checkmark-circle" size={22} color={COLORS.primary} />
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
            <View style={styles.note}>
              <Ionicons name="information-circle-outline" size={17} color={COLORS.textMuted} />
              <Text style={styles.noteText}>
                You are signed in as {user.full_name}. Switching changes your operational role, not your account.
              </Text>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    minHeight: 44,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    maxWidth: 300,
  },
  triggerCompact: {
    minHeight: 44,
    paddingHorizontal: 6,
  },
  triggerLgu: {
    backgroundColor: COLORS.goldLight,
    borderColor: '#f3d98a',
  },
  triggerAdmin: {
    backgroundColor: '#eef2f8',
    borderColor: COLORS.borderStrong,
  },
  roleTag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  roleTagBrgy: {
    backgroundColor: COLORS.primary,
  },
  roleTagLgu: {
    backgroundColor: COLORS.gold,
  },
  roleTagAdmin: {
    backgroundColor: COLORS.textSecondary,
  },
  roleTagText: {
    ...withFont({ fontSize: 14, fontWeight: '800', lineHeight: 17, letterSpacing: 0.5 }),
  },
  roleTagTextBrgy: {
    color: COLORS.white,
  },
  roleTagTextLgu: {
    color: COLORS.textPrimary,
  },
  roleTagTextAdmin: {
    color: COLORS.white,
  },
  scope: {
    ...withFont({ fontSize: 16.5, fontWeight: '700', lineHeight: 20 }),
    color: COLORS.textPrimary,
    flexShrink: 1,
  },
  scopeLgu: {
    color: COLORS.textPrimary,
  },
  backdrop: {
    flex: 1,
    backgroundColor: COLORS.backdrop,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.screenX,
  },
  sheet: {
    width: '100%',
    maxWidth: 560,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.hero,
    padding: SPACING.cardPad + 4,
    gap: SPACING.base,
    ...SHADOWS.modal,
  },
  sheetMobile: {
    maxWidth: 520,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
  },
  sheetTitle: {
    ...withFont(TYPOGRAPHY.sectionTitle),
    fontSize: 22,
    lineHeight: 28,
  },
  sheetSubtitle: {
    ...withFont(TYPOGRAPHY.caption),
    color: COLORS.textMuted,
    marginTop: 3,
  },
  close: {
    width: 44,
    height: 44,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f1f5f9',
  },
  account: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  accountActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  accountName: {
    ...withFont({ fontSize: 18, fontWeight: '700', lineHeight: 23 }),
    color: COLORS.textPrimary,
  },
  accountMeta: {
    ...withFont(TYPOGRAPHY.caption),
    fontSize: 15.5,
    color: COLORS.textMuted,
  },
  accountRole: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADII.pill,
  },
  accountRoleBrgy: {
    backgroundColor: COLORS.primaryLight,
  },
  accountRoleLgu: {
    backgroundColor: COLORS.goldLight,
  },
  accountRoleAdmin: {
    backgroundColor: '#eef2f8',
  },
  accountRoleText: {
    ...withFont({ fontSize: 13.5, fontWeight: '800', letterSpacing: 0.4, lineHeight: 16 }),
    color: COLORS.primary,
  },
  note: {
    flexDirection: 'row',
    gap: SPACING.sm,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  noteText: {
    ...withFont(TYPOGRAPHY.caption),
    color: COLORS.textMuted,
    flex: 1,
  },
});
