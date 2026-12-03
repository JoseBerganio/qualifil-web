import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Avatar } from '../../components/shared/Avatar';
import { Button } from '../../components/shared/Button';
import { Card } from '../../components/shared/Card';
import { FilterTabs } from '../../components/shared/FilterTabs';
import { ProgressBar } from '../../components/shared/EmptyState';
import { PageHeader } from '../../components/shared/PageHeader';
import { ResponsiveDataView, Column } from '../../components/shared/ResponsiveDataView';
import { SearchField } from '../../components/shared/SearchField';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { useAsync } from '../../hooks/useAsync';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { api } from '../../lib/api';
import { timeAgo } from '../../lib/format';
import { useRouter } from '../../lib/router';
import { APPLICATION_TABS } from '../../theme/status';
import { COLORS, RADII, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';
import type { Application } from '../../types/domain';

export function BrgyApplicationsScreen() {
  const { navigate } = useRouter();
  const { isMobile } = useBreakpoint();
  const [stage, setStage] = useState('ALL');
  const [query, setQuery] = useState('');
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const { data, loading, error, reload } = useAsync(() => api.applications(), []);

  const applications = data?.applications ?? [];

  const counts = useMemo(() => {
    const base: Record<string, number> = { ALL: applications.length };
    applications.forEach((app) => {
      base[app.stage] = (base[app.stage] ?? 0) + 1;
    });
    return base;
  }, [applications]);

  const flaggedCount = applications.filter(
    (app) => app.document_counts.flagged > 0 || app.document_counts.escalated > 0,
  ).length;

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return applications.filter((app) => {
      if (stage !== 'ALL' && app.stage !== stage) return false;
      if (flaggedOnly && app.document_counts.flagged === 0 && app.document_counts.escalated === 0) return false;
      if (!needle) return true;
      return (
        app.reference_no.toLowerCase().includes(needle) ||
        app.resident.full_name.toLowerCase().includes(needle) ||
        app.program.title.toLowerCase().includes(needle)
      );
    });
  }, [applications, stage, query, flaggedOnly]);

  const columns: Column<Application>[] = [
    {
      key: 'ref',
      label: 'Reference',
      flex: 0.8,
      render: (app) => (
        <View style={{ gap: 3, width: '100%' }}>
          <View style={styles.refPill}>
            <Text style={styles.refText}>{app.reference_no}</Text>
          </View>
          <Text style={styles.meta}>{timeAgo(app.submitted_at)}</Text>
        </View>
      ),
    },
    {
      key: 'resident',
      label: 'Resident',
      flex: 1.35,
      render: (app) => (
        <View style={styles.personCell}>
          <Avatar name={app.resident.full_name} size={34} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.name} numberOfLines={1}>{app.resident.full_name}</Text>
            <Text style={styles.meta} numberOfLines={1}>{app.barangay_name}</Text>
          </View>
        </View>
      ),
    },
    {
      key: 'program',
      label: 'Program',
      flex: 1.6,
      render: (app) => (
        <View style={{ minWidth: 0, width: '100%' }}>
          <Text style={styles.name} numberOfLines={1}>{app.program.title}</Text>
          <Text style={styles.meta} numberOfLines={1}>{app.program.category}</Text>
        </View>
      ),
    },
    {
      key: 'rules',
      label: 'Eligibility',
      flex: 0.75,
      render: (app) => {
        const total = app.match_summary.total || 1;
        return (
          <View style={{ gap: 4, width: '100%' }}>
            <Text style={styles.cellText}>{app.match_summary.label}</Text>
            <ProgressBar value={app.match_summary.met / total} height={5} color={app.match_summary.met === total ? COLORS.success : COLORS.primary} />
          </View>
        );
      },
    },
    {
      key: 'docs',
      label: 'Documents',
      flex: 0.6,
      render: (app) => {
        const needsAttention = app.document_counts.flagged + app.document_counts.escalated;
        return (
          <View style={styles.docsCell}>
            <Ionicons
              name={needsAttention ? 'alert-circle' : 'checkmark-circle'}
              size={14}
              color={needsAttention ? COLORS.crimson : COLORS.success}
            />
            <Text style={[styles.cellText, needsAttention ? { color: COLORS.crimson } : null]}>
              {app.document_counts.verified}/{app.document_counts.total}
            </Text>
          </View>
        );
      },
    },
    {
      key: 'status',
      label: 'Stage',
      flex: 1,
      render: (app) => (
        <View style={{ gap: 4, width: '100%' }}>
          <StatusBadge state={app.stage} size="sm" />
          {app.barangay_review === 'ESCALATED' ? <Text style={styles.escalatedHint}>Escalated to LGU</Text> : null}
        </View>
      ),
    },
    {
      key: 'action',
      label: '',
      flex: 0,
      minWidth: 128,
      align: 'right',
      render: (app) => (
        <Button label="Review" variant="secondary" size="sm" iconRight="arrow-forward" onPress={() => navigate(`/brgy/applications/${app.id}`)} />
      ),
    },
  ];

  const tabs = APPLICATION_TABS.map((tab) => ({ ...tab, count: counts[tab.key] ?? 0 }));

  return (
    <>
      <PageHeader
        eyebrow="Applications"
        title="Application review"
        subtitle="Inspect submitted documents and OCR matches, then clear or escalate each case."
        actions={<Button label="Refresh" variant="secondary" icon="refresh-outline" onPress={() => void reload()} />}
      />

      <View style={[styles.toolbar, isMobile && styles.toolbarMobile]}>
        <View style={styles.toolbarTop}>
          <SearchField value={query} onChangeText={setQuery} placeholder="Search reference, resident or program" style={{ flex: 1 }} />
          <Pressable
            onPress={() => setFlaggedOnly((value) => !value)}
            style={[styles.flagToggle, flaggedOnly && styles.flagToggleActive]}
          >
            <Ionicons name="alert-circle-outline" size={15} color={flaggedOnly ? COLORS.white : COLORS.crimson} />
            <Text style={[styles.flagText, flaggedOnly && { color: COLORS.white }]}>Flagged {flaggedCount ? `(${flaggedCount})` : ''}</Text>
          </Pressable>
        </View>
        <FilterTabs options={tabs} value={stage} onChange={setStage} />
      </View>

      {error ? (
        <Card style={styles.errorCard}>
          <Ionicons name="cloud-offline-outline" size={18} color={COLORS.crimson} />
          <Text style={styles.errorText}>{error}</Text>
          <Button label="Retry" size="sm" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}

      <Card padding={0} style={{ overflow: 'hidden' }}>
        <ResponsiveDataView
          columns={columns}
          rows={filtered}
          keyExtractor={(app) => app.id}
          onRowPress={(app) => navigate(`/brgy/applications/${app.id}`)}
          emptyTitle={loading ? 'Loading applications…' : 'No applications match this view'}
          emptyMessage={loading ? undefined : 'Try another stage filter, or clear the search term.'}
          emptyIcon="document-text-outline"
          renderCard={(app) => {
            const needsAttention = app.document_counts.flagged + app.document_counts.escalated;
            return (
              <Pressable
                onPress={() => navigate(`/brgy/applications/${app.id}`)}
                style={({ pressed }) => [styles.mobileCard, pressed && { backgroundColor: '#f8faff' }]}
              >
                <View style={styles.mobileCardTop}>
                  <Text style={styles.refText}>{app.reference_no}</Text>
                  <StatusBadge state={app.stage} size="sm" />
                </View>
                <Text style={styles.mobileName} numberOfLines={1}>{app.resident.full_name}</Text>
                <Text style={styles.mobileProgram} numberOfLines={2}>{app.program.title}</Text>
                <View style={styles.mobileStats}>
                  <View style={styles.mobileStat}>
                    <Ionicons name="checkmark-done-outline" size={14} color={COLORS.primary} />
                    <Text style={styles.meta}>{app.match_summary.label}</Text>
                  </View>
                  <View style={styles.mobileStat}>
                    <Ionicons
                      name={needsAttention ? 'alert-circle' : 'document-text-outline'}
                      size={14}
                      color={needsAttention ? COLORS.crimson : COLORS.textMuted}
                    />
                    <Text style={[styles.meta, needsAttention ? { color: COLORS.crimson } : null]}>
                      {app.document_counts.verified}/{app.document_counts.total} docs
                    </Text>
                  </View>
                  <Text style={styles.meta}>{timeAgo(app.submitted_at)}</Text>
                </View>
                <View style={styles.mobileReview}>
                  <Text style={styles.mobileReviewText}>Review application</Text>
                  <Ionicons name="arrow-forward" size={14} color={COLORS.primary} />
                </View>
              </Pressable>
            );
          }}
        />
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  toolbar: {
    gap: SPACING.md,
  },
  toolbarMobile: {
    gap: SPACING.md,
  },
  toolbarTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    flexWrap: 'wrap',
  },
  flagToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 44,
    paddingHorizontal: 14,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: '#f7cfd3',
    backgroundColor: COLORS.crimsonLight,
  },
  flagToggleActive: {
    backgroundColor: COLORS.crimson,
    borderColor: COLORS.crimson,
  },
  flagText: {
    ...withFont({ fontSize: 12, fontWeight: '700', lineHeight: 16 }),
    color: COLORS.crimson,
  },
  refPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.primaryLight,
  },
  refText: {
    ...withFont({ fontSize: 9.5, fontWeight: '800', lineHeight: 12, letterSpacing: 0.2 }),
    color: COLORS.primary,
  },
  personCell: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    width: '100%',
    minWidth: 0,
  },
  name: {
    ...withFont({ fontSize: 12.5, fontWeight: '700', lineHeight: 17 }),
    color: COLORS.textPrimary,
  },
  cellText: {
    ...withFont({ fontSize: 11.5, fontWeight: '700', lineHeight: 15 }),
    color: COLORS.textPrimary,
  },
  meta: {
    ...withFont({ fontSize: 10, fontWeight: '500', lineHeight: 13 }),
    color: COLORS.textMuted,
  },
  docsCell: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    width: '100%',
  },
  escalatedHint: {
    ...withFont({ fontSize: 9.5, fontWeight: '600', lineHeight: 12 }),
    color: COLORS.goldDark,
  },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    borderColor: '#f7cfd3',
    backgroundColor: COLORS.crimsonLight,
  },
  errorText: {
    ...withFont({ fontSize: 12.5, fontWeight: '600', lineHeight: 17 }),
    color: COLORS.crimson,
    flex: 1,
  },
  mobileCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.base,
    gap: 6,
  },
  mobileCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  mobileName: {
    ...withFont({ fontSize: 15, fontWeight: '800', lineHeight: 20 }),
    color: COLORS.textPrimary,
  },
  mobileProgram: {
    ...withFont({ fontSize: 12, fontWeight: '500', lineHeight: 17 }),
    color: COLORS.textSecondary,
  },
  mobileStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    flexWrap: 'wrap',
    marginTop: 4,
  },
  mobileStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  mobileReview: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.md,
    marginTop: 4,
  },
  mobileReviewText: {
    ...withFont({ fontSize: 12, fontWeight: '700', lineHeight: 16 }),
    color: COLORS.primary,
  },
});
