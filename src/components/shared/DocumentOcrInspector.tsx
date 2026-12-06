import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { formatDateTime } from '../../lib/format';
import { COLORS, RADII, SHADOWS, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';
import type { ApplicationDocument } from '../../types/domain';
import type { StaffRole } from '../../types/auth';
import { Button, ButtonVariant } from './Button';
import { StatusBadge } from './StatusBadge';
import { ProgressBar } from './EmptyState';

interface DocumentOcrInspectorProps {
  visible: boolean;
  document: ApplicationDocument | null;
  residentName: string;
  residentProfile?: {
    name?: string;
    birthdate?: string;
    address?: string;
    idNumber?: string;
  };
  role: StaffRole;
  busy?: boolean;
  onClose: () => void;
  onReview: (document: ApplicationDocument, action: 'VERIFY' | 'NEEDS_REPLACEMENT' | 'ESCALATE' | 'REJECT', remark?: string) => void;
}

interface InspectorAction {
  action: 'VERIFY' | 'NEEDS_REPLACEMENT' | 'ESCALATE' | 'REJECT';
  label: string;
  variant: ButtonVariant;
  icon: keyof typeof Ionicons.glyphMap;
  requiresRemark?: boolean;
}

function actionsFor(doc: ApplicationDocument, role: StaffRole): InspectorAction[] {
  if (role === 'BARANGAY') {
    if (doc.status === 'ESCALATED' || doc.status === 'BRGY_VERIFIED' || doc.status === 'LGU_VERIFIED' || doc.status === 'REJECTED') {
      return [];
    }
    return [
      { action: 'VERIFY', label: 'Mark verified', variant: 'success', icon: 'checkmark-circle-outline' },
      { action: 'NEEDS_REPLACEMENT', label: 'Request replacement', variant: 'dangerSoft', icon: 'refresh-outline', requiresRemark: true },
      { action: 'ESCALATE', label: 'Escalate to LGU', variant: 'gold', icon: 'arrow-up-circle-outline', requiresRemark: true },
    ];
  }
  if (doc.status !== 'ESCALATED') return [];
  return [
    { action: 'VERIFY', label: 'Adjudicate as valid', variant: 'success', icon: 'checkmark-circle-outline' },
    { action: 'REJECT', label: 'Reject document', variant: 'danger', icon: 'close-circle-outline', requiresRemark: true },
  ];
}

export function DocumentOcrInspector({
  visible,
  document,
  residentName,
  residentProfile,
  role,
  busy,
  onClose,
  onReview,
}: DocumentOcrInspectorProps) {
  const { isMobile } = useBreakpoint();
  const [tab, setTab] = useState<'scan' | 'ocr'>('scan');
  const [zoom, setZoom] = useState(1);
  const [pending, setPending] = useState<InspectorAction | null>(null);
  const [remark, setRemark] = useState('');

  useEffect(() => {
    if (visible) {
      setTab('scan');
      setZoom(1);
      setPending(null);
      setRemark('');
    }
  }, [visible, document?.id]);

  if (!document) return null;

  const confidence = document.ocr_confidence;
  const confidenceColor = confidence >= 85 ? COLORS.primary : COLORS.crimson;
  const actions = actionsFor(document, role);
  const fields = document.ocr_fields.length
    ? document.ocr_fields
    : [
        { key: 'Full Name', value: residentName.toUpperCase(), match: true },
        { key: 'Birthdate', value: residentProfile?.birthdate ?? '—', match: true },
        { key: 'Address', value: residentProfile?.address ?? '—', match: true },
        { key: 'ID Number', value: residentProfile?.idNumber ?? '—', match: true },
      ];
  const discrepancies = fields.filter((field) => !field.match).length;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.shell, isMobile ? styles.shellMobile : styles.shellDesktop]}>
          <View style={styles.header}>
            <View style={styles.headerIcon}>
              <Ionicons name="scan-outline" size={21} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.title} numberOfLines={1}>
                {document.label}
              </Text>
              <Text style={styles.subtitle} numberOfLines={1}>
                {document.file_name} · {document.file_size} · Uploaded {formatDateTime(document.uploaded_at)}
              </Text>
            </View>
            <StatusBadge state={document.status} size="sm" />
            <Pressable onPress={onClose} style={styles.close} accessibilityLabel="Close inspector">
              <Ionicons name="close" size={22} color={COLORS.textSecondary} />
            </Pressable>
          </View>

          {isMobile ? (
            <View style={styles.segment}>
              <SegmentButton label="Document scan" active={tab === 'scan'} onPress={() => setTab('scan')} icon="image-outline" />
              <SegmentButton label="OCR fields & match" active={tab === 'ocr'} onPress={() => setTab('ocr')} icon="text-outline" />
            </View>
          ) : null}

          <View style={[styles.body, isMobile && { flexDirection: 'column' }]}>
            {!isMobile || tab === 'scan' ? (
              <View style={[styles.pane, isMobile && styles.paneMobile]}>
                <View style={styles.paneHeader}>
                  <Text style={styles.paneLabel}>DOCUMENT SCAN</Text>
                  <View style={styles.zoomRow}>
                    <ZoomButton label="100%" active={zoom === 1} onPress={() => setZoom(1)} />
                    <ZoomButton label="150%" active={zoom === 1.5} onPress={() => setZoom(1.5)} />
                  </View>
                </View>
                <ScrollView contentContainerStyle={styles.scanWrap} showsVerticalScrollIndicator={false}>
                  <View style={[styles.paper, { transform: [{ scale: zoom }] }]}>
                    <View style={styles.paperTop}>
                      <View style={styles.paperSeal}>
                        <Text style={styles.paperSealText}>REPUBLIC OF THE PHILIPPINES</Text>
                        <Text style={styles.paperSealSub}>City of Silay</Text>
                      </View>
                      <Text style={styles.paperDocType}>{document.document_type.toUpperCase()}</Text>
                    </View>
                    <View style={styles.paperBody}>
                      <Text style={styles.paperName}>{residentName.toUpperCase()}</Text>
                      <Text style={styles.paperLine}>Address: {residentProfile?.address ?? '—'}</Text>
                      <Text style={styles.paperLine}>Birthdate: {residentProfile?.birthdate ?? '—'}</Text>
                      <Text style={styles.paperLine}>ID No.: {residentProfile?.idNumber ?? '—'}</Text>
                      <View style={styles.paperRule} />
                      <View style={[styles.paperRule, { width: '82%' }]} />
                      <View style={[styles.paperRule, { width: '64%' }]} />
                      <View style={[styles.paperRule, { width: '74%' }]} />
                      <View style={styles.stamp}>
                        <Text style={styles.stampText}>QUALIFIL VERIFIED</Text>
                        <Text style={styles.stampDate}>{formatDateTime(document.uploaded_at).split('·')[0]}</Text>
                      </View>
                    </View>
                    <View style={styles.scanHint}>
                      <Ionicons name="information-circle-outline" size={15} color={COLORS.textMuted} />
                      <Text style={styles.scanHintText}>Demo scan preview — seeded document image placeholder.</Text>
                    </View>
                  </View>
                </ScrollView>
              </View>
            ) : null}

            {!isMobile || tab === 'ocr' ? (
              <View style={[styles.pane, styles.paneRight, isMobile && styles.paneMobile]}>
                <ScrollView contentContainerStyle={styles.ocrScroll} showsVerticalScrollIndicator={false}>
                  <View style={styles.confidenceCard}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.paneLabel}>TESSERACT OCR CONFIDENCE</Text>
                      <View style={styles.confidenceRow}>
                        <Text style={[styles.confidenceValue, { color: confidenceColor }]}>{confidence}%</Text>
                        <Text style={styles.confidenceHint}>
                          {confidence >= 85 ? 'High confidence' : 'Low confidence — verify manually'}
                        </Text>
                      </View>
                      <ProgressBar value={confidence / 100} color={confidenceColor} height={7} />
                    </View>
                    <View style={[styles.discrepancyPill, discrepancies ? styles.discrepancyPillAlert : null]}>
                      <Ionicons
                        name={discrepancies ? 'alert-circle' : 'checkmark-circle'}
                        size={16}
                        color={discrepancies ? COLORS.crimson : COLORS.success}
                      />
                      <Text style={[styles.discrepancyText, { color: discrepancies ? COLORS.crimson : COLORS.success }]}>
                        {discrepancies ? `${discrepancies} discrepancy` : 'All fields match'}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.blockLabel}>EXTRACTED FIELDS</Text>
                  <View style={styles.fieldList}>
                    {fields.map((field, index) => (
                      <View
                        key={`${field.key}-${index}`}
                        style={[styles.fieldRow, !field.match && styles.fieldRowAlert]}
                      >
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text style={styles.fieldKey}>{field.key}</Text>
                          <Text style={[styles.fieldValue, !field.match && { color: COLORS.crimson }]} numberOfLines={2}>
                            {field.value}
                          </Text>
                        </View>
                        <View style={[styles.matchPill, { backgroundColor: field.match ? COLORS.successLight : COLORS.crimsonLight }]}>
                          <Ionicons
                            name={field.match ? 'checkmark' : 'close'}
                            size={15}
                            color={field.match ? COLORS.success : COLORS.crimson}
                          />
                          <Text style={[styles.matchText, { color: field.match ? COLORS.success : COLORS.crimson }]}>
                            {field.match ? 'Match' : 'Discrepancy'}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>

                  <Text style={styles.blockLabel}>RESIDENT PROFILE COMPARISON</Text>
                  <View style={styles.compareCard}>
                    <CompareRow label="Full name" profile={residentName} extracted={fields[0]?.value} match={fields[0]?.match} />
                    <CompareRow label="Birthdate" profile={residentProfile?.birthdate} extracted={fields[1]?.value} match={fields[1]?.match} />
                    <CompareRow label="Address" profile={residentProfile?.address} extracted={fields[2]?.value} match={fields[2]?.match} />
                    <CompareRow label="ID number" profile={residentProfile?.idNumber} extracted={fields[3]?.value} match={fields[3]?.match} last />
                  </View>

                  {document.review_remark ? (
                    <View style={styles.remarkCard}>
                      <Text style={styles.remarkLabel}>REVIEW REMARK</Text>
                      <Text style={styles.remarkText}>{document.review_remark}</Text>
                      {document.reviewed_by ? (
                        <Text style={styles.remarkMeta}>
                          {document.reviewed_by} · {formatDateTime(document.reviewed_at)}
                        </Text>
                      ) : null}
                    </View>
                  ) : null}
                </ScrollView>
              </View>
            ) : null}
          </View>

          <View style={styles.footer}>
            {pending ? (
              <View style={styles.pendingWrap}>
                <TextInput
                  value={remark}
                  onChangeText={setRemark}
                  placeholder="Explain the reason for this decision…"
                  placeholderTextColor={COLORS.textMuted}
                  multiline
                  style={styles.remarkInput}
                />
                <View style={styles.pendingActions}>
                  <Button label="Cancel" variant="ghost" size="sm" onPress={() => setPending(null)} />
                  <Button
                    label={pending.label}
                    variant={pending.variant}
                    size="sm"
                    loading={busy}
                    disabled={!remark.trim()}
                    onPress={() => {
                      onReview(document, pending.action, remark.trim());
                      setPending(null);
                      setRemark('');
                    }}
                  />
                </View>
              </View>
            ) : actions.length ? (
              <View style={styles.actionRow}>
                {actions.map((action) => (
                  <Button
                    key={action.action}
                    label={action.label}
                    variant={action.variant}
                    icon={action.icon}
                    size="sm"
                    onPress={() => {
                      if (action.requiresRemark) {
                        setPending(action);
                        setRemark('');
                      } else {
                        onReview(document, action.action);
                      }
                    }}
                  />
                ))}
              </View>
            ) : (
              <View style={styles.noAction}>
                <Ionicons
                  name={document.status === 'ESCALATED' ? 'time-outline' : 'shield-checkmark-outline'}
                  size={18}
                  color={document.status === 'ESCALATED' ? COLORS.goldDark : COLORS.success}
                />
                <Text style={styles.noActionText}>
                  {document.status === 'ESCALATED'
                    ? role === 'BARANGAY'
                      ? 'Awaiting LGU adjudication — this document is locked for barangay staff.'
                      : 'This document is not escalated for LGU review.'
                    : `No further document action needed — ${document.status.replace(/_/g, ' ').toLowerCase()}.`}
                </Text>
              </View>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

function SegmentButton({ label, active, onPress, icon }: { label: string; active: boolean; onPress: () => void; icon: keyof typeof Ionicons.glyphMap }) {
  return (
    <Pressable onPress={onPress} style={[styles.segmentButton, active && styles.segmentButtonActive]}>
      <Ionicons name={icon} size={17} color={active ? COLORS.primary : COLORS.textMuted} />
      <Text style={[styles.segmentLabel, active && styles.segmentLabelActive]}>{label}</Text>
    </Pressable>
  );
}

function ZoomButton({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.zoomButton, active && styles.zoomButtonActive]}>
      <Text style={[styles.zoomText, active && styles.zoomTextActive]}>{label}</Text>
    </Pressable>
  );
}

function CompareRow({
  label,
  profile,
  extracted,
  match,
  last,
}: {
  label: string;
  profile?: string;
  extracted?: string;
  match?: boolean;
  last?: boolean;
}) {
  return (
    <View style={[styles.compareRow, !last && styles.compareRowBorder]}>
      <Text style={styles.compareLabel}>{label}</Text>
      <View style={styles.compareCols}>
        <View style={{ flex: 1 }}>
          <Text style={styles.compareColLabel}>PROFILE</Text>
          <Text style={styles.compareValue} numberOfLines={2}>{profile ?? '—'}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.compareColLabel}>EXTRACTED</Text>
          <Text style={[styles.compareValue, match === false && { color: COLORS.crimson }]} numberOfLines={2}>
            {extracted ?? '—'}
          </Text>
        </View>
        <Ionicons
          name={match === false ? 'alert-circle' : 'checkmark-circle'}
          size={18}
          color={match === false ? COLORS.crimson : COLORS.success}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: COLORS.backdrop,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  shell: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.hero,
    overflow: 'hidden',
    ...SHADOWS.modal,
  },
  shellDesktop: {
    width: '100%',
    maxWidth: 1040,
    height: '88%',
    maxHeight: 760,
  },
  shellMobile: {
    width: '100%',
    height: '100%',
    maxWidth: 520,
    borderRadius: RADII.hero,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.cardPad,
    paddingVertical: SPACING.base,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerIcon: {
    width: 38,
    height: 38,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...withFont({ fontSize: 19, fontWeight: '800', lineHeight: 24 }),
    color: COLORS.textPrimary,
  },
  subtitle: {
    ...withFont({ fontSize: 15.5, fontWeight: '500', lineHeight: 19 }),
    color: COLORS.textMuted,
  },
  close: {
    width: 36,
    height: 36,
    borderRadius: RADII.pill,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  segment: {
    flexDirection: 'row',
    gap: 4,
    margin: SPACING.md,
    padding: 4,
    borderRadius: RADII.md,
    backgroundColor: '#f1f5f9',
  },
  segmentButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 40,
    borderRadius: RADII.sm,
  },
  segmentButtonActive: {
    backgroundColor: COLORS.surface,
    ...SHADOWS.card,
  },
  segmentLabel: {
    ...withFont({ fontSize: 16, fontWeight: '600', lineHeight: 20 }),
    color: COLORS.textMuted,
  },
  segmentLabelActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  body: {
    flex: 1,
    flexDirection: 'row',
    minHeight: 0,
  },
  pane: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#f8fafd',
  },
  paneMobile: {
    flex: 1,
  },
  paneRight: {
    backgroundColor: COLORS.surface,
    borderLeftWidth: 1,
    borderLeftColor: COLORS.border,
  },
  paneHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.base,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  paneLabel: {
    ...withFont({ fontSize: 13.5, fontWeight: '800', lineHeight: 17, letterSpacing: 0.8 }),
    color: COLORS.textMuted,
  },
  zoomRow: {
    flexDirection: 'row',
    gap: 4,
  },
  zoomButton: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADII.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  zoomButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  zoomText: {
    ...withFont({ fontSize: 14.5, fontWeight: '700', lineHeight: 18 }),
    color: COLORS.textSecondary,
  },
  zoomTextActive: {
    color: COLORS.white,
  },
  scanWrap: {
    padding: SPACING.base,
    alignItems: 'center',
    minHeight: '100%',
  },
  paper: {
    width: '94%',
    maxWidth: 380,
    backgroundColor: '#ffffff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#dbe3ef',
    padding: SPACING.base,
    gap: SPACING.md,
    shadowColor: '#0f172a',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
  },
  paperTop: {
    alignItems: 'center',
    gap: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#e7ecf4',
    paddingBottom: SPACING.sm,
  },
  paperSeal: {
    alignItems: 'center',
  },
  paperSealText: {
    ...withFont({ fontSize: 12.5, fontWeight: '700', letterSpacing: 0.6, lineHeight: 14 }),
    color: COLORS.textMuted,
  },
  paperSealSub: {
    ...withFont({ fontSize: 13, fontWeight: '600', lineHeight: 15 }),
    color: COLORS.textMuted,
  },
  paperDocType: {
    ...withFont({ fontSize: 15, fontWeight: '800', letterSpacing: 1, lineHeight: 19 }),
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  paperBody: {
    gap: 7,
  },
  paperName: {
    ...withFont({ fontSize: 18, fontWeight: '800', lineHeight: 22, letterSpacing: 0.4 }),
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  paperLine: {
    ...withFont({ fontSize: 14, fontWeight: '500', lineHeight: 18 }),
    color: COLORS.textSecondary,
  },
  paperRule: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#eef2f8',
    marginTop: 3,
  },
  stamp: {
    alignSelf: 'flex-end',
    marginTop: SPACING.md,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    transform: [{ rotate: '-6deg' }],
    opacity: 0.85,
  },
  stampText: {
    ...withFont({ fontSize: 13, fontWeight: '800', letterSpacing: 0.6, lineHeight: 15 }),
    color: COLORS.primary,
  },
  stampDate: {
    ...withFont({ fontSize: 12, fontWeight: '600', lineHeight: 14 }),
    color: COLORS.primary,
    textAlign: 'center',
  },
  scanHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: SPACING.xs,
  },
  scanHintText: {
    ...withFont({ fontSize: 13.5, fontWeight: '500', lineHeight: 17 }),
    color: COLORS.textMuted,
  },
  ocrScroll: {
    padding: SPACING.base,
    gap: SPACING.md,
  },
  confidenceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADII.md,
    backgroundColor: '#f8fafd',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  confidenceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: SPACING.sm,
    marginVertical: 2,
  },
  confidenceValue: {
    ...withFont({ fontSize: 28, fontWeight: '800', lineHeight: 32, letterSpacing: -0.5 }),
  },
  confidenceHint: {
    ...withFont({ fontSize: 14.5, fontWeight: '500', lineHeight: 18 }),
    color: COLORS.textMuted,
  },
  discrepancyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.successLight,
    alignSelf: 'flex-start',
  },
  discrepancyPillAlert: {
    backgroundColor: COLORS.crimsonLight,
  },
  discrepancyText: {
    ...withFont({ fontSize: 14, fontWeight: '700', lineHeight: 17 }),
  },
  blockLabel: {
    ...withFont({ fontSize: 13.5, fontWeight: '800', lineHeight: 17, letterSpacing: 0.8 }),
    color: COLORS.textMuted,
    marginTop: 2,
  },
  fieldList: {
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  fieldRowAlert: {
    backgroundColor: COLORS.crimsonLight,
  },
  fieldKey: {
    ...withFont({ fontSize: 14, fontWeight: '700', lineHeight: 17, letterSpacing: 0.3 }),
    color: COLORS.textMuted,
  },
  fieldValue: {
    ...withFont({ fontSize: 17, fontWeight: '600', lineHeight: 22 }),
    color: COLORS.textPrimary,
  },
  matchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: RADII.pill,
  },
  matchText: {
    ...withFont({ fontSize: 13.5, fontWeight: '700', lineHeight: 16 }),
  },
  compareCard: {
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  compareRow: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 9,
    gap: 5,
  },
  compareRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  compareLabel: {
    ...withFont({ fontSize: 14, fontWeight: '700', lineHeight: 17, letterSpacing: 0.3 }),
    color: COLORS.textMuted,
  },
  compareCols: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  compareColLabel: {
    ...withFont({ fontSize: 13, fontWeight: '800', lineHeight: 15, letterSpacing: 0.6 }),
    color: COLORS.textMuted,
  },
  compareValue: {
    ...withFont({ fontSize: 15.5, fontWeight: '600', lineHeight: 19 }),
    color: COLORS.textPrimary,
  },
  remarkCard: {
    padding: SPACING.md,
    borderRadius: RADII.md,
    backgroundColor: COLORS.goldLight,
    gap: 3,
  },
  remarkLabel: {
    ...withFont({ fontSize: 13.5, fontWeight: '800', lineHeight: 17, letterSpacing: 0.8 }),
    color: COLORS.goldDark,
  },
  remarkText: {
    ...withFont({ fontSize: 16.5, fontWeight: '500', lineHeight: 22 }),
    color: COLORS.textPrimary,
  },
  remarkMeta: {
    ...withFont({ fontSize: 14.5, fontWeight: '500', lineHeight: 18 }),
    color: COLORS.goldDark,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: SPACING.cardPad,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.surface,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: SPACING.sm,
  },
  pendingWrap: {
    gap: SPACING.sm,
  },
  remarkInput: {
    ...withFont({ fontSize: 17, fontWeight: '500', lineHeight: 23 }),
    minWidth: 0,
    minHeight: 64,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: COLORS.textPrimary,
    outlineStyle: 'none' as never,
  },
  pendingActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: SPACING.sm,
  },
  noAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  noActionText: {
    ...withFont({ fontSize: 16, fontWeight: '600', lineHeight: 21 }),
    color: COLORS.textSecondary,
    flex: 1,
  },
});
