import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Avatar } from '../../components/shared/Avatar';
import { Button } from '../../components/shared/Button';
import { Card, Divider, SectionHeader } from '../../components/shared/Card';
import { ConfirmActionDialog } from '../../components/shared/ConfirmActionDialog';
import { EmptyState, InfoRow } from '../../components/shared/EmptyState';
import { PageHeader } from '../../components/shared/PageHeader';
import { SplitLayout } from '../../components/shared/SplitLayout';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { errorMessage, useAuth } from '../../context/AuthContext';
import { useShellData } from '../../context/ShellContext';
import { useToast } from '../../context/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { api } from '../../lib/api';
import { currency, formatDate, maskId } from '../../lib/format';
import { useRouter } from '../../lib/router';
import { COLORS, RADII, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';
import type { DuplicateFlag, Resident } from '../../types/domain';

type Decision = 'APPROVE' | 'REQUEST_CORRECTION' | 'REJECT';
type Resolution = 'DISTINCT' | 'MERGED';

export function BrgyResidentDetailScreen({ residentId }: { residentId: string }) {
  const { user } = useAuth();
  const { navigate } = useRouter();
  const { showToast } = useToast();
  const { isMobile } = useBreakpoint();
  const { refresh: refreshShell } = useShellData();
  const { data, loading, error, reload } = useAsync(() => api.resident(residentId), [residentId]);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [resolution, setResolution] = useState<Resolution | null>(null);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<'incoming' | 'existing'>('incoming');

  const resident = data?.resident;
  const duplicate = data?.duplicate_flags?.find((flag) => flag.status === 'OPEN');
  const applications = data?.applications ?? [];

  const decisionCopy = useMemo(() => {
    if (decision === 'APPROVE') {
      return {
        title: 'Approve residency?',
        message: `Mark ${resident?.full_name ?? 'this resident'} as VERIFIED. This unlocks their eligibility for LGU programs.`,
        confirm: 'Approve residency',
        variant: 'success' as const,
        requireRemark: false,
      };
    }
    if (decision === 'REQUEST_CORRECTION') {
      return {
        title: 'Request correction?',
        message: 'The resident will be asked to resubmit a clearer or corrected identity document.',
        confirm: 'Request correction',
        variant: 'dangerSoft' as const,
        requireRemark: true,
      };
    }
    return {
      title: 'Reject residency?',
      message: 'The resident record will be rejected. This action is recorded in the audit log.',
      confirm: 'Reject residency',
      variant: 'danger' as const,
      requireRemark: true,
    };
  }, [decision, resident?.full_name]);

  const submitDecision = async (remark: string) => {
    if (!decision) return;
    setBusy(true);
    try {
      await api.residencyDecision(residentId, decision, remark || undefined);
      showToast(
        decision === 'APPROVE'
          ? 'Residency approved.'
          : decision === 'REQUEST_CORRECTION'
            ? 'Correction requested from the resident.'
            : 'Residency rejected.',
        decision === 'REJECT' ? 'warning' : 'success',
      );
      setDecision(null);
      await reload(false);
      void refreshShell();
    } catch (err) {
      showToast(errorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const submitResolution = async (remark: string) => {
    if (!resolution || !duplicate) return;
    setBusy(true);
    try {
      await api.resolveDuplicate(residentId, duplicate.id, resolution, remark || undefined);
      showToast(resolution === 'DISTINCT' ? 'Records confirmed as distinct.' : 'Duplicate record merged.', 'success');
      setResolution(null);
      await reload(false);
      void refreshShell();
    } catch (err) {
      showToast(errorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading && !resident) {
    return <Text style={styles.loading}>Loading resident profile…</Text>;
  }

  if (error || !resident) {
    return (
      <Card style={styles.errorCard}>
        <Ionicons name="alert-circle-outline" size={25} color={COLORS.crimson} />
        <Text style={styles.errorText}>{error ?? 'Resident not found.'}</Text>
        <Button label="Back to residents" variant="secondary" onPress={() => navigate('/brgy/residents')} />
      </Card>
    );
  }

  const isVerified = resident.residency_status === 'VERIFIED';
  const canDecide = user?.role === 'BARANGAY';

  return (
    <>
      <PageHeader
        onBack={() => navigate('/brgy/residents')}
        backLabel="Residency queue"
        eyebrow="Resident profile"
        title={resident.full_name}
        subtitle={`${resident.id.toUpperCase()} · ${resident.barangay_name ?? 'Barangay'} · Submitted ${formatDate(resident.submitted_at)}`}
        actions={<StatusBadge state={resident.residency_status} />}
      />

      <SplitLayout
        main={
          <>
            <Card>
              <View style={[styles.profileHead, isMobile && styles.profileHeadMobile]}>
                <Avatar name={resident.full_name} size={63} tone={resident.duplicate_flag ? 'crimson' : 'primary'} />
                <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                  <Text style={styles.profileName}>{resident.full_name}</Text>
                  <Text style={styles.profileMeta}>
                    {resident.age} years old · {resident.sex} · {resident.civil_status}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                    <StatusBadge state={resident.residency_status} size="sm" />
                    {resident.duplicate_flag ? <StatusBadge state="DUPLICATE_FLAGGED" size="sm" /> : null}
                  </View>
                </View>
              </View>
              <Divider style={{ marginVertical: SPACING.base }} />
              <View style={styles.infoGrid}>
                <InfoRow layout="stacked" style={styles.infoCell} label="Birthdate" value={formatDate(resident.birthdate)} />
                <InfoRow layout="stacked" style={styles.infoCell} label="Civil status" value={resident.civil_status} />
                <InfoRow layout="stacked" style={styles.infoCell} label="Contact" value={resident.contact_number || '—'} />
                <InfoRow layout="stacked" style={styles.infoCell} label="Email" value={resident.email || '—'} />
                <InfoRow layout="stacked" style={styles.infoCell} label="Household size" value={`${resident.household_size} members`} />
                <InfoRow layout="stacked" style={styles.infoCell} label="Monthly income" value={currency(resident.monthly_income)} />
                <InfoRow layout="stacked" style={styles.infoCell} label="Occupation" value={resident.occupation || '—'} />
                <InfoRow layout="stacked" style={styles.infoCell} label="Barangay" value={resident.barangay_name ?? '—'} />
                <View style={{ width: '100%' }}>
                  <InfoRow layout="stacked" label="Address" value={resident.address} />
                </View>
              </View>
            </Card>

            <Card>
              <SectionHeader title="Identity document" subtitle="Submitted proof of identity and residency" />
              <View style={styles.docRow}>
                <View style={styles.docIcon}>
                  <Ionicons name="card-outline" size={22} color={COLORS.primary} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.docType}>{resident.id_document_type || 'Valid Government ID'}</Text>
                  <Text style={styles.docMeta}>ID number {maskId(resident.id_document_number)}</Text>
                </View>
                <StatusBadge state={resident.residency_status === 'VERIFIED' ? 'VERIFIED' : 'PENDING_REVIEW'} size="sm" label={resident.residency_status === 'VERIFIED' ? 'On file' : 'Needs review'} />
              </View>
              <View style={styles.scanTile}>
                <Ionicons name="scan-outline" size={29} color={COLORS.textMuted} />
                <Text style={styles.scanText}>Document scan preview is available inside application review.</Text>
              </View>
            </Card>

            {duplicate ? (
              <DuplicateCard
                flag={duplicate}
                resident={resident}
                tab={tab}
                setTab={setTab}
                isMobile={isMobile}
                onResolve={setResolution}
              />
            ) : null}

            <Card padding={0}>
              <View style={{ padding: SPACING.cardPad, paddingBottom: SPACING.md }}>
                <SectionHeader
                  title="Application history"
                  subtitle="LGU programs this resident has applied to"
                  action={
                    <Text style={styles.countText}>
                      {applications.length} {applications.length === 1 ? 'application' : 'applications'}
                    </Text>
                  }
                />
              </View>
              {applications.length ? (
                applications.map((app, index) => (
                  <Pressable
                    key={app.id}
                    onPress={() => navigate(`/brgy/applications/${app.id}`)}
                    style={({ pressed }) => [
                      styles.appRow,
                      index !== applications.length - 1 && styles.appRowBorder,
                      pressed && { backgroundColor: '#f8faff' },
                    ]}
                  >
                    <View style={styles.appRef}>
                      <Text style={styles.appRefText}>{app.reference_no}</Text>
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={styles.appTitle} numberOfLines={1}>
                        {app.program_title}
                      </Text>
                      <Text style={styles.appMeta}>Submitted {formatDate(app.submitted_at)}</Text>
                    </View>
                    <StatusBadge state={app.stage} size="sm" />
                    <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
                  </Pressable>
                ))
              ) : (
                <EmptyState compact icon="document-outline" title="No applications yet" message="This resident has not applied to any program." />
              )}
            </Card>
          </>
        }
        side={
          <>
            <Card>
              <SectionHeader title="Residency decision" subtitle="Recorded in the append-only audit log" />
              <View style={[styles.decisionState, isVerified && styles.decisionStateVerified]}>
                <Ionicons
                  name={isVerified ? 'shield-checkmark' : resident.residency_status === 'NEEDS_CORRECTION' ? 'alert-circle' : 'time'}
                  size={22}
                  color={isVerified ? COLORS.success : resident.residency_status === 'NEEDS_CORRECTION' ? COLORS.crimson : COLORS.goldDark}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.decisionLabel}>Current status</Text>
                  <Text style={styles.decisionValue}>{resident.residency_status.replace(/_/g, ' ')}</Text>
                </View>
              </View>
              <Text style={styles.decisionHint}>
                {isVerified
                  ? 'This resident is verified and can be selected by the LGU once an application is cleared.'
                  : 'Verify the identity document and address before approving this resident.'}
              </Text>
              <View style={styles.decisionActions}>
                <Button
                  label="Approve residency"
                  icon="checkmark-circle-outline"
                  variant="success"
                  fullWidth
                  disabled={!canDecide || isVerified}
                  onPress={() => setDecision('APPROVE')}
                />
                <Button
                  label="Request correction"
                  icon="refresh-outline"
                  variant="dangerSoft"
                  fullWidth
                  disabled={!canDecide}
                  onPress={() => setDecision('REQUEST_CORRECTION')}
                />
                <Button
                  label="Reject residency"
                  icon="close-circle-outline"
                  variant="ghost"
                  fullWidth
                  disabled={!canDecide}
                  onPress={() => setDecision('REJECT')}
                />
              </View>
            </Card>

            <Card>
              <SectionHeader title="Review note" subtitle="Visible to the resident" />
              <View style={styles.noteBox}>
                <Text style={styles.noteText}>
                  {resident.review_remark || 'No review note has been recorded yet.'}
                </Text>
              </View>
              <InfoRow label="Last reviewed" value={resident.reviewed_at ? formatDate(resident.reviewed_at) : 'Not yet reviewed'} />
            </Card>
          </>
        }
      />

      <ConfirmActionDialog
        visible={!!decision}
        title={decisionCopy.title}
        message={decisionCopy.message}
        confirmLabel={decisionCopy.confirm}
        variant={decisionCopy.variant}
        requireRemark={decisionCopy.requireRemark}
        remarkLabel="Review note"
        remarkPlaceholder="Explain what the resident needs to correct…"
        loading={busy}
        onCancel={() => setDecision(null)}
        onConfirm={submitDecision}
      />

      <ConfirmActionDialog
        visible={!!resolution}
        title={resolution === 'MERGED' ? 'Merge duplicate records?' : 'Confirm records are distinct?'}
        message={
          resolution === 'MERGED'
            ? 'The matched record will be marked as merged. This is recorded in the audit log and cannot be undone from this screen.'
            : 'Both records will be kept and the duplicate flag will be closed.'
        }
        confirmLabel={resolution === 'MERGED' ? 'Merge records' : 'Confirm distinct'}
        variant={resolution === 'MERGED' ? 'danger' : 'primary'}
        icon={resolution === 'MERGED' ? 'git-merge-outline' : 'checkmark-done-outline'}
        requireRemark={resolution === 'MERGED'}
        remarkLabel="Resolution note"
        remarkPlaceholder="Explain why these records should be merged…"
        loading={busy}
        onCancel={() => setResolution(null)}
        onConfirm={submitResolution}
      />
    </>
  );
}

function DuplicateCard({
  flag,
  resident,
  tab,
  setTab,
  isMobile,
  onResolve,
}: {
  flag: DuplicateFlag;
  resident: Resident;
  tab: 'incoming' | 'existing';
  setTab: (tab: 'incoming' | 'existing') => void;
  isMobile: boolean;
  onResolve: (resolution: Resolution) => void;
}) {
  const matched = flag.matched_resident;
  return (
    <Card>
      <SectionHeader
        title="Possible duplicate record"
        subtitle="Compare both records before resolving"
        action={
          <View style={styles.scorePill}>
            <Text style={styles.scoreText}>{flag.match_score}% match</Text>
          </View>
        }
      />
      <View style={styles.reasonList}>
        {flag.reasons.map((reason) => (
          <View key={reason} style={styles.reasonRow}>
            <Ionicons name="alert-circle" size={16} color={COLORS.crimson} />
            <Text style={styles.reasonText}>{reason}</Text>
          </View>
        ))}
      </View>

      {isMobile ? (
        <View style={styles.segment}>
          <Pressable onPress={() => setTab('incoming')} style={[styles.segmentBtn, tab === 'incoming' && styles.segmentBtnActive]}>
            <Text style={[styles.segmentText, tab === 'incoming' && styles.segmentTextActive]}>Incoming record</Text>
          </Pressable>
          <Pressable onPress={() => setTab('existing')} style={[styles.segmentBtn, tab === 'existing' && styles.segmentBtnActive]}>
            <Text style={[styles.segmentText, tab === 'existing' && styles.segmentTextActive]}>Existing record</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={[styles.compareGrid, isMobile && { flexDirection: 'column' }]}>
        {!isMobile || tab === 'incoming' ? (
          <ComparePanel
            title="Incoming record"
            tone="primary"
            resident={resident}
            highlight={['full_name', 'birthdate', 'address']}
          />
        ) : null}
        {!isMobile || tab === 'existing' ? (
          <ComparePanel
            title="Existing record"
            tone="gold"
            resident={matched ?? undefined}
            highlight={['full_name', 'birthdate', 'address']}
          />
        ) : null}
      </View>

      <View style={styles.dupeActions}>
        <Button label="Confirm distinct" variant="secondary" icon="checkmark-done-outline" onPress={() => onResolve('DISTINCT')} />
        <Button label="Merge records" variant="dangerSoft" icon="git-merge-outline" onPress={() => onResolve('MERGED')} />
      </View>
    </Card>
  );
}

function ComparePanel({
  title,
  tone,
  resident,
  highlight,
}: {
  title: string;
  tone: 'primary' | 'gold';
  resident?: Resident;
  highlight: string[];
}) {
  return (
    <View style={[styles.comparePanel, tone === 'gold' && styles.comparePanelGold]}>
      <View style={styles.compareHead}>
        <Text style={styles.compareTitle}>{title}</Text>
        <Text style={styles.compareId}>{resident?.id.toUpperCase() ?? '—'}</Text>
      </View>
      <InfoRow label="Full name" value={resident?.full_name ?? '—'} valueColor={highlight.includes('full_name') ? COLORS.crimson : undefined} />
      <InfoRow label="Birthdate" value={resident ? formatDate(resident.birthdate) : '—'} valueColor={highlight.includes('birthdate') ? COLORS.crimson : undefined} />
      <InfoRow label="Address" value={resident?.address ?? '—'} valueColor={highlight.includes('address') ? COLORS.crimson : undefined} />
      <InfoRow label="Household" value={resident ? `${resident.household_size} members` : '—'} />
      <InfoRow label="ID type" value={resident?.id_document_type ?? '—'} />
      <InfoRow label="Status" value={resident?.residency_status.replace(/_/g, ' ') ?? '—'} />
    </View>
  );
}

const styles = StyleSheet.create({
  loading: {
    ...withFont(TYPOGRAPHY.body),
    color: COLORS.textMuted,
  },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    borderColor: '#f7cfd3',
    backgroundColor: COLORS.crimsonLight,
  },
  errorText: {
    ...withFont(TYPOGRAPHY.bodyStrong),
    color: COLORS.crimson,
    flex: 1,
  },
  profileHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.base,
  },
  profileHeadMobile: {
    alignItems: 'flex-start',
  },
  profileName: {
    ...withFont({ fontSize: 23, fontWeight: '800', lineHeight: 27, letterSpacing: -0.3 }),
    color: COLORS.textPrimary,
  },
  profileMeta: {
    ...withFont(TYPOGRAPHY.caption),
    color: COLORS.textMuted,
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  infoCell: {
    flexBasis: '50%',
    flexGrow: 1,
    minWidth: 240,
    paddingRight: SPACING.md,
  },
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADII.md,
    backgroundColor: '#f8fafd',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: SPACING.base,
  },
  docIcon: {
    width: 40,
    height: 40,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docType: {
    ...withFont({ fontSize: 17, fontWeight: '700', lineHeight: 21 }),
    color: COLORS.textPrimary,
  },
  docMeta: {
    ...withFont({ fontSize: 14.5, fontWeight: '500', lineHeight: 18 }),
    color: COLORS.textMuted,
  },
  scanTile: {
    marginTop: SPACING.md,
    height: 110,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#fbfcfe',
  },
  scanText: {
    ...withFont({ fontSize: 14.5, fontWeight: '500', lineHeight: 18 }),
    color: COLORS.textMuted,
    textAlign: 'center',
    maxWidth: 260,
  },
  countText: {
    ...withFont({ fontSize: 15, fontWeight: '600', lineHeight: 19 }),
    color: COLORS.textMuted,
  },
  appRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.cardPad,
    paddingVertical: 12,
    minHeight: 60,
  },
  appRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  appRef: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.primaryLight,
  },
  appRefText: {
    ...withFont({ fontSize: 13, fontWeight: '800', lineHeight: 16 }),
    color: COLORS.primary,
  },
  appTitle: {
    ...withFont({ fontSize: 16.5, fontWeight: '700', lineHeight: 21 }),
    color: COLORS.textPrimary,
  },
  appMeta: {
    ...withFont({ fontSize: 14, fontWeight: '500', lineHeight: 17 }),
    color: COLORS.textMuted,
  },
  decisionState: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADII.md,
    backgroundColor: COLORS.goldLight,
    marginTop: SPACING.base,
  },
  decisionStateVerified: {
    backgroundColor: COLORS.successLight,
  },
  decisionLabel: {
    ...withFont({ fontSize: 13.5, fontWeight: '800', lineHeight: 16, letterSpacing: 0.6 }),
    color: COLORS.textMuted,
  },
  decisionValue: {
    ...withFont({ fontSize: 17.5, fontWeight: '800', lineHeight: 22 }),
    color: COLORS.textPrimary,
    textTransform: 'capitalize',
  },
  decisionHint: {
    ...withFont(TYPOGRAPHY.caption),
    color: COLORS.textMuted,
    marginTop: SPACING.md,
  },
  decisionActions: {
    gap: SPACING.sm,
    marginTop: SPACING.base,
  },
  noteBox: {
    marginTop: SPACING.base,
    padding: SPACING.md,
    borderRadius: RADII.md,
    backgroundColor: '#f8fafd',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  noteText: {
    ...withFont({ fontSize: 16.5, fontWeight: '500', lineHeight: 22 }),
    color: COLORS.textSecondary,
  },
  scorePill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.crimsonLight,
  },
  scoreText: {
    ...withFont({ fontSize: 14.5, fontWeight: '800', lineHeight: 18 }),
    color: COLORS.crimson,
  },
  reasonList: {
    gap: 6,
    marginTop: SPACING.base,
  },
  reasonRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
  },
  reasonText: {
    ...withFont({ fontSize: 16, fontWeight: '500', lineHeight: 21 }),
    color: COLORS.textSecondary,
    flex: 1,
  },
  segment: {
    flexDirection: 'row',
    gap: 4,
    marginTop: SPACING.md,
    padding: 4,
    borderRadius: RADII.md,
    backgroundColor: '#f1f5f9',
  },
  segmentBtn: {
    flex: 1,
    minHeight: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADII.sm,
  },
  segmentBtnActive: {
    backgroundColor: COLORS.surface,
  },
  segmentText: {
    ...withFont({ fontSize: 15.5, fontWeight: '600', lineHeight: 19 }),
    color: COLORS.textMuted,
  },
  segmentTextActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  compareGrid: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.md,
  },
  comparePanel: {
    flex: 1,
    minWidth: 0,
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.primarySoft,
    backgroundColor: COLORS.primaryLight,
  },
  comparePanelGold: {
    borderColor: '#f3d98a',
    backgroundColor: COLORS.goldLight,
  },
  compareHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  compareTitle: {
    ...withFont({ fontSize: 15, fontWeight: '800', lineHeight: 19 }),
    color: COLORS.textPrimary,
  },
  compareId: {
    ...withFont({ fontSize: 13, fontWeight: '700', lineHeight: 16 }),
    color: COLORS.textMuted,
  },
  dupeActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginTop: SPACING.base,
  },
});
