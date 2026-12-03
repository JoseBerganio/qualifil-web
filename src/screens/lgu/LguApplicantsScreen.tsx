import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Avatar } from '../../components/shared/Avatar';
import { Button } from '../../components/shared/Button';
import { Card } from '../../components/shared/Card';
import { FilterTabs } from '../../components/shared/FilterTabs';
import { PageHeader } from '../../components/shared/PageHeader';
import { ResponsiveDataView, Column } from '../../components/shared/ResponsiveDataView';
import { SearchField } from '../../components/shared/SearchField';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { api } from '../../lib/api';
import { downloadTextFile } from '../../lib/download';
import { timeAgo } from '../../lib/format';
import { useRouter } from '../../lib/router';
import { COLORS, RADII, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';
import type { Application } from '../../types/domain';

function readiness(app: Application): { ready: boolean; reason: string } {
  if (app.stage === 'LGU_SELECTED') return { ready: false, reason: 'Already selected' };
  if (app.stage === 'DISTRIBUTED') return { ready: false, reason: 'Already distributed' };
  if (app.resident.residency_status !== 'VERIFIED') return { ready: false, reason: 'Residency not verified' };
  if (app.document_counts.escalated > 0) return { ready: false, reason: `${app.document_counts.escalated} escalated document(s)` };
  if (app.barangay_review !== 'CLEARED') return { ready: false, reason: 'Barangay clearance pending' };
  return { ready: true, reason: 'Ready for selection' };
}

export function LguApplicantsScreen() {
  const { navigate } = useRouter();
  const { showToast } = useToast();
  const { isMobile } = useBreakpoint();
  const { data, loading, error, reload } = useAsync(() => api.applications(), []);
  const [stage, setStage] = useState('ALL');
  const [query, setQuery] = useState('');
  const [escalatedOnly, setEscalatedOnly] = useState(false);
  const [exporting, setExporting] = useState<'csv' | 'json' | null>(null);

  const applications = data?.applications ?? [];

  const counts = useMemo(() => {
    const base: Record<string, number> = { ALL: applications.length };
    applications.forEach((app) => {
      base[app.stage] = (base[app.stage] ?? 0) + 1;
    });
    return base;
  }, [applications]);

  const escalatedCount = applications.filter((app) => app.document_counts.escalated > 0).length;

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return applications.filter((app) => {
      if (stage !== 'ALL' && app.stage !== stage) return false;
      if (escalatedOnly && app.document_counts.escalated === 0) return false;
      if (!needle) return true;
      return (
        app.reference_no.toLowerCase().includes(needle) ||
        app.resident.full_name.toLowerCase().includes(needle) ||
        app.program.title.toLowerCase().includes(needle) ||
        app.barangay_name.toLowerCase().includes(needle)
      );
    });
  }, [applications, stage, query, escalatedOnly]);

  const exportData = async (format: 'csv' | 'json') => {
    setExporting(format);
    try {
      const content = await api.exportApplicants(format);
      downloadTextFile(`qualifil-applicants-${new Date().toISOString().slice(0, 10)}.${format}`, content, format === 'csv' ? 'text/csv' : 'application/json');
      showToast(`Applicants exported as ${format.toUpperCase()}.`, 'success');
    } catch {
      showToast('Could not export applicants.', 'error');
    } finally {
      setExporting(null);
    }
  };

  const columns: Column<Application>[] = [
    {
      key: 'ref',
      label: 'Reference',
      flex: 0.85,
      render: (app) => (
        <View style={{ gap: 3, width: '100%' }}>
          <Text style={styles.refText}>{app.reference_no}</Text>
          <Text style={styles.meta}>{timeAgo(app.submitted_at)}</Text>
        </View>
      ),
    },
    {
      key: 'resident',
      label: 'Applicant',
      flex: 1.2,
      render: (app) => (
        <View style={styles.personCell}>
          <Avatar name={app.resident.full_name} size={32} tone={app.stage === 'LGU_SELECTED' ? 'gold' : 'primary'} />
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
      flex: 1.3,
      render: (app) => (
        <View style={{ minWidth: 0, width: '100%' }}>
          <Text style={styles.name} numberOfLines={1}>{app.program.title}</Text>
          <Text style={styles.meta} numberOfLines={1}>{app.program.category}</Text>
        </View>
      ),
    },
    {
      key: 'guard',
      label: 'Selection guard',
      flex: 1.25,
      render: (app) => {
        const state = readiness(app);
        return (
          <View style={styles.guardCell}>
            <Ionicons
              name={state.ready ? 'lock-open-outline' : 'lock-closed-outline'}
              size={14}
              color={state.ready ? COLORS.success : COLORS.textMuted}
            />
            <Text style={[styles.meta, styles.guardText, state.ready && { color: COLORS.success, fontWeight: '600' }]} numberOfLines={2}>
              {state.reason}
            </Text>
          </View>
        );
      },
    },
    {
      key: 'docs',
      label: 'Docs',
      flex: 0.55,
      render: (app) => (
        <Text style={[styles.cellText, app.document_counts.escalated ? { color: COLORS.crimson } : null]}>
          {app.document_counts.verified}/{app.document_counts.total}
        </Text>
      ),
    },
    {
      key: 'status',
      label: 'Stage',
      flex: 0.85,
      render: (app) => <StatusBadge state={app.stage} size="sm" />,
    },
    {
      key: 'action',
      label: '',
      flex: 0.6,
      align: 'right',
      render: (app) => (
        <Button label="Evaluate" variant="secondary" size="sm" iconRight="arrow-forward" onPress={() => navigate(`/lgu/applicants/${app.id}`)} />
      ),
    },
  ];

  const tabs = [
    { key: 'ALL', label: 'All applicants', count: counts.ALL ?? 0 },
    { key: 'SUBMITTED', label: 'Submitted', count: counts.SUBMITTED ?? 0 },
    { key: 'BRGY_CLEARED', label: 'Cleared', count: counts.BRGY_CLEARED ?? 0 },
    { key: 'ESCALATED', label: 'Escalated', count: counts.ESCALATED ?? 0 },
    { key: 'LGU_SELECTED', label: 'Selected', count: counts.LGU_SELECTED ?? 0 },
    { key: 'DISTRIBUTED', label: 'Distributed', count: counts.DISTRIBUTED ?? 0 },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Beneficiary selection"
        title="Applicants"
        subtitle="Review frozen submission snapshots, adjudicate escalated documents and select verified beneficiaries."
        actions={
          <>
            <Button label="CSV" variant="secondary" size="sm" icon="download-outline" loading={exporting === 'csv'} onPress={() => void exportData('csv')} />
            <Button label="JSON" variant="secondary" size="sm" icon="code-download-outline" loading={exporting === 'json'} onPress={() => void exportData('json')} />
          </>
        }
      />

      <View style={[styles.toolbar, isMobile && styles.toolbarMobile]}>
        <View style={styles.toolbarTop}>
          <SearchField value={query} onChangeText={setQuery} placeholder="Search reference, applicant, program or barangay" style={{ flex: 1 }} />
          <Pressable
            onPress={() => setEscalatedOnly((value) => !value)}
            style={[styles.flagToggle, escalatedOnly && styles.flagToggleActive]}
          >
            <Ionicons name="arrow-up-circle-outline" size={15} color={escalatedOnly ? COLORS.white : COLORS.goldDark} />
            <Text style={[styles.flagText, escalatedOnly && { color: COLORS.white }]}>Escalated {escalatedCount ? `(${escalatedCount})` : ''}</Text>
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
          onRowPress={(app) => navigate(`/lgu/applicants/${app.id}`)}
          emptyTitle={loading ? 'Loading applicants…' : 'No applicants match this view'}
          emptyMessage={loading ? undefined : 'Try another stage filter or clear the search term.'}
          emptyIcon="people-outline"
          renderCard={(app) => {
            const state = readiness(app);
            return (
              <Pressable
                onPress={() => navigate(`/lgu/applicants/${app.id}`)}
                style={({ pressed }) => [styles.mobileCard, pressed && { backgroundColor: '#f8faff' }]}
              >
                <View style={styles.mobileTop}>
                  <Text style={styles.refText}>{app.reference_no}</Text>
                  <StatusBadge state={app.stage} size="sm" />
                </View>
                <View style={styles.personCell}>
                  <Avatar name={app.resident.full_name} size={40} tone={app.stage === 'LGU_SELECTED' ? 'gold' : 'primary'} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.mobileName} numberOfLines={1}>{app.resident.full_name}</Text>
                    <Text style={styles.meta} numberOfLines={1}>{app.barangay_name}</Text>
                  </View>
                </View>
                <Text style={styles.mobileProgram} numberOfLines={2}>{app.program.title}</Text>
                <View style={[styles.guardBox, state.ready && styles.guardBoxReady]}>
                  <Ionicons
                    name={state.ready ? 'lock-open-outline' : 'lock-closed-outline'}
                    size={14}
                    color={state.ready ? COLORS.success : COLORS.textMuted}
                  />
                  <Text style={[styles.guardText, state.ready && { color: COLORS.success }]}>{state.reason}</Text>
                </View>
                <View style={styles.mobileFooter}>
                  <Text style={styles.meta}>
                    {app.document_counts.verified}/{app.document_counts.total} docs · {timeAgo(app.submitted_at)}
                  </Text>
                  <View style={styles.openRow}>
                    <Text style={styles.openText}>Evaluate</Text>
                    <Ionicons name="arrow-forward" size={14} color={COLORS.primary} />
                  </View>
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
    borderColor: '#f3d98a',
    backgroundColor: COLORS.goldLight,
  },
  flagToggleActive: {
    backgroundColor: COLORS.goldDark,
    borderColor: COLORS.goldDark,
  },
  flagText: {
    ...withFont({ fontSize: 12, fontWeight: '700', lineHeight: 16 }),
    color: COLORS.goldDark,
  },
  refText: {
    ...withFont({ fontSize: 11, fontWeight: '800', lineHeight: 14, letterSpacing: 0.2 }),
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
    ...withFont({ fontSize: 12, fontWeight: '700', lineHeight: 16 }),
    color: COLORS.textPrimary,
  },
  meta: {
    ...withFont({ fontSize: 10, fontWeight: '500', lineHeight: 13 }),
    color: COLORS.textMuted,
  },
  guardCell: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 5,
    width: '100%',
  },
  guardText: {
    flex: 1,
    minWidth: 0,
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
    gap: 8,
  },
  mobileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  mobileName: {
    ...withFont({ fontSize: 15, fontWeight: '800', lineHeight: 20 }),
    color: COLORS.textPrimary,
  },
  mobileProgram: {
    ...withFont({ fontSize: 12, fontWeight: '500', lineHeight: 17 }),
    color: COLORS.textSecondary,
  },
  guardBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADII.sm,
    backgroundColor: '#f1f5f9',
  },
  guardBoxReady: {
    backgroundColor: COLORS.successLight,
  },
  guardText: {
    ...withFont({ fontSize: 10.5, fontWeight: '600', lineHeight: 14 }),
    color: COLORS.textSecondary,
    flex: 1,
  },
  mobileFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.md,
  },
  openRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  openText: {
    ...withFont({ fontSize: 12, fontWeight: '700', lineHeight: 16 }),
    color: COLORS.primary,
  },
});
