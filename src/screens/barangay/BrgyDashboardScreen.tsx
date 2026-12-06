import React, { useState } from 'react';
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
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { api } from '../../lib/api';
import { daysUntil, formatDate, timeAgo, todayLabel } from '../../lib/format';
import { useRouter } from '../../lib/router';
import { COLORS, RADII, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';

export function BrgyDashboardScreen() {
  const { user } = useAuth();
  const { navigate } = useRouter();
  const { isMobile } = useBreakpoint();
  const { summary, refresh: refreshShell } = useShellData();
  const { data, loading, reload } = useAsync(() => api.dashboard(), []);

  const dashboard = data ?? summary;
  const kpis = dashboard?.kpis ?? {};
  const recent = dashboard?.recent_applications ?? [];
  const closing = dashboard?.closing_soon ?? [];

  const items: KpiItem[] = [
    {
      key: 'pending',
      label: 'Pending residency',
      value: Number(kpis.pending_residency ?? 0),
      hint: 'Awaiting verification',
      icon: 'people-outline',
      tone: 'gold',
      onPress: () => navigate('/brgy/residents'),
    },
    {
      key: 'apps',
      label: 'Applications to review',
      value: Number(kpis.pending_applications ?? 0),
      hint: 'Submitted to your barangay',
      icon: 'document-text-outline',
      tone: 'primary',
      onPress: () => navigate('/brgy/applications'),
    },
    {
      key: 'flagged',
      label: 'Flagged documents',
      value: Number(kpis.flagged_documents ?? 0),
      hint: 'OCR discrepancy or replacement',
      icon: 'alert-circle-outline',
      tone: 'crimson',
      onPress: () => navigate('/brgy/applications'),
    },
    {
      key: 'dupes',
      label: 'Duplicate flags',
      value: Number(kpis.duplicate_flags ?? 0),
      hint: 'Resident records to compare',
      icon: 'copy-outline',
      tone: 'crimson',
      onPress: () => navigate('/brgy/residents'),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Barangay Workspace"
        title="Barangay Overview"
        subtitle={`${user?.scope_label ?? 'Barangay'} · ${todayLabel()}`}
        actions={
          <Button label="Walk-in assist" icon="person-add-outline" onPress={() => navigate('/brgy/assist')} />
        }
      />

      <KpiCardGrid items={items} />

      <SplitLayout
        main={
          <Card padding={0}>
            <View style={{ padding: SPACING.cardPad, paddingBottom: SPACING.md }}>
              <SectionHeader
                title="Needs your attention"
                subtitle="Latest submissions in your barangay"
                action={<InlineLink label="All applications" onPress={() => navigate('/brgy/applications')} />}
              />
            </View>
            {loading && !recent.length ? (
              <View style={{ padding: SPACING.cardPad }}>
                <Text style={styles.loadingText}>Loading queue…</Text>
              </View>
            ) : recent.length ? (
              <View>
                {recent.map((app, index) => (
                  <Pressable
                    key={app.id}
                    onPress={() => navigate(`/brgy/applications/${app.id}`)}
                    style={({ pressed }) => [
                      styles.queueRow,
                      index !== recent.length - 1 && styles.rowBorder,
                      pressed && { backgroundColor: '#f8faff' },
                    ]}
                  >
                    <View style={styles.refPill}>
                      <Text style={styles.refText}>{app.reference_no}</Text>
                    </View>
                    <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
                      <Text style={styles.rowTitle} numberOfLines={1}>
                        {app.resident_name}
                      </Text>
                      <Text style={styles.rowMeta} numberOfLines={1}>
                        {app.program_title} · {timeAgo(app.submitted_at)}
                      </Text>
                    </View>
                    <StatusBadge state={app.stage} size="sm" />
                    <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
                  </Pressable>
                ))}
              </View>
            ) : (
              <EmptyState
                compact
                icon="checkmark-done-outline"
                title="You are all caught up"
                message="New resident submissions and applications will appear here."
              />
            )}
          </Card>
        }
        side={
          <>
            <Card>
              <SectionHeader
                title="Closing soon"
                subtitle="Published programs with deadlines"
                action={
                  <Pressable onPress={() => navigate('/brgy/applications')} accessibilityLabel="View programs">
                    <Ionicons name="arrow-forward" size={18} color={COLORS.textMuted} />
                  </Pressable>
                }
              />
              <View style={{ gap: SPACING.md, marginTop: SPACING.base }}>
                {closing.length ? (
                  closing.map((program) => {
                    const days = daysUntil(program.deadline);
                    return (
                      <View key={program.id} style={styles.closingRow}>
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
                      </View>
                    );
                  })
                ) : (
                  <Text style={styles.mutedText}>No published program deadlines yet.</Text>
                )}
              </View>
            </Card>

            <Card>
              <View style={styles.tipHeader}>
                <View style={styles.tipIcon}>
                  <Ionicons name="sparkles-outline" size={20} color={COLORS.primary} />
                </View>
                <Text style={styles.tipTitle}>Keep the queue moving</Text>
              </View>
              <Text style={styles.tipText}>
                Clear flagged documents first — applications cannot move to LGU review while any document is
                unresolved.
              </Text>
              <View style={styles.progressWrap}>
                <View style={styles.progressLabelRow}>
                  <Text style={styles.progressLabel}>Verified residents</Text>
                  <Text style={styles.progressValue}>
                    {Number(kpis.verified_residents ?? 0)} / {Number(kpis.verified_residents ?? 0) + Number(kpis.pending_residency ?? 0)}
                  </Text>
                </View>
                <ProgressBar
                  value={
                    Number(kpis.verified_residents ?? 0) /
                    Math.max(1, Number(kpis.verified_residents ?? 0) + Number(kpis.pending_residency ?? 0))
                  }
                  color={COLORS.success}
                  height={7}
                />
              </View>
              <Button
                label="Open residency queue"
                variant="secondary"
                size="sm"
                iconRight="arrow-forward"
                onPress={() => navigate('/brgy/residents')}
                style={{ marginTop: SPACING.md }}
              />
            </Card>
          </>
        }
      />
      {isMobile ? (
        <Pressable
          onPress={() => {
            void reload();
            void refreshShell();
          }}
          style={styles.refresh}
        >
          <Ionicons name="refresh" size={16} color={COLORS.textMuted} />
          <Text style={styles.refreshText}>Refresh dashboard</Text>
        </Pressable>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  loadingText: {
    ...withFont(TYPOGRAPHY.caption),
    color: COLORS.textMuted,
  },
  queueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.cardPad,
    paddingVertical: 13,
    minHeight: 64,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  refPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.primaryLight,
  },
  refText: {
    ...withFont({ fontSize: 13.5, fontWeight: '800', lineHeight: 16, letterSpacing: 0.3 }),
    color: COLORS.primary,
  },
  rowTitle: {
    ...withFont({ fontSize: 17.5, fontWeight: '700', lineHeight: 22 }),
    color: COLORS.textPrimary,
  },
  rowMeta: {
    ...withFont({ fontSize: 15, fontWeight: '500', lineHeight: 19 }),
    color: COLORS.textMuted,
  },
  closingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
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
  mutedText: {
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
  progressWrap: {
    marginTop: SPACING.base,
    gap: 6,
  },
  progressLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressLabel: {
    ...withFont({ fontSize: 15, fontWeight: '600', lineHeight: 19 }),
    color: COLORS.textSecondary,
  },
  progressValue: {
    ...withFont({ fontSize: 15, fontWeight: '800', lineHeight: 19 }),
    color: COLORS.textPrimary,
  },
  refresh: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: SPACING.md,
  },
  refreshText: {
    ...withFont({ fontSize: 15.5, fontWeight: '600', lineHeight: 19 }),
    color: COLORS.textMuted,
  },
});
