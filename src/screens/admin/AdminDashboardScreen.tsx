import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '../../components/shared/Button';
import { Card, SectionHeader } from '../../components/shared/Card';
import { EmptyState, InfoRow } from '../../components/shared/EmptyState';
import { KpiCardGrid, KpiItem } from '../../components/shared/KpiCardGrid';
import { PageHeader } from '../../components/shared/PageHeader';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useShellData } from '../../context/ShellContext';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { timeAgo, todayLabel } from '../../lib/format';
import { useRouter } from '../../lib/router';
import { COLORS, RADII, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';

export function AdminDashboardScreen() {
  const { user } = useAuth();
  const { navigate } = useRouter();
  const { isMobile } = useBreakpoint();
  const { summary, refresh, loading } = useShellData();

  const kpis = summary?.kpis ?? {};
  const settings = summary?.settings ?? {};
  const recentAudit = summary?.recent_audit ?? [];

  const staffItems: KpiItem[] = [
    {
      key: 'staff',
      label: 'Active staff accounts',
      value: Number(kpis.total_staff ?? 0),
      hint: 'Across all workspaces',
      icon: 'people-outline',
      tone: 'primary',
      onPress: () => navigate('/admin/personnel'),
    },
    {
      key: 'requests',
      label: 'Pending access requests',
      value: Number(kpis.pending_requests ?? 0),
      hint: 'Awaiting your review',
      icon: 'mail-unread-outline',
      tone: 'gold',
      onPress: () => navigate('/admin/personnel'),
    },
    {
      key: 'inactive',
      label: 'Deactivated accounts',
      value: Number(kpis.inactive_staff ?? 0),
      hint: 'Access currently revoked',
      icon: 'person-remove-outline',
      tone: 'crimson',
      onPress: () => navigate('/admin/personnel'),
    },
    {
      key: 'programs',
      label: 'Published programs',
      value: Number(kpis.published_programs ?? 0),
      hint: 'Live CSWDO Silay programs',
      icon: 'albums-outline',
      tone: 'success',
    },
  ];

  const recordItems: KpiItem[] = [
    {
      key: 'residents',
      label: 'Registered residents',
      value: Number(kpis.total_residents ?? 0),
      hint: 'All in Brgy. Hawaiian',
      icon: 'home-outline',
      tone: 'primary',
    },
    {
      key: 'applications',
      label: 'Total applications',
      value: Number(kpis.total_applications ?? 0),
      hint: 'Across all program cycles',
      icon: 'document-text-outline',
      tone: 'neutral',
    },
    {
      key: 'distributed',
      label: 'Distributed payouts',
      value: Number(kpis.distributed ?? 0),
      hint: 'Completed disbursements',
      icon: 'cash-outline',
      tone: 'success',
    },
    {
      key: 'barangay',
      label: 'Barangay officials',
      value: Number(kpis.barangay_staff ?? 0),
      hint: 'Brgy. Hawaiian workspace',
      icon: 'business-outline',
      tone: 'gold',
      onPress: () => navigate('/admin/personnel'),
    },
  ];

  const signupOpen = String(settings.signup_enabled ?? '1') === '1';
  const maintenance = String(settings.maintenance_mode ?? '0') === '1';

  return (
    <>
      <PageHeader
        eyebrow="Administrator Console"
        title="System overview"
        subtitle={`${user?.full_name ?? 'Administrator'} · ${todayLabel()}`}
        actions={
          <Button label="Review access requests" icon="mail-unread-outline" onPress={() => navigate('/admin/personnel')} />
        }
      />

      <KpiCardGrid items={staffItems} />
      <KpiCardGrid items={recordItems} />

      <View style={styles.columns}>
        <Card style={{ flex: 1.2 }}>
          <SectionHeader
            title="Recent system activity"
            subtitle="Append-only audit trail, newest first"
            action={<StatusBadge state={maintenance ? 'NEEDS_CORRECTION' : 'VERIFIED'} label={maintenance ? 'Maintenance' : 'Operational'} size="sm" />}
          />
          <View style={{ marginTop: SPACING.base }}>
            {recentAudit.length ? (
              recentAudit.map((entry, index) => (
                <View key={entry.id} style={[styles.auditRow, index !== recentAudit.length - 1 && styles.rowBorder]}>
                  <View style={[styles.auditDot, { backgroundColor: colorForRole(entry.role) }]} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.auditTitle} numberOfLines={1}>
                      {entry.action.replace(/_/g, ' ')}
                    </Text>
                    <Text style={styles.auditMeta} numberOfLines={1}>
                      {entry.actor_name} · {entry.entity_type} {entry.entity_id}
                    </Text>
                    {entry.remark ? (
                      <Text style={styles.auditRemark} numberOfLines={2}>
                        {entry.remark}
                      </Text>
                    ) : null}
                  </View>
                  <Text style={styles.auditTime}>{timeAgo(entry.created_at)}</Text>
                </View>
              ))
            ) : (
              <EmptyState compact icon="shield-checkmark-outline" title="No audit activity yet" message="Actions across the portal will be listed here." />
            )}
          </View>
        </Card>

        <View style={{ flex: 1, gap: SPACING.sectionGap }}>
          <Card>
            <SectionHeader
              title="System configuration"
              subtitle="Current portal settings"
              action={
                <Pressable onPress={() => navigate('/admin/settings')} accessibilityLabel="Open settings">
                  <Ionicons name="options-outline" size={19} color={COLORS.textMuted} />
                </Pressable>
              }
            />
            <View style={{ marginTop: SPACING.sm }}>
              <InfoRow label="Portal name" value={settings.portal_name ?? 'Qualifil Operations Portal'} />
              <InfoRow label="Support email" value={settings.support_email ?? '—'} />
              <InfoRow label="Barangay hall" value={settings.barangay_hall ?? 'Barangay Hawaiian Hall'} />
              <InfoRow label="LGU office" value={settings.lgu_office ?? 'CSWDO Silay'} />
              <InfoRow label="Self sign-up" value={signupOpen ? 'Enabled' : 'Disabled'} valueColor={signupOpen ? COLORS.success : COLORS.crimson} />
              <InfoRow label="Maintenance mode" value={maintenance ? 'On' : 'Off'} valueColor={maintenance ? COLORS.crimson : COLORS.success} />
            </View>
            <Button label="Open system settings" variant="secondary" iconRight="arrow-forward" onPress={() => navigate('/admin/settings')} style={{ marginTop: SPACING.sm }} />
          </Card>

          <Card>
            <SectionHeader title="Workspace balance" subtitle="Provisioned accounts by role" />
            <View style={{ marginTop: SPACING.sm }}>
              <InfoRow label="Administrators" value={Number(kpis.admin_staff ?? 0)} />
              <InfoRow label="Barangay officials" value={Number(kpis.barangay_staff ?? 0)} />
              <InfoRow label="LGU personnel" value={Number(kpis.lgu_staff ?? 0)} />
              <InfoRow label="Pending requests" value={Number(kpis.pending_requests ?? 0)} valueColor={COLORS.goldDark} />
            </View>
          </Card>
        </View>
      </View>

      {isMobile ? (
        <Pressable onPress={() => void refresh()} style={styles.refresh}>
          <Ionicons name="refresh" size={16} color={COLORS.textMuted} />
          <Text style={styles.refreshText}>{loading ? 'Refreshing…' : 'Refresh overview'}</Text>
        </Pressable>
      ) : null}
    </>
  );
}

function colorForRole(role?: string): string {
  if (role === 'ADMIN') return COLORS.textSecondary;
  if (role === 'LGU') return COLORS.gold;
  return COLORS.primary;
}

const styles = StyleSheet.create({
  columns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sectionGap,
    alignItems: 'flex-start',
  },
  auditRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
    paddingVertical: SPACING.md,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  auditDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 6,
  },
  auditTitle: {
    ...withFont({ fontSize: 16, fontWeight: '700', lineHeight: 21 }),
    color: COLORS.textPrimary,
    textTransform: 'capitalize',
  },
  auditMeta: {
    ...withFont({ fontSize: 14, fontWeight: '500', lineHeight: 19 }),
    color: COLORS.textMuted,
  },
  auditRemark: {
    ...withFont({ fontSize: 14, fontWeight: '400', lineHeight: 19 }),
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  auditTime: {
    ...withFont({ fontSize: 13, fontWeight: '600', lineHeight: 17 }),
    color: COLORS.textMuted,
    flexShrink: 0,
  },
  refresh: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: SPACING.md,
  },
  refreshText: {
    ...withFont(TYPOGRAPHY.caption),
    color: COLORS.textMuted,
  },
});
