import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '../../context/AuthContext';
import { useRouter } from '../../lib/router';
import { COLORS, RADII, SHADOWS, SPACING, withFont } from '../../theme/tokens';
import { Avatar } from '../shared/Avatar';
import { isNavActive, navForRole, NavItem } from './navConfig';

export function MobileFloatingNav({ path }: { path: string }) {
  const { user, logout } = useAuth();
  const { navigate } = useRouter();
  const insets = useSafeAreaInsets();
  const [moreOpen, setMoreOpen] = useState(false);
  if (!user) return null;

  const items = navForRole(user.role);
  const primary =
    user.role === 'ADMIN' ? items : user.role === 'BARANGAY' ? items.slice(0, 4) : items.slice(0, 3);
  const overflow = user.role === 'LGU' ? items.slice(3) : [];
  const moreActive = overflow.some((item) => isNavActive(item, path));

  return (
    <>
      <View
        style={[styles.bar, { bottom: SPACING.navBottom + insets.bottom }]}
        accessibilityLabel="Primary navigation"
      >
        {primary.map((item) => (
          <NavPill
            key={item.key}
            item={item}
            active={isNavActive(item, path)}
            onPress={() => navigate(item.path)}
          />
        ))}
        {overflow.length ? (
          <NavPill
            item={{
              key: 'more',
              label: 'More',
              shortLabel: 'More',
              path: '',
              icon: 'ellipsis-horizontal-circle-outline',
              iconActive: 'ellipsis-horizontal-circle',
            }}
            active={moreActive}
            onPress={() => setMoreOpen(true)}
          />
        ) : null}
      </View>

      <Modal visible={moreOpen} transparent animationType="slide" onRequestClose={() => setMoreOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setMoreOpen(false)}>
          <Pressable style={[styles.sheet, { paddingBottom: SPACING.cardPad + insets.bottom }]} onPress={(e) => e.stopPropagation()}>
            <View style={styles.handle} />
            <View style={styles.sheetUser}>
              <Avatar name={user.full_name} size={43} tone={user.role === 'ADMIN' ? 'neutral' : user.role === 'LGU' ? 'gold' : 'primary'} />
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetName}>{user.full_name}</Text>
                <Text style={styles.sheetMeta}>
                  {user.role === 'ADMIN' ? 'ADMIN' : user.role === 'BARANGAY' ? 'BARANGAY' : 'LGU'} · {user.scope_label}
                </Text>
              </View>
            </View>
            <View style={{ gap: 4 }}>
              {overflow.map((item) => (
                <Pressable
                  key={item.key}
                  onPress={() => {
                    setMoreOpen(false);
                    navigate(item.path);
                  }}
                  style={styles.sheetItem}
                >
                  <View style={styles.sheetIcon}>
                    <Ionicons name={item.icon} size={21} color={COLORS.primary} />
                  </View>
                  <Text style={styles.sheetLabel}>{item.label}</Text>
                  <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
                </Pressable>
              ))}
              <Pressable
                onPress={() => {
                  setMoreOpen(false);
                  logout();
                }}
                style={styles.sheetItem}
              >
                <View style={[styles.sheetIcon, { backgroundColor: COLORS.crimsonLight }]}>
                  <Ionicons name="log-out-outline" size={21} color={COLORS.crimson} />
                </View>
                <Text style={[styles.sheetLabel, { color: COLORS.crimson }]}>Sign out</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

function NavPill({ item, active, onPress }: { item: NavItem; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.item, active && styles.itemActive]}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      accessibilityLabel={`${item.label} tab`}
    >
      <Ionicons
        name={active ? item.iconActive : item.icon}
        size={22}
        color={active ? COLORS.primary : COLORS.textMuted}
      />
      <Text style={[styles.label, active && styles.labelActive]} numberOfLines={1}>
        {item.shortLabel}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 24,
    right: 24,
    height: 66,
    borderRadius: 33,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 6,
    zIndex: 20,
    ...SHADOWS.nav,
  },
  item: {
    flex: 1,
    minHeight: 48,
    borderRadius: RADII.pill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 5,
    paddingHorizontal: 2,
  },
  itemActive: {
    backgroundColor: COLORS.primaryLight,
  },
  label: {
    ...withFont({ fontSize: 14.5, fontWeight: '600', lineHeight: 17 }),
    color: COLORS.textMuted,
  },
  labelActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  backdrop: {
    flex: 1,
    backgroundColor: COLORS.backdrop,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADII.hero,
    borderTopRightRadius: RADII.hero,
    paddingTop: SPACING.md,
    paddingHorizontal: SPACING.screenX,
    gap: SPACING.base,
    ...SHADOWS.modal,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.borderStrong,
    alignSelf: 'center',
  },
  sheetUser: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  sheetName: {
    ...withFont({ fontSize: 19, fontWeight: '800', lineHeight: 24 }),
    color: COLORS.textPrimary,
  },
  sheetMeta: {
    ...withFont({ fontSize: 15.5, fontWeight: '600', lineHeight: 19 }),
    color: COLORS.textMuted,
  },
  sheetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    minHeight: 52,
    borderRadius: RADII.md,
  },
  sheetIcon: {
    width: 36,
    height: 36,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetLabel: {
    ...withFont({ fontSize: 18.5, fontWeight: '700', lineHeight: 23 }),
    color: COLORS.textPrimary,
    flex: 1,
  },
});
