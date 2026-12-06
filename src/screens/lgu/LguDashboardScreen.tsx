import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '../../components/shared/Button';
import { Card, SectionHeader } from '../../components/shared/Card';
import { EmptyState, InlineLink, ProgressBar } from '../../components/shared/EmptyState';
import { KpiCardGrid, KpiItem } from '../../components/shared/KpiCardGrid';
import { PageHeader } from '../../components/shared/PageHeader';
import { SplitLayout } from '../../components/shared/SplitLayout';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useShellData } from '../../context/ShellContext';
import { useAsync } from '../../hooks/useAsync';
import { api } from '../../lib/api';
import { currency, daysUntil, formatDate, todayLabel } from '../../lib/format';
import { useRouter } from '../../lib/router';
import { COLORS, RADII, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';

export function LguDashboardScreen() {
  const { user } = useAuth();
  const { navigate } = useRouter();
  const { summary } = useShellData();
  const { data } = useAsync(() => api.dashboard(), []);

  const dashboard = data ?? summary;
  const kpis = dashboard?.kpis ?? {};
  const byBarangay = dashboard?.by_barangay ?? [];
  const closing = dashboard?.closing_soon ?? [];
  const maxBarangay = Math.max(1, ...byBarangay.map((row) => Number(row.c ?? 0)));

  const items: KpiItem[] = [
    {
      key: 'review',
      label: 'Awaiting LGU review',
      value: Number(kpis.awaiting_review ?? 0),
      hint: 'Submitted or barangay-cleared',
      icon: 'document-text-outline',
      tone: 'primary',
      onPress: () => navigate('/lgu/applicants'),
    },
    {
      key: 'escalated',
      label: 'Escalated documents',
      value: Number(kpis.escalated_documents ?? 0),
      hint: 'Need LGU adjudication',
      icon: 'alert-circle-outline',
      tone: 'gold',
      onPress: () => navigate('/lgu/applicants'),
    },
    {
      key: 'selected',
      label: 'Selected beneficiaries',
      value: Number(kpis.selected ?? 0),
      hint: 'Ready for payout',
      icon: 'checkmark-circle-outline',
      tone: 'success',
      onPress: () => navigate('/lgu/distributions'),
    },
    {
      key: 'payout',
      label: 'Total disbursed',
      value: currency(Number(kpis.total_payout ?? 0)),
      hint: `${Number(kpis.distributed ?? 0)} recorded payouts`,
      icon: 'cash-outline',
      tone: 'gold',
      onPress: () => navigate('/lgu/distributions'),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="LGU Workspace"
        title="City-wide overview"
        subtitle={`${user?.scope_label ?? 'CSWDO'} · ${todayLabel()}`}
        actions={<Button label="Manage programs" icon="albums-outline" onPress={() => navigate('/lgu/programs')} />}
      />

      <KpiCardGrid items={items} />

      <SplitLayout
        main={
          <>
            <Card>
              <SectionHeader
                title="Applications by barangay"
                subtitle="Distribution of program applications across your LGU"
                action={<InlineLink label="View applicants" onPress={() => navigate('/lgu/applicants')} />}
              />
              <View style={styles.barangayList}>
                {byBarangay.length ? (
                  byBarangay.map((row) => (
                    <View key={row.name} style={styles.barangayRow}>
                      <View style={styles.barangayHead}>
                        <Text style={styles.barangayName} numberOfLines={1}>
                          {row.name}
                        </Text>
                        <Text style={styles.barangayCount}>{row.c}</Text>
                      </View>
                      <ProgressBar value={Number(row.c) / maxBarangay} height={7} color={COLORS.primary} />
                    </View>
                  ))
                ) : (
                  <EmptyState compact icon="bar-chart-outline" title="No applications yet" message="Applications from barangays will appear here." />
                )}
              </View>
            </Card>

            <Card>
              <SectionHeader
                title="Program health"
                subtitle="Published and draft programs in your portfolio"
                action={<InlineLink label="All programs" onPress={() => navigate('/lgu/programs')} />}
              />
              <View style={styles.healthGrid}>
                <HealthTile
                  label="Published"
                  value={Number(kpis.published_programs ?? 0)}
                  icon="checkmark-circle-outline"
                  tone="success"
                  onPress={() => navigate('/lgu/programs')}
                />
                <HealthTile
                  label="Drafts"
                  value={Number(kpis.draft_programs ?? 0)}
                  icon="create-outline"
                  tone="neutral"
                  onPress={() => navigate('/lgu/programs')}
                />
                <HealthTile
                  label="Escalations"
                  value={Number(kpis.escalated ?? 0)}
                  icon="arrow-up-circle-outline"
                  tone="gold"
                  onPress={() => navigate('/lgu/applicants')}
                />
                <HealthTile
                  label="Distributed"
                  value={Number(kpis.distributed ?? 0)}
                  icon="cube-outline"
                  tone="primary"
                  onPress={() => navigate('/lgu/distributions')}
                />
              </View>
            </Card>
          </>
        }
        side={
          <>
            <Card>
              <SectionHeader title="Closing soon" subtitle="Published deadlines to watch" />
              <View style={{ gap: SPACING.md, marginTop: SPACING.base }}>
                {closing.length ? (
                  closing.map((program) => {
                    const days = daysUntil(program.deadline);
                    return (
                      <Pressable
                        key={program.id}
                        onPress={() => navigate(`/lgu/programs/${program.id}/edit`)}
                        style={styles.closingRow}
                      >
                        <View style={styles.closingIcon}>
                          <Ionicons name="calendar-outline" size={18} color={COLORS.goldDark} />
                        </View>
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text style={styles.closingTitle} numberOfLines={2}>
                            {program.title}
                          </Text>
                          <Text style={styles.closingMeta}>
                            {formatDate(program.deadline)}
                            {days !== null ? ` · ${days <= 0 ? 'closed' : `${days} days left`}` : ''}
                          </Text>
                        </View>
                        <StatusBadge
                          state={days !== null && days <= 14 ? 'NEEDS_CORRECTION' : 'PENDING_REVIEW'}
                          label={days !== null && days <= 14 ? 'Urgent' : 'Open'}
                          size="sm"
                        />
                      </Pressable>
                    );
                  })
                ) : (
                  <Text style={styles.muted}>No published program deadlines yet.</Text>
                )}
              </View>
            </Card>

            <Card>
              <View style={styles.tipHeader}>
                <View style={styles.tipIcon}>
                  <Ionicons name="shield-checkmark-outline" size={20} color={COLORS.primary} />
                </View>
                <Text style={styles.tipTitle}>Selection guard</Text>
              </View>
              <Text style={styles.tipText}>
                Applicants can only be selected once residency is verified, the barangay has cleared the case, and
                escalated documents are adjudicated.
              </Text>
              <Button
                label="Review escalated cases"
                variant="secondary"
                size="sm"
                iconRight="arrow-forward"
                onPress={() => navigate('/lgu/applicants')}
                style={{ marginTop: SPACING.md }}
              />
            </Card>

            <Card>
              <SectionHeader title="Governance" subtitle="Every action is recorded" />
              <Button
                label="Open audit log"
                variant="ghost"
                icon="shield-checkmark-outline"
                fullWidth
                onPress={() => navigate('/lgu/audit')}
                style={{ marginTop: SPACING.sm }}
              />
            </Card>
          </>
        }
      />
    </>
  );
}

function HealthTile({
  label,
  value,
  icon,
  tone,
  onPress,
}: {
  label: string;
  value: number;
  icon: keyof typeof Ionicons.glyphMap;
  tone: 'success' | 'neutral' | 'gold' | 'primary';
  onPress: () => void;
}) {
  const palette = {
    success: { bg: COLORS.successLight, fg: COLORS.success },
    neutral: { bg: '#eef2f8', fg: COLORS.textSecondary },
    gold: { bg: COLORS.goldLight, fg: COLORS.goldDark },
    primary: { bg: COLORS.primaryLight, fg: COLORS.primary },
  }[tone];
  return (
    <Pressable onPress={onPress} style={styles.healthTile}>
      <View style={[styles.healthIcon, { backgroundColor: palette.bg }]}>
        <Ionicons name={icon} size={19} color={palette.fg} />
      </View>
      <Text style={styles.healthValue}>{value}</Text>
      <Text style={styles.healthLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  barangayList: {
    gap: SPACING.base,
    marginTop: SPACING.base,
  },
  barangayRow: {
    gap: 6,
  },
  barangayHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  barangayName: {
    ...withFont({ fontSize: 16.5, fontWeight: '600', lineHeight: 21 }),
    color: COLORS.textSecondary,
    flex: 1,
  },
  barangayCount: {
    ...withFont({ fontSize: 16.5, fontWeight: '800', lineHeight: 21 }),
    color: COLORS.textPrimary,
  },
  healthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
    marginTop: SPACING.base,
  },
  healthTile: {
    flexBasis: '47%',
    flexGrow: 1,
    minWidth: 0,
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
    gap: 2,
  },
  healthIcon: {
    width: 32,
    height: 32,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  healthValue: {
    ...withFont({ fontSize: 24, fontWeight: '800', lineHeight: 27, letterSpacing: -0.4 }),
    color: COLORS.textPrimary,
  },
  healthLabel: {
    ...withFont({ fontSize: 15, fontWeight: '600', lineHeight: 19 }),
    color: COLORS.textMuted,
  },
  closingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    minHeight: 48,
  },
  closingIcon: {
    width: 34,
    height: 34,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.goldLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closingTitle: {
    ...withFont({ fontSize: 16.5, fontWeight: '700', lineHeight: 21 }),
    color: COLORS.textPrimary,
  },
  closingMeta: {
    ...withFont({ fontSize: 14.5, fontWeight: '500', lineHeight: 18 }),
    color: COLORS.textMuted,
  },
  muted: {
    ...withFont(TYPOGRAPHY.caption),
    color: COLORS.textMuted,
  },
  tipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  tipIcon: {
    width: 34,
    height: 34,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipTitle: {
    ...withFont(TYPOGRAPHY.cardTitle),
  },
  tipText: {
    ...withFont(TYPOGRAPHY.caption),
    color: COLORS.textMuted,
    marginTop: SPACING.sm,
  },
});
