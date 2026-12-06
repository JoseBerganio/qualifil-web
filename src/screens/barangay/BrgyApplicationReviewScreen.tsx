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
import { errorMessage, useAuth } from '../../context/AuthContext';
import { useShellData } from '../../context/ShellContext';
import { useToast } from '../../context/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { api, ApiError } from '../../lib/api';
import { currency, formatDate, formatDateTime, timeAgo } from '../../lib/format';
import { useRouter } from '../../lib/router';
import { COLORS, RADII, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';
import type { Application, ApplicationDocument, MessageChannel } from '../../types/domain';

export function BrgyApplicationReviewScreen({ applicationId }: { applicationId: string }) {
  const { user } = useAuth();
  const { navigate } = useRouter();
  const { showToast } = useToast();
  const { isMobile } = useBreakpoint();
  const { refresh: refreshShell } = useShellData();
  const { data, loading, error, reload, setData } = useAsync(() => api.application(applicationId), [applicationId]);

  const [inspectorDoc, setInspectorDoc] = useState<ApplicationDocument | null>(null);
  const [reviewBusy, setReviewBusy] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const [escalateOpen, setEscalateOpen] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [messaging, setMessaging] = useState<{ open: boolean; channel: MessageChannel }>({
    open: false,
    channel: 'RESIDENT_BRGY',
  });

  const app = data;
  const blocking = useMemo(
    () =>
      (app?.documents ?? []).filter((doc) =>
        ['FLAGGED_FOR_REVIEW', 'OCR_PROCESSING', 'NEEDS_REPLACEMENT', 'ESCALATED'].includes(doc.status),
      ),
    [app?.documents],
  );
  const canClear = !!app && blocking.length === 0 && app.barangay_review !== 'CLEARED';
  const alreadyCleared = app?.barangay_review === 'CLEARED';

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
        action === 'VERIFY'
          ? 'Document marked as barangay verified.'
          : action === 'NEEDS_REPLACEMENT'
            ? 'Replacement requested from the resident.'
            : 'Document escalated to the LGU.',
        action === 'VERIFY' ? 'success' : action === 'ESCALATE' ? 'warning' : 'info',
      );
      void refreshShell();
    } catch (err) {
      showToast(errorMessage(err), 'error');
    } finally {
      setReviewBusy(false);
    }
  };

  const handleClear = async () => {
    if (!app) return;
    setActionBusy(true);
    try {
      const result = await api.clearApplication(app.id);
      setData(result.application);
      setClearOpen(false);
      showToast('Application cleared and forwarded to the LGU.', 'success');
      void refreshShell();
    } catch (err) {
      if (err instanceof ApiError) showToast(err.message, 'error');
      else showToast(errorMessage(err), 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handleEscalate = async (remark: string) => {
    if (!app) return;
    setActionBusy(true);
    try {
      const result = await api.escalateApplication(app.id, remark);
      setData(result.application);
      setEscalateOpen(false);
      showToast('Application escalated to the LGU with your remark.', 'warning');
      void refreshShell();
    } catch (err) {
      showToast(errorMessage(err), 'error');
    } finally {
      setActionBusy(false);
    }
  };

  if (loading && !app) {
    return <Text style={styles.loading}>Loading application…</Text>;
  }

  if (error || !app) {
    return (
      <Card style={styles.errorCard}>
        <Ionicons name="alert-circle-outline" size={25} color={COLORS.crimson} />
        <Text style={styles.errorText}>{error ?? 'Application not found.'}</Text>
        <Button label="Back to applications" variant="secondary" onPress={() => navigate('/brgy/applications')} />
      </Card>
    );
  }

  const snapshotResident = app.snapshot.resident as Record<string, string | number | null>;

  return (
    <>
      <PageHeader
        onBack={() => navigate('/brgy/applications')}
        backLabel="Applications"
        eyebrow="Application review"
        title={app.reference_no}
        subtitle={`${app.resident.full_name} · ${app.program.title}`}
        actions={
          <>
            <StatusBadge state={app.stage} />
            <Button
              label="Messages"
              variant="secondary"
              icon="chatbubbles-outline"
              onPress={() => setMessaging({ open: true, channel: 'RESIDENT_BRGY' })}
            />
          </>
        }
      />

      <SplitLayout
        main={
          <>
            <Card>
              <SectionHeader
                title="Submission snapshot"
                subtitle={`Frozen at submission · ${formatDateTime(app.submitted_at)}`}
                action={
                  <View style={styles.lockPill}>
                    <Ionicons name="lock-closed" size={14} color={COLORS.textMuted} />
                    <Text style={styles.lockText}>Immutable</Text>
                  </View>
                }
              />
              <View style={styles.residentRow}>
                <Avatar name={app.resident.full_name} size={49} />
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
              <View style={styles.snapshotNote}>
                <Ionicons name="information-circle-outline" size={16} color={COLORS.textMuted} />
                <Text style={styles.snapshotNoteText}>
                  Program rules may change later, but this submission keeps the rules and profile it was evaluated against.
                </Text>
              </View>
            </Card>

            <Card>
              <SectionHeader
                title="Eligibility at submission"
                subtitle={`${app.match_summary.label} against the frozen program rules`}
                action={<StatusBadge state={app.match_summary.overall} size="sm" />}
              />
              <View style={styles.ruleList}>
                {app.snapshot.rules.map((rule) => (
                  <View key={rule.id} style={styles.ruleRow}>
                    <View style={[styles.ruleIcon, { backgroundColor: rule.status === 'MET' ? COLORS.successLight : rule.status === 'UNMET' ? COLORS.crimsonLight : COLORS.goldLight }]}>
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
                  title="Attached documents"
                  subtitle={`${app.document_counts.verified} of ${app.document_counts.total} resolved`}
                  action={
                    blocking.length ? (
                      <View style={styles.attentionPill}>
                        <Ionicons name="alert-circle" size={15} color={COLORS.crimson} />
                        <Text style={styles.attentionText}>{blocking.length} need attention</Text>
                      </View>
                    ) : (
                      <StatusBadge state="VERIFIED" size="sm" label="All resolved" />
                    )
                  }
                />
              </View>
              {app.documents.map((doc, index) => {
                const flagged = ['FLAGGED_FOR_REVIEW', 'NEEDS_REPLACEMENT', 'OCR_PROCESSING'].includes(doc.status);
                return (
                  <Pressable
                    key={doc.id}
                    onPress={() => setInspectorDoc(doc)}
                    style={({ pressed }) => [
                      styles.docRow,
                      index !== app.documents.length - 1 && styles.docRowBorder,
                      flagged && styles.docRowFlagged,
                      pressed && { opacity: 0.9 },
                    ]}
                  >
                    <View style={[styles.docIcon, flagged && { backgroundColor: COLORS.crimsonLight }]}>
                      <Ionicons name="document-text-outline" size={20} color={flagged ? COLORS.crimson : COLORS.primary} />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={styles.docLabel} numberOfLines={1}>{doc.label}</Text>
                      <Text style={styles.docMeta} numberOfLines={1}>
                        {doc.file_name} · {doc.file_size} · OCR {doc.ocr_confidence}%
                      </Text>
                      {doc.review_remark ? (
                        <Text style={styles.docRemark} numberOfLines={2}>{doc.review_remark}</Text>
                      ) : null}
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
              <SectionHeader title="Barangay clearance" subtitle="Clearance gate before LGU selection" />
              <View style={styles.checkList}>
                <ChecklistItem
                  done={app.resident.residency_status === 'VERIFIED'}
                  label="Resident residency verified"
                  hint={app.resident.residency_status === 'VERIFIED' ? 'Verified' : 'Residency is still pending'}
                />
                <ChecklistItem
                  done={blocking.length === 0}
                  label="All documents resolved"
                  hint={blocking.length === 0 ? 'No open document flags' : `${blocking.length} document(s) still open`}
                />
                <ChecklistItem
                  done={alreadyCleared}
                  label="Application cleared"
                  hint={alreadyCleared ? 'Forwarded to LGU' : 'Clear once the items above are complete'}
                />
              </View>

              {alreadyCleared ? (
                <View style={styles.successBox}>
                  <Ionicons name="checkmark-circle" size={19} color={COLORS.success} />
                  <Text style={styles.successText}>
                    Cleared by {app.barangay_name}. The LGU can now review and select this applicant.
                  </Text>
                </View>
              ) : (
                <View style={styles.clearAction}>
                  <Button
                    label="Clear application"
                    icon="checkmark-done-outline"
                    variant="success"
                    fullWidth
                    disabled={!canClear}
                    onPress={() => setClearOpen(true)}
                  />
                  <Text style={[styles.gateHint, !canClear && { color: COLORS.crimson }]}>
                    {canClear
                      ? 'All documents are resolved. Clearance forwards this case to the LGU.'
                      : blocking.length
                        ? `${blocking.length} document(s) must be verified, replaced or escalated before clearance.`
                        : 'Residency must be verified before clearing this application.'}
                  </Text>
                  <Button
                    label="Escalate to LGU"
                    icon="arrow-up-circle-outline"
                    variant="gold"
                    fullWidth
                    onPress={() => setEscalateOpen(true)}
                  />
                </View>
              )}
            </Card>

            <Card>
              <SectionHeader title="Case coordination" subtitle="Two channels, strictly separated" />
              <View style={styles.channelList}>
                <Pressable
                  onPress={() => setMessaging({ open: true, channel: 'RESIDENT_BRGY' })}
                  style={styles.channelRow}
                >
                  <View style={styles.channelIcon}>
                    <Ionicons name="person-outline" size={19} color={COLORS.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.channelTitle}>Resident ↔ Barangay</Text>
                    <Text style={styles.channelMeta}>Ask for clearer documents or clarifications</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
                </Pressable>
                <Pressable
                  onPress={() => setMessaging({ open: true, channel: 'BRGY_LGU' })}
                  style={styles.channelRow}
                >
                  <View style={[styles.channelIcon, { backgroundColor: COLORS.goldLight }]}>
                    <Ionicons name="shield-outline" size={19} color={COLORS.goldDark} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.channelTitle}>Barangay ↔ LGU</Text>
                    <Text style={styles.channelMeta}>Coordinate escalations with CSWDO officers</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
                </Pressable>
              </View>
              <Text style={styles.channelNote}>
                Residents cannot message the LGU directly. This keeps every case anchored to its barangay record.
              </Text>
            </Card>

            <Card>
              <SectionHeader title="Case facts" />
              <InfoRow label="Last update" value={timeAgo(app.updated_at)} />
              <InfoRow label="Record version" value={`v${app.version}`} />
              <InfoRow label="LGU review" value={app.lgu_review.replace(/_/g, ' ')} />
              <InfoRow label="Barangay review" value={app.barangay_review.replace(/_/g, ' ')} />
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
        role="BARANGAY"
        busy={reviewBusy}
        onClose={() => setInspectorDoc(null)}
        onReview={handleReview}
      />

      <CaseMessagingDrawer
        visible={messaging.open}
        applicationId={app.id}
        referenceNo={app.reference_no}
        role="BARANGAY"
        initialChannel={messaging.channel}
        onClose={() => setMessaging((prev) => ({ ...prev, open: false }))}
      />

      <ConfirmActionDialog
        visible={clearOpen}
        title="Clear this application?"
        message="Clearing confirms that all documents are verified. The case moves to the LGU queue for final review and beneficiary selection."
        confirmLabel="Clear application"
        variant="success"
        icon="checkmark-done-outline"
        loading={actionBusy}
        onCancel={() => setClearOpen(false)}
        onConfirm={() => void handleClear()}
      />

      <ConfirmActionDialog
        visible={escalateOpen}
        title="Escalate to the LGU?"
        message="Use escalation when a document discrepancy or suspected forgery needs LGU adjudication. The case is locked for barangay action until the LGU decides."
        confirmLabel="Escalate application"
        variant="gold"
        icon="arrow-up-circle-outline"
        requireRemark
        remarkLabel="Escalation remark"
        remarkPlaceholder="Describe the discrepancy or concern…"
        loading={actionBusy}
        onCancel={() => setEscalateOpen(false)}
        onConfirm={handleEscalate}
      />
    </>
  );
}

function ChecklistItem({ done, label, hint }: { done: boolean; label: string; hint: string }) {
  return (
    <View style={styles.checkRow}>
      <View style={[styles.checkIcon, { backgroundColor: done ? COLORS.successLight : '#f1f5f9' }]}>
        <Ionicons name={done ? 'checkmark' : 'ellipse-outline'} size={16} color={done ? COLORS.success : COLORS.textMuted} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.checkLabel}>{label}</Text>
        <Text style={styles.checkHint}>{hint}</Text>
      </View>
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
    ...withFont({ fontSize: 19, fontWeight: '800', lineHeight: 24 }),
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
  snapshotNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADII.sm,
    backgroundColor: '#f8fafd',
  },
  snapshotNoteText: {
    ...withFont({ fontSize: 14.5, fontWeight: '500', lineHeight: 19 }),
    color: COLORS.textMuted,
    flex: 1,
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
  attentionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.crimsonLight,
  },
  attentionText: {
    ...withFont({ fontSize: 13.5, fontWeight: '800', lineHeight: 16 }),
    color: COLORS.crimson,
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
  docRowFlagged: {
    backgroundColor: '#fffafa',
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
    color: COLORS.crimson,
    marginTop: 2,
  },
  checkList: {
    gap: SPACING.md,
    marginTop: SPACING.base,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  checkIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkLabel: {
    ...withFont({ fontSize: 16.5, fontWeight: '700', lineHeight: 21 }),
    color: COLORS.textPrimary,
  },
  checkHint: {
    ...withFont({ fontSize: 14.5, fontWeight: '500', lineHeight: 18 }),
    color: COLORS.textMuted,
  },
  successBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    padding: SPACING.md,
    borderRadius: RADII.md,
    backgroundColor: COLORS.successLight,
    marginTop: SPACING.base,
  },
  successText: {
    ...withFont({ fontSize: 15.5, fontWeight: '600', lineHeight: 20 }),
    color: '#12803c',
    flex: 1,
  },
  clearAction: {
    gap: SPACING.sm,
    marginTop: SPACING.base,
  },
  gateHint: {
    ...withFont({ fontSize: 14.5, fontWeight: '500', lineHeight: 19 }),
    color: COLORS.textMuted,
  },
  channelList: {
    gap: SPACING.sm,
    marginTop: SPACING.base,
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
  },
  channelIcon: {
    width: 34,
    height: 34,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.primaryLight,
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
