import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../../context/AuthContext';
import { useShellData } from '../../context/ShellContext';
import { useRouter } from '../../lib/router';
import { COLORS, RADII, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';
import { Avatar } from '../shared/Avatar';
import { LogoCircle } from './LogoCircle';
import { isNavActive, navForRole, NavItem } from './navConfig';

interface DesktopSidebarProps {
  path: string;
  compact?: boolean;
}

export function DesktopSidebar({ path, compact }: DesktopSidebarProps) {
  const { user, logout } = useAuth();
  const { summary } = useShellData();
  const { navigate } = useRouter();
  if (!user) return null;

  const items = navForRole(user.role);
  const isLgu = user.role === 'LGU';
  const isAdmin = user.role === 'ADMIN';

  return (
    <View style={[styles.sidebar, compact && styles.sidebarCompact]}>
      <View style={[styles.brand, compact && styles.brandCompact]}>
        <LogoCircle size={compact ? 36 : 38} />
        {!compact ? (
          <View style={{ flex: 1 }}>
            <Text style={styles.brandName}>Qualifil</Text>
            <Text style={styles.brandSub}>Operations Portal</Text>
          </View>
        ) : null}
      </View>

      {!compact ? (
        <View style={[styles.scopeCard, isLgu && styles.scopeCardLgu, isAdmin && styles.scopeCardAdmin]}>
          <View style={[styles.scopeDot, { backgroundColor: isAdmin ? COLORS.textSecondary : isLgu ? COLORS.gold : COLORS.primary }]} />
          <View style={{ flex: 1 }}>
            <Text style={styles.scopeEyebrow}>
              {isAdmin ? 'SYSTEM WORKSPACE' : isLgu ? 'LGU WORKSPACE' : 'BARANGAY WORKSPACE'}
            </Text>
            <Text style={styles.scopeName} numberOfLines={1}>
              {user.scope_label}
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.railDivider} />
      )}

      {!compact ? <Text style={styles.sectionLabel}>Workspace</Text> : null}

      <View style={[styles.nav, compact && styles.navCompact]}>
        {items.map((item) => (
          <NavButton
            key={item.key}
            item={item}
            active={isNavActive(item, path)}
            compact={compact}
            badge={item.badgeKey ? Number(summary?.kpis?.[item.badgeKey] ?? 0) : 0}
            onPress={() => navigate(item.path)}
          />
        ))}
      </View>

      <View style={{ flex: 1 }} />

      <View style={[styles.footer, compact && styles.footerCompact]}>
        {!compact ? (
          <View style={styles.userCard}>
            <Avatar name={user.full_name} size={41} tone={isAdmin ? 'neutral' : isLgu ? 'gold' : 'primary'} />
            <View style={{ flex: 1 }}>
              <Text style={styles.userName} numberOfLines={1}>
                {user.full_name}
              </Text>
              <Text style={styles.userRole} numberOfLines={1}>
                {user.position}
              </Text>
            </View>
          </View>
        ) : (
          <Avatar name={user.full_name} size={37} tone={isAdmin ? 'neutral' : isLgu ? 'gold' : 'primary'} />
        )}
        <Pressable
          onPress={logout}
          style={styles.logout}
          accessibilityRole="button"
          accessibilityLabel="Sign out"
        >
          <Ionicons name="log-out-outline" size={20} color={COLORS.textMuted} />
        </Pressable>
      </View>
    </View>
  );
}

function NavButton({
  item,
  active,
  compact,
  badge,
  onPress,
}: {
  item: NavItem;
  active: boolean;
  compact?: boolean;
  badge: number;
  onPress: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <Pressable
      onPress={onPress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={[
        styles.navItem,
        compact && styles.navItemCompact,
        active && styles.navItemActive,
        !active && hovered && styles.navItemHover,
      ]}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      accessibilityLabel={item.label}
    >
      <View style={styles.iconWrap}>
        <Ionicons
          name={active ? item.iconActive : item.icon}
          size={compact ? 21 : 19}
          color={active ? COLORS.primary : COLORS.textSecondary}
        />
        {compact && badge > 0 ? <View style={styles.railBadge} /> : null}
      </View>
      {!compact ? <Text style={[styles.navLabel, active && styles.navLabelActive]}>{item.label}</Text> : null}
      {!compact && badge > 0 ? (
        <View style={[styles.badge, active && styles.badgeActive]}>
          <Text style={[styles.badgeText, active && styles.badgeTextActive]}>{badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    width: 260,
    height: '100%',
    backgroundColor: COLORS.surface,
    borderRightWidth: 1,
    borderRightColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.base,
    paddingBottom: SPACING.base,
    gap: SPACING.md,
  },
  sidebarCompact: {
    width: 76,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: 6,
    paddingBottom: SPACING.sm,
  },
  brandCompact: {
    paddingHorizontal: 0,
    justifyContent: 'center',
  },
  brandName: {
    ...withFont({ fontSize: 22, fontWeight: '800', lineHeight: 26, letterSpacing: -0.4 }),
    color: COLORS.textPrimary,
  },
  brandSub: {
    ...withFont({ fontSize: 14.5, fontWeight: '600', lineHeight: 18 }),
    color: COLORS.textMuted,
    letterSpacing: 0.2,
  },
  scopeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
  },
  scopeCardLgu: {
    backgroundColor: COLORS.goldLight,
  },
  scopeCardAdmin: {
    backgroundColor: '#eef2f8',
  },
  scopeDot: {
    width: 7,
    height: 7,
    borderRadius: RADII.pill,
  },
  scopeEyebrow: {
    ...withFont({ fontSize: 13, fontWeight: '800', lineHeight: 16, letterSpacing: 0.7 }),
    color: COLORS.textMuted,
  },
  scopeName: {
    ...withFont({ fontSize: 17, fontWeight: '700', lineHeight: 21 }),
    color: COLORS.textPrimary,
  },
  railDivider: {
    width: 32,
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 2,
  },
  sectionLabel: {
    ...withFont({ fontSize: 13.5, fontWeight: '800', lineHeight: 16, letterSpacing: 0.9 }),
    color: COLORS.textMuted,
    paddingHorizontal: 10,
    marginTop: 2,
  },
  nav: {
    gap: 3,
  },
  navCompact: {
    width: '100%',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    minHeight: 48,
    paddingHorizontal: 11,
    borderRadius: RADII.md,
  },
  navItemCompact: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    paddingHorizontal: 0,
  },
  navItemActive: {
    backgroundColor: COLORS.primaryLight,
  },
  navItemHover: {
    backgroundColor: '#f6f8fc',
  },
  iconWrap: {
    width: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  railBadge: {
    position: 'absolute',
    top: -1,
    right: 0,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.crimson,
    borderWidth: 1.5,
    borderColor: COLORS.surface,
  },
  navLabel: {
    ...withFont({ fontSize: 17.5, fontWeight: '600', lineHeight: 22 }),
    color: COLORS.textSecondary,
    flex: 1,
  },
  navLabelActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  badge: {
    minWidth: 21,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: RADII.pill,
    backgroundColor: '#eef2f8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeActive: {
    backgroundColor: COLORS.primary,
  },
  badgeText: {
    ...withFont({ fontSize: 14.5, fontWeight: '800', lineHeight: 18 }),
    color: COLORS.textSecondary,
  },
  badgeTextActive: {
    color: COLORS.white,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  footerCompact: {
    flexDirection: 'column',
    gap: SPACING.sm,
  },
  userCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    minWidth: 0,
  },
  userName: {
    ...withFont({ fontSize: 16.5, fontWeight: '700', lineHeight: 20 }),
    color: COLORS.textPrimary,
  },
  userRole: {
    ...withFont({ fontSize: 14.5, fontWeight: '500', lineHeight: 18 }),
    color: COLORS.textMuted,
  },
  logout: {
    width: 44,
    height: 44,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
