import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Avatar } from '../../components/shared/Avatar';
import { Button } from '../../components/shared/Button';
import { Card, Divider, SectionHeader } from '../../components/shared/Card';
import { CaseMessagingDrawer } from '../../components/shared/CaseMessagingDrawer';
import { ConfirmActionDialog } from '../../components/shared/ConfirmActionDialog';
import { DocumentOcrInspector } from '../../components/shared/DocumentOcrInspector';
import { InfoRow } from '../../components/shared/EmptyState';
import { PageHeader } from '../../components/shared/PageHeader';
import { SplitLayout } from '../../components/shared/SplitLayout';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { errorMessage } from '../../context/AuthContext';
import { useShellData } from '../../context/ShellContext';
import { useToast } from '../../context/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { api, ApiError } from '../../lib/api';
import { currency, formatDate, formatDateTime, timeAgo } from '../../lib/format';
import { useRouter } from '../../lib/router';
import { COLORS, RADII, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';
import type { ApplicationDocument } from '../../types/domain';

export function LguApplicantEvalScreen({ applicationId }: { applicationId: string }) {
  const { navigate } = useRouter();
  const { showToast } = useToast();
  const { isMobile } = useBreakpoint();
  const { refresh: refreshShell } = useShellData();
  const { data, loading, error, reload, setData } = useAsync(() => api.application(applicationId), [applicationId]);

  const [inspectorDoc, setInspectorDoc] = useState<ApplicationDocument | null>(null);
  const [reviewBusy, setReviewBusy] = useState(false);
  const [selectOpen, setSelectOpen] = useState(false);
  const [deselectOpen, setDeselectOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [messagingOpen, setMessagingOpen] = useState(false);

  const app = data;
  const guard = app?.selection_guard ?? {
    allowed: false,
    reasons: ['Selection state is still loading.'],
    version: app?.version ?? 0,
  };
  const escalatedDocs = useMemo(
    () => (app?.documents ?? []).filter((doc) => doc.status === 'ESCALATED'),
    [app?.documents],
  );
  const snapshotResident = (app?.snapshot.resident ?? {}) as Record<string, string | number | null>;

  const handleReview = async (
    doc: ApplicationDocument,
    action: 'VERIFY' | 'NEEDS_REPLACEMENT' | 'ESCALATE' | 'REJECT',
    remark?: string,
  ) => {
    setReviewBusy(true);
    try {
      const result = await api.reviewDocument(doc.id, action, remark);
      setData(result.application);
      setInspectorDoc(null);
      showToast(
        action === 'VERIFY' ? 'Document adjudicated as valid.' : 'Document rejected with your remark.',
        action === 'VERIFY' ? 'success' : 'warning',
      );
      void refreshShell();
    } catch (err) {
      showToast(errorMessage(err), 'error');
    } finally {
      setReviewBusy(false);
    }
  };

  const select = async (remark: string) => {
    if (!app) return;
    setBusy(true);
    try {
      const result = await api.selectApplication(app.id, guard.version, remark || undefined);
      setData(result.application);
      setSelectOpen(false);
      showToast(`${app.resident.full_name} selected as a beneficiary.`, 'success');
      void refreshShell();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        showToast(err.message, 'error');
        void reload(false);
      } else {
        showToast(errorMessage(err), 'error');
      }
    } finally {
      setBusy(false);
    }
  };

  const deselect = async () => {
    if (!app) return;
    setBusy(true);
    try {
      const result = await api.deselectApplication(app.id, 'Deselected from LGU evaluation.');
      setData(result.application);
      setDeselectOpen(false);
      showToast('Beneficiary selection reverted.', 'info');
      void refreshShell();
    } catch (err) {
      showToast(errorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading && !app) {
    return <Text style={styles.muted}>Loading application…</Text>;
  }

  if (error || !app) {
    return (
      <Card style={styles.errorCard}>
        <Ionicons name="alert-circle-outline" size={25} color={COLORS.crimson} />
        <Text style={styles.errorText}>{error ?? 'Application not found.'}</Text>
        <Button label="Back to applicants" variant="secondary" onPress={() => navigate('/lgu/applicants')} />
      </Card>
    );
  }

  const isSelected = app.stage === 'LGU_SELECTED';
  const isDistributed = app.stage === 'DISTRIBUTED';

  return (
    <>
      <PageHeader
        onBack={() => navigate('/lgu/applicants')}
        backLabel="Applicants"
        eyebrow="Applicant evaluation"
        title={app.reference_no}
        subtitle={`${app.resident.full_name} · ${app.program.title} · ${app.barangay_name}`}
        actions={
          <>
            <StatusBadge state={app.stage} />
            <Button label="Case messages" variant="secondary" icon="chatbubbles-outline" onPress={() => setMessagingOpen(true)} />
          </>
        }
      />

      <SplitLayout
        main={
          <>
            <Card>
              <SectionHeader
                title="Immutable submission snapshot"
                subtitle={`Frozen at submission · ${formatDateTime(app.submitted_at)}`}
                action={
                  <View style={styles.lockPill}>
                    <Ionicons name="lock-closed" size={14} color={COLORS.textMuted} />
                    <Text style={styles.lockText}>Audit-safe</Text>
                  </View>
                }
              />
              <View style={styles.residentRow}>
                <Avatar name={app.resident.full_name} size={51} tone={isSelected ? 'gold' : 'primary'} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.residentName}>{app.resident.full_name}</Text>
                  <Text style={styles.residentMeta}>
                    {app.resident.age} yrs · {app.resident.sex} · {app.barangay_name}
                  </Text>
                </View>
                <StatusBadge state={app.resident.residency_status} size="sm" />
              </View>
              <Divider style={{ marginVertical: SPACING.base }} />
              <View style={styles.infoGrid}>
                <InfoRow layout="stacked" style={styles.infoCell} label="Program" value={app.program.title} />
                <InfoRow layout="stacked" style={styles.infoCell} label="Category" value={app.program.category} />
                <InfoRow layout="stacked" style={styles.infoCell} label="Aid amount" value={currency(app.program.aid_amount)} />
                <InfoRow layout="stacked" style={styles.infoCell} label="Submitted" value={formatDate(app.submitted_at)} />
                <InfoRow
                  layout="stacked"
                  style={styles.infoCell}
                  label="Monthly income"
                  value={currency(Number(snapshotResident.monthly_income ?? app.resident.monthly_income))}
                />
                <InfoRow
                  layout="stacked"
                  style={styles.infoCell}
                  label="Household size"
                  value={`${snapshotResident.household_size ?? app.resident.household_size} members`}
                />
                <InfoRow
                  layout="stacked"
                  style={styles.infoCell}
                  label="Occupation"
                  value={String(snapshotResident.occupation ?? app.resident.occupation ?? '—')}
                />
                <InfoRow layout="stacked" style={styles.infoCell} label="Resident ID" value={app.resident.id.toUpperCase()} />
                <View style={{ width: '100%' }}>
                  <InfoRow
                    layout="stacked"
                    label="Address"
                    value={String(snapshotResident.address ?? app.resident.address)}
                  />
                </View>
              </View>
            </Card>

            <Card>
              <SectionHeader
                title="Eligibility snapshot"
                subtitle={`${app.match_summary.label} · evaluated against the rules frozen at submission`}
                action={<StatusBadge state={app.match_summary.overall} size="sm" />}
              />
              <View style={styles.ruleList}>
                {app.snapshot.rules.map((rule) => (
                  <View key={rule.id} style={styles.ruleRow}>
                    <View
                      style={[
                        styles.ruleIcon,
                        {
                          backgroundColor:
                            rule.status === 'MET' ? COLORS.successLight : rule.status === 'UNMET' ? COLORS.crimsonLight : COLORS.goldLight,
                        },
                      ]}
                    >
                      <Ionicons
                        name={rule.status === 'MET' ? 'checkmark' : rule.status === 'UNMET' ? 'close' : 'help'}
                        size={15}
                        color={rule.status === 'MET' ? COLORS.success : rule.status === 'UNMET' ? COLORS.crimson : COLORS.goldDark}
                      />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={styles.ruleLabel}>{rule.label || rule.field}</Text>
                      <Text style={styles.ruleMeta}>
                        {rule.field.replace(/_/g, ' ')} {rule.operator} {rule.value || '—'} · actual: {String(rule.actual ?? 'unknown')}
                      </Text>
                    </View>
                    <StatusBadge state={rule.status} size="sm" />
                  </View>
                ))}
              </View>
            </Card>

            <Card padding={0}>
              <View style={{ padding: SPACING.cardPad, paddingBottom: SPACING.md }}>
                <SectionHeader
                  title="Documents"
                  subtitle={
                    escalatedDocs.length
                      ? `${escalatedDocs.length} escalated document(s) need LGU adjudication`
                      : `${app.document_counts.verified} of ${app.document_counts.total} resolved`
                  }
                  action={
                    escalatedDocs.length ? (
                      <View style={styles.escalatedPill}>
                        <Ionicons name="arrow-up-circle" size={15} color={COLORS.goldDark} />
                        <Text style={styles.escalatedText}>Action needed</Text>
                      </View>
                    ) : (
                      <StatusBadge state="VERIFIED" size="sm" label="No escalations" />
                    )
                  }
                />
              </View>
              {app.documents.map((doc, index) => {
                const escalated = doc.status === 'ESCALATED';
                return (
                  <Pressable
                    key={doc.id}
                    onPress={() => setInspectorDoc(doc)}
                    style={({ pressed }) => [
                      styles.docRow,
                      index !== app.documents.length - 1 && styles.docRowBorder,
                      escalated && styles.docRowEscalated,
                      pressed && { opacity: 0.9 },
                    ]}
                  >
                    <View style={[styles.docIcon, escalated && { backgroundColor: COLORS.goldLight }]}>
                      <Ionicons name="document-text-outline" size={20} color={escalated ? COLORS.goldDark : COLORS.primary} />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={styles.docLabel} numberOfLines={1}>{doc.label}</Text>
                      <Text style={styles.docMeta} numberOfLines={1}>
                        {doc.file_name} · OCR {doc.ocr_confidence}%{doc.reviewed_by ? ` · ${doc.reviewed_by}` : ''}
                      </Text>
                      {doc.review_remark ? <Text style={styles.docRemark} numberOfLines={2}>{doc.review_remark}</Text> : null}
                    </View>
                    <StatusBadge state={doc.status} size="sm" />
                    <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
                  </Pressable>
                );
              })}
            </Card>
          </>
        }
        side={
          <>
            <Card>
              <SectionHeader title="Selection guard" subtitle="Server-enforced before beneficiary selection" />
              <View style={styles.checkList}>
                <GuardItem done={app.resident.residency_status === 'VERIFIED'} label="Resident residency verified" />
                <GuardItem done={app.barangay_review === 'CLEARED'} label="Barangay clearance recorded" />
                <GuardItem done={escalatedDocs.length === 0} label="Escalated documents adjudicated" />
                <GuardItem done={!isDistributed} label="Payout not yet distributed" />
              </View>

              {guard.reasons.length ? (
                <View style={styles.reasonBox}>
                  {guard.reasons.map((reason) => (
                    <View key={reason} style={styles.reasonRow}>
                      <Ionicons name="lock-closed-outline" size={15} color={COLORS.textMuted} />
                      <Text style={styles.reasonText}>{reason}</Text>
                    </View>
                  ))}
                </View>
              ) : null}

              {isSelected ? (
                <>
                  <View style={styles.selectedBox}>
                    <Ionicons name="checkmark-circle" size={20} color={COLORS.success} />
                    <Text style={styles.selectedText}>
                      Selected as a beneficiary. Record the payout from the distributions workspace.
                    </Text>
                  </View>
                  <View style={styles.sideActions}>
                    <Button
                      label="Go to distributions"
                      icon="cash-outline"
                      fullWidth
                      onPress={() => navigate('/lgu/distributions')}
                    />
                    <Button
                      label="Revert selection"
                      variant="ghost"
                      icon="arrow-undo-outline"
                      fullWidth
                      onPress={() => setDeselectOpen(true)}
                    />
                  </View>
                </>
              ) : isDistributed ? (
                <View style={styles.selectedBox}>
                  <Ionicons name="cube-outline" size={20} color={COLORS.primary} />
                  <Text style={styles.selectedText}>Payout already recorded for this beneficiary.</Text>
                </View>
              ) : (
                <>
                  <Button
                    label="Select beneficiary"
                    icon="checkmark-circle-outline"
                    variant="success"
                    fullWidth
                    disabled={!guard.allowed}
                    onPress={() => setSelectOpen(true)}
                    style={{ marginTop: SPACING.base }}
                  />
                  <Text style={[styles.gateHint, !guard.allowed && { color: COLORS.crimson }]}>
                    {guard.allowed
                      ? 'All conditions are satisfied. Selection records the decision in the audit log.'
                      : 'Resolve the guard conditions above before selecting this applicant.'}
                  </Text>
                </>
              )}
            </Card>

            <Card>
              <SectionHeader title="Case coordination" subtitle="Barangay ↔ LGU channel only" />
              <Pressable onPress={() => setMessagingOpen(true)} style={styles.channelRow}>
                <View style={[styles.channelIcon, { backgroundColor: COLORS.goldLight }]}>
                  <Ionicons name="shield-outline" size={19} color={COLORS.goldDark} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.channelTitle}>Message the barangay</Text>
                  <Text style={styles.channelMeta}>Coordinate document adjudication</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
              </Pressable>
              <Text style={styles.channelNote}>
                Residents cannot be messaged directly by the LGU. Use the barangay as the case intermediary.
              </Text>
            </Card>

            <Card>
              <SectionHeader title="Case facts" />
              <InfoRow label="Last update" value={timeAgo(app.updated_at)} />
              <InfoRow label="Record version" value={`v${app.version}`} />
              <InfoRow label="LGU review" value={app.lgu_review.replace(/_/g, ' ')} />
              <InfoRow label="Barangay review" value={app.barangay_review.replace(/_/g, ' ')} />
              <InfoRow label="Documents" value={`${app.document_counts.total} attached`} />
            </Card>
          </>
        }
      />

      <DocumentOcrInspector
        visible={!!inspectorDoc}
        document={inspectorDoc}
        residentName={app.resident.full_name}
        residentProfile={{
          name: app.resident.full_name,
          birthdate: app.resident.birthdate,
          address: app.resident.address,
          idNumber: app.resident.id_document_number ?? undefined,
        }}
        role="LGU"
        busy={reviewBusy}
        onClose={() => setInspectorDoc(null)}
        onReview={handleReview}
      />

      <CaseMessagingDrawer
        visible={messagingOpen}
        applicationId={app.id}
        referenceNo={app.reference_no}
        role="LGU"
        allowedChannels={['BRGY_LGU']}
        onClose={() => setMessagingOpen(false)}
      />

      <ConfirmActionDialog
        visible={selectOpen}
        title="Select this beneficiary?"
        message={`${app.resident.full_name} will be marked LGU_SELECTED for ${app.program.title}. This unlocks payout recording and is written to the audit log.`}
        confirmLabel="Select beneficiary"
        variant="success"
        icon="checkmark-circle-outline"
        loading={busy}
        onCancel={() => setSelectOpen(false)}
        onConfirm={select}
      />

      <ConfirmActionDialog
        visible={deselectOpen}
        title="Revert this selection?"
        message="The beneficiary returns to the cleared queue and can be re-selected later. The change is recorded in the audit log."
        confirmLabel="Revert selection"
        variant="dangerSoft"
        icon="arrow-undo-outline"
        loading={busy}
        onCancel={() => setDeselectOpen(false)}
        onConfirm={() => void deselect()}
      />
    </>
  );
}

function GuardItem({ done, label }: { done: boolean; label: string }) {
  return (
    <View style={styles.checkRow}>
      <View style={[styles.checkIcon, { backgroundColor: done ? COLORS.successLight : '#f1f5f9' }]}>
        <Ionicons name={done ? 'checkmark' : 'lock-closed'} size={15} color={done ? COLORS.success : COLORS.textMuted} />
      </View>
      <Text style={[styles.checkLabel, !done && { color: COLORS.textMuted }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  muted: {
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
  lockPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADII.pill,
    backgroundColor: '#f1f5f9',
  },
  lockText: {
    ...withFont({ fontSize: 13.5, fontWeight: '700', lineHeight: 16 }),
    color: COLORS.textMuted,
  },
  residentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    marginTop: SPACING.base,
  },
  residentName: {
    ...withFont({ fontSize: 20, fontWeight: '800', lineHeight: 25 }),
    color: COLORS.textPrimary,
  },
  residentMeta: {
    ...withFont({ fontSize: 15, fontWeight: '500', lineHeight: 19 }),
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
  ruleList: {
    marginTop: SPACING.base,
    gap: 8,
  },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  ruleIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ruleLabel: {
    ...withFont({ fontSize: 16.5, fontWeight: '700', lineHeight: 21 }),
    color: COLORS.textPrimary,
  },
  ruleMeta: {
    ...withFont({ fontSize: 14, fontWeight: '500', lineHeight: 17 }),
    color: COLORS.textMuted,
  },
  escalatedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.goldLight,
  },
  escalatedText: {
    ...withFont({ fontSize: 13.5, fontWeight: '800', lineHeight: 16 }),
    color: COLORS.goldDark,
  },
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.cardPad,
    paddingVertical: 12,
    minHeight: 66,
  },
  docRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  docRowEscalated: {
    backgroundColor: '#fffdf5',
  },
  docIcon: {
    width: 38,
    height: 38,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docLabel: {
    ...withFont({ fontSize: 16.5, fontWeight: '700', lineHeight: 21 }),
    color: COLORS.textPrimary,
  },
  docMeta: {
    ...withFont({ fontSize: 14, fontWeight: '500', lineHeight: 17 }),
    color: COLORS.textMuted,
  },
  docRemark: {
    ...withFont({ fontSize: 14.5, fontWeight: '500', lineHeight: 18 }),
    color: COLORS.goldDark,
    marginTop: 2,
  },
  checkList: {
    gap: SPACING.md,
    marginTop: SPACING.base,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  checkIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkLabel: {
    ...withFont({ fontSize: 16, fontWeight: '600', lineHeight: 20 }),
    color: COLORS.textPrimary,
    flex: 1,
  },
  reasonBox: {
    gap: 6,
    marginTop: SPACING.base,
    padding: SPACING.md,
    borderRadius: RADII.md,
    backgroundColor: '#f8fafd',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  reasonRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  reasonText: {
    ...withFont({ fontSize: 15, fontWeight: '500', lineHeight: 19 }),
    color: COLORS.textSecondary,
    flex: 1,
  },
  selectedBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    padding: SPACING.md,
    borderRadius: RADII.md,
    backgroundColor: COLORS.successLight,
    marginTop: SPACING.base,
  },
  selectedText: {
    ...withFont({ fontSize: 15.5, fontWeight: '600', lineHeight: 20 }),
    color: '#12803c',
    flex: 1,
  },
  sideActions: {
    gap: SPACING.sm,
    marginTop: SPACING.base,
  },
  gateHint: {
    ...withFont({ fontSize: 14.5, fontWeight: '500', lineHeight: 19 }),
    color: COLORS.textMuted,
    marginTop: SPACING.sm,
  },
  channelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    minHeight: 62,
    marginTop: SPACING.base,
  },
  channelIcon: {
    width: 34,
    height: 34,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  channelTitle: {
    ...withFont({ fontSize: 16, fontWeight: '700', lineHeight: 20 }),
    color: COLORS.textPrimary,
  },
  channelMeta: {
    ...withFont({ fontSize: 14, fontWeight: '500', lineHeight: 17 }),
    color: COLORS.textMuted,
  },
  channelNote: {
    ...withFont({ fontSize: 14, fontWeight: '500', lineHeight: 18 }),
    color: COLORS.textMuted,
    marginTop: SPACING.md,
  },
});
