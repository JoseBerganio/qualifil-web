import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '../../components/shared/Button';
import { Card, Divider, SectionHeader } from '../../components/shared/Card';
import { ConfirmActionDialog } from '../../components/shared/ConfirmActionDialog';
import { InfoRow, ProgressBar } from '../../components/shared/EmptyState';
import { SelectField, TextField } from '../../components/shared/Field';
import { PageHeader } from '../../components/shared/PageHeader';
import { SplitLayout } from '../../components/shared/SplitLayout';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { errorMessage } from '../../context/AuthContext';
import { useShellData } from '../../context/ShellContext';
import { useToast } from '../../context/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { api } from '../../lib/api';
import { currency, formatDate, formatDateTime } from '../../lib/format';
import { useRouter } from '../../lib/router';
import { COLORS, RADII, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';
import type { MatchSummary, Program, ProgramRule, RuleResult } from '../../types/domain';

interface RuleDraft {
  id: string;
  field: string;
  operator: string;
  value: string;
  label: string;
}

const FIELDS = [
  { value: 'age', label: 'Age' },
  { value: 'sex', label: 'Sex' },
  { value: 'civil_status', label: 'Civil status' },
  { value: 'household_size', label: 'Household size' },
  { value: 'monthly_income', label: 'Monthly income' },
  { value: 'occupation', label: 'Occupation' },
  { value: 'residency_status', label: 'Residency status' },
  { value: 'city', label: 'City / Municipality' },
];

const OPERATORS = [
  { value: '==', label: 'equals' },
  { value: '!=', label: 'is not' },
  { value: '<', label: 'is less than' },
  { value: '<=', label: 'is at most' },
  { value: '>', label: 'is greater than' },
  { value: '>=', label: 'is at least' },
  { value: 'IN', label: 'is one of' },
  { value: 'EXISTS', label: 'is provided' },
];

const DOCUMENT_TYPES = [
  'Barangay Certificate of Residency',
  'Certificate of Indigency',
  'Valid Government ID',
  'Proof of Income',
  'Medical Certificate',
  'School Enrollment Form',
  'Senior Citizen ID',
  'Certificate of Employment',
];

export function LguProgramEditorScreen({ programId }: { programId: string }) {
  const { navigate } = useRouter();
  const { showToast } = useToast();
  const { isMobile } = useBreakpoint();
  const { refresh: refreshShell } = useShellData();
  const { data, loading, error, reload, setData } = useAsync(() => api.program(programId), [programId]);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('General Assistance');
  const [description, setDescription] = useState('');
  const [aidAmount, setAidAmount] = useState('0');
  const [slots, setSlots] = useState('0');
  const [deadline, setDeadline] = useState('');
  const [rules, setRules] = useState<RuleDraft[]>([]);
  const [documents, setDocuments] = useState<{ document_type: string; label: string; required: boolean }[]>([]);
  const [newDoc, setNewDoc] = useState(DOCUMENT_TYPES[0]);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<'PUBLISH' | 'ARCHIVE' | null>(null);

  const [simAge, setSimAge] = useState('65');
  const [simIncome, setSimIncome] = useState('8000');
  const [simHousehold, setSimHousehold] = useState('4');
  const [simSex, setSimSex] = useState('Female');
  const [simCivil, setSimCivil] = useState('Married');
  const [simResults, setSimResults] = useState<{ results: RuleResult[]; summary: MatchSummary } | null>(null);
  const [simulating, setSimulating] = useState(false);

  const program = data?.program;

  useEffect(() => {
    if (!program) return;
    setTitle(program.title);
    setCategory(program.category);
    setDescription(program.description);
    setAidAmount(String(program.aid_amount));
    setSlots(String(program.slots));
    setDeadline(program.deadline ?? '');
    setRules(
      program.rules.map((rule) => ({
        id: rule.id,
        field: rule.field,
        operator: rule.operator,
        value: rule.value,
        label: rule.label,
      })),
    );
    setDocuments(program.documents.map((doc) => ({ document_type: doc.document_type, label: doc.label, required: doc.required })));
    setDirty(false);
    setSimResults(null);
  }, [program?.id]);

  useEffect(() => {
    if (!program || program.kb_status !== 'INDEXING') return;
    const timer = setTimeout(() => void reload(false), 3400);
    return () => clearTimeout(timer);
  }, [program?.kb_status, program?.id, reload]);

  const payload = useMemo(
    () => ({
      title: title.trim(),
      category,
      description: description.trim(),
      aid_amount: Number(aidAmount) || 0,
      slots: Number(slots) || 0,
      deadline: deadline.trim() || null,
      rules: rules
        .filter((rule) => rule.field)
        .map((rule) => ({ field: rule.field, operator: rule.operator, value: rule.value, label: rule.label })),
      documents: documents.map((doc) => ({
        document_type: doc.document_type,
        label: doc.label,
        required: doc.required,
      })),
    }),
    [title, category, description, aidAmount, slots, deadline, rules, documents],
  );

  const touch = () => setDirty(true);

  const save = async () => {
    setSaving(true);
    try {
      const result = await api.updateProgram(programId, payload);
      setData(result);
      setDirty(false);
      showToast('Program saved. Knowledge base marked stale for re-indexing.', 'success');
      void refreshShell();
    } catch (err) {
      showToast(errorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const runAction = async (action: 'PUBLISH' | 'ARCHIVE') => {
    setBusy(true);
    try {
      if (dirty) {
        await api.updateProgram(programId, payload);
      }
      const result = action === 'PUBLISH' ? await api.publishProgram(programId) : await api.archiveProgram(programId);
      setData(result);
      setDirty(false);
      setConfirm(null);
      showToast(action === 'PUBLISH' ? 'Program published to barangays.' : 'Program archived.', 'success');
      void refreshShell();
    } catch (err) {
      showToast(errorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const reindex = async () => {
    setBusy(true);
    try {
      const result = await api.reindexProgram(programId);
      setData(result);
      showToast('Knowledge base re-indexing started.', 'info');
    } catch (err) {
      showToast(errorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const simulate = async () => {
    setSimulating(true);
    try {
      const result = await api.simulateProgram(programId, {
        rules: payload.rules,
        label: 'Sample profile',
        profile: {
          age: Number(simAge) || 0,
          monthly_income: Number(simIncome) || 0,
          household_size: Number(simHousehold) || 0,
          sex: simSex,
          civil_status: simCivil,
          residency_status: 'VERIFIED',
        },
      });
      setSimResults({ results: result.results, summary: result.summary });
    } catch (err) {
      showToast(errorMessage(err), 'error');
    } finally {
      setSimulating(false);
    }
  };

  if (loading && !program) {
    return <Text style={styles.muted}>Loading program…</Text>;
  }

  if (error || !program) {
    return (
      <Card style={styles.errorCard}>
        <Ionicons name="alert-circle-outline" size={25} color={COLORS.crimson} />
        <Text style={styles.errorText}>{error ?? 'Program not found.'}</Text>
        <Button label="Back to programs" variant="secondary" onPress={() => navigate('/lgu/programs')} />
      </Card>
    );
  }

  return (
    <>
      <PageHeader
        onBack={() => navigate('/lgu/programs')}
        backLabel="Programs"
        eyebrow="Program editor"
        title={program.title}
        subtitle={`${program.category} · ${currency(program.aid_amount)} aid · ${program.stats.total_applications} applications`}
        actions={
          <>
            <StatusBadge state={program.status} />
            <StatusBadge state={program.kb_status} label={`KB ${program.kb_status.toLowerCase()}`} />
          </>
        }
      />

      <SplitLayout
        main={
          <>
            <Card>
              <SectionHeader
                title="Program details"
                subtitle="Shown to residents in the mobile app and barangay staff"
                action={
                  dirty ? (
                    <View style={styles.dirtyPill}>
                      <View style={styles.dirtyDot} />
                      <Text style={styles.dirtyText}>Unsaved changes</Text>
                    </View>
                  ) : null
                }
              />
              <View style={styles.form}>
                <TextField label="Title" required value={title} onChangeText={(v) => { setTitle(v); touch(); }} placeholder="Program title" />
                <View style={[styles.row, isMobile && styles.rowStack]}>
                  <View style={{ flex: 1 }}>
                    <SelectField
                      label="Category"
                      value={category}
                      onChange={(v) => {
                        setCategory(v);
                        touch();
                      }}
                      options={[
                        'Financial Assistance',
                        'Food Assistance',
                        'Medical Assistance',
                        'Educational Assistance',
                        'Emergency Relief',
                        'Livelihood Support',
                        'Senior Citizen Support',
                        'General Assistance',
                      ].map((item) => ({ value: item, label: item }))}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <TextField
                      label="Deadline"
                      value={deadline}
                      onChangeText={(v) => {
                        setDeadline(v);
                        touch();
                      }}
                      placeholder="YYYY-MM-DD"
                    />
                  </View>
                </View>
                <TextField
                  label="Description"
                  value={description}
                  onChangeText={(v) => {
                    setDescription(v);
                    touch();
                  }}
                  placeholder="What this program provides"
                  multiline
                  numberOfLines={3}
                />
                <View style={[styles.row, isMobile && styles.rowStack]}>
                  <View style={{ flex: 1 }}>
                    <TextField
                      label="Aid amount (₱)"
                      value={aidAmount}
                      onChangeText={(v) => {
                        setAidAmount(v);
                        touch();
                      }}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <TextField
                      label="Beneficiary slots"
                      value={slots}
                      onChangeText={(v) => {
                        setSlots(v);
                        touch();
                      }}
                      keyboardType="numeric"
                    />
                  </View>
                </View>
              </View>
            </Card>

            <Card>
              <SectionHeader
                title="Eligibility rules"
                subtitle="Evaluated deterministically against the resident profile"
                action={<Button label="Add rule" size="sm" variant="secondary" icon="add-outline" onPress={() => { setRules((prev) => [...prev, { id: `local-${Date.now()}`, field: 'age', operator: '>=', value: '', label: '' }]); touch(); }} />}
              />
              <View style={styles.ruleList}>
                {rules.length ? (
                  rules.map((rule, index) => (
                    <View key={rule.id} style={styles.ruleCard}>
                      <View style={styles.ruleHead}>
                        <Text style={styles.ruleIndex}>RULE {index + 1}</Text>
                        <Pressable
                          onPress={() => {
                            setRules((prev) => prev.filter((item) => item.id !== rule.id));
                            touch();
                          }}
                          style={styles.removeRule}
                          accessibilityLabel="Remove rule"
                        >
                          <Ionicons name="trash-outline" size={17} color={COLORS.crimson} />
                        </Pressable>
                      </View>
                      <View style={[styles.row, isMobile && styles.rowStack]}>
                        <View style={{ flex: 1.2 }}>
                          <SelectField
                            label="Field"
                            value={rule.field}
                            onChange={(v) => {
                              setRules((prev) => prev.map((item) => (item.id === rule.id ? { ...item, field: v } : item)));
                              touch();
                            }}
                            options={FIELDS}
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <SelectField
                            label="Operator"
                            value={rule.operator}
                            onChange={(v) => {
                              setRules((prev) => prev.map((item) => (item.id === rule.id ? { ...item, operator: v } : item)));
                              touch();
                            }}
                            options={OPERATORS}
                          />
                        </View>
                      </View>
                      <View style={[styles.row, isMobile && styles.rowStack]}>
                        <View style={{ flex: 1 }}>
                          <TextField
                            label="Value"
                            value={rule.value}
                            onChangeText={(v) => {
                              setRules((prev) => prev.map((item) => (item.id === rule.id ? { ...item, value: v } : item)));
                              touch();
                            }}
                            placeholder={rule.operator === 'IN' ? 'Senior, PWD' : 'e.g. 60'}
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <TextField
                            label="Display label (optional)"
                            value={rule.label}
                            onChangeText={(v) => {
                              setRules((prev) => prev.map((item) => (item.id === rule.id ? { ...item, label: v } : item)));
                              touch();
                            }}
                            placeholder="e.g. At least 60 years old"
                          />
                        </View>
                      </View>
                    </View>
                  ))
                ) : (
                  <View style={styles.emptyRules}>
                    <Ionicons name="funnel-outline" size={22} color={COLORS.textMuted} />
                    <Text style={styles.muted}>No rules yet. Add at least one before publishing.</Text>
                  </View>
                )}
              </View>
            </Card>

            <Card>
              <SectionHeader
                title="Document requirements"
                subtitle="Residents upload these when they apply"
                action={<Button label="Add slot" size="sm" variant="secondary" icon="add-outline" onPress={() => { setDocuments((prev) => [...prev, { document_type: newDoc, label: newDoc, required: true }]); touch(); }} />}
              />
              <View style={{ marginTop: SPACING.base, gap: SPACING.sm }}>
                <SelectField
                  label="Document type to add"
                  value={newDoc}
                  onChange={setNewDoc}
                  options={DOCUMENT_TYPES.map((item) => ({ value: item, label: item }))}
                />
                {documents.length ? (
                  documents.map((doc, index) => (
                    <View key={`${doc.document_type}-${index}`} style={styles.docRow}>
                      <View style={styles.docIcon}>
                        <Ionicons name="document-attach-outline" size={19} color={COLORS.primary} />
                      </View>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={styles.docTitle} numberOfLines={1}>{doc.label}</Text>
                        <Text style={styles.docMeta}>{doc.required ? 'Required' : 'Optional'} · {doc.document_type}</Text>
                      </View>
                      <Pressable
                        onPress={() => {
                          setDocuments((prev) => prev.map((item, i) => (i === index ? { ...item, required: !item.required } : item)));
                          touch();
                        }}
                        style={styles.docToggle}
                      >
                        <Text style={styles.docToggleText}>{doc.required ? 'Required' : 'Optional'}</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => {
                          setDocuments((prev) => prev.filter((_, i) => i !== index));
                          touch();
                        }}
                        style={styles.docRemove}
                        accessibilityLabel="Remove document slot"
                      >
                        <Ionicons name="close" size={17} color={COLORS.textMuted} />
                      </Pressable>
                    </View>
                  ))
                ) : (
                  <Text style={styles.muted}>No document slots yet.</Text>
                )}
              </View>
            </Card>
          </>
        }
        side={
          <>
            <Card>
              <SectionHeader title="Publish state" subtitle="Draft → Published → Archived" />
              <View style={styles.stateBox}>
                <StatusBadge state={program.status} />
                <Text style={styles.stateHint}>
                  {program.status === 'PUBLISHED'
                    ? 'Visible to barangays and residents. Rule changes apply to new submissions only.'
                    : program.status === 'DRAFT'
                      ? 'Only visible inside the LGU workspace until published.'
                      : 'Archived programs stay readable but no longer accept applications.'}
                </Text>
              </View>
              <View style={styles.sideActions}>
                <Button
                  label="Save changes"
                  icon="save-outline"
                  fullWidth
                  loading={saving}
                  disabled={!dirty}
                  onPress={save}
                />
                {program.status !== 'PUBLISHED' ? (
                  <Button
                    label="Publish program"
                    icon="checkmark-circle-outline"
                    variant="success"
                    fullWidth
                    disabled={!rules.length}
                    onPress={() => setConfirm('PUBLISH')}
                  />
                ) : (
                  <Button
                    label="Archive program"
                    icon="archive-outline"
                    variant="dangerSoft"
                    fullWidth
                    onPress={() => setConfirm('ARCHIVE')}
                  />
                )}
              </View>
              {!rules.length ? <Text style={styles.warnText}>Add at least one rule to enable publishing.</Text> : null}
            </Card>

            <Card>
              <SectionHeader title="Knowledge base" subtitle="RAG index used by the resident chat assistant" />
              <View style={styles.kbBox}>
                <View style={styles.kbRow}>
                  <StatusBadge state={program.kb_status} />
                  <Text style={styles.kbTime}>
                    {program.kb_updated_at ? formatDateTime(program.kb_updated_at) : 'Never indexed'}
                  </Text>
                </View>
                <Text style={styles.kbHint}>
                  Editing program details or rules marks the index stale. Re-index to refresh resident-facing answers.
                </Text>
                <Button
                  label={program.kb_status === 'INDEXING' ? 'Re-indexing…' : 'Re-index knowledge base'}
                  icon="sync-outline"
                  variant="secondary"
                  size="sm"
                  fullWidth
                  loading={program.kb_status === 'INDEXING' || busy}
                  onPress={reindex}
                />
              </View>
            </Card>

            <Card>
              <SectionHeader title="Rule simulator" subtitle="Test the current rules against a sample profile" />
              <View style={styles.simGrid}>
                <View style={[styles.simField, isMobile && styles.simFieldMobile]}>
                  <TextField label="Age" value={simAge} onChangeText={setSimAge} keyboardType="numeric" />
                </View>
                <View style={[styles.simField, isMobile && styles.simFieldMobile]}>
                  <TextField label="Income" value={simIncome} onChangeText={setSimIncome} keyboardType="numeric" />
                </View>
                <View style={[styles.simField, isMobile && styles.simFieldMobile]}>
                  <TextField label="Household" value={simHousehold} onChangeText={setSimHousehold} keyboardType="numeric" />
                </View>
                <View style={[styles.simField, isMobile && styles.simFieldMobile]}>
                  <SelectField
                    label="Sex"
                    value={simSex}
                    onChange={setSimSex}
                    options={[
                      { value: 'Female', label: 'Female' },
                      { value: 'Male', label: 'Male' },
                    ]}
                  />
                </View>
                <View style={[styles.simField, isMobile && styles.simFieldMobile]}>
                  <SelectField
                    label="Civil status"
                    value={simCivil}
                    onChange={setSimCivil}
                    options={['Single', 'Married', 'Widowed', 'Separated'].map((item) => ({ value: item, label: item }))}
                  />
                </View>
              </View>
              <Button
                label="Run simulation"
                icon="play-outline"
                variant="secondary"
                size="sm"
                fullWidth
                loading={simulating}
                onPress={simulate}
                style={{ marginTop: SPACING.md }}
              />
              {simResults ? (
                <View style={styles.simResults}>
                  <View style={styles.simSummary}>
                    <StatusBadge state={simResults.summary.overall} />
                    <Text style={styles.simLabel}>{simResults.summary.label}</Text>
                  </View>
                  <ProgressBar
                    value={simResults.summary.total ? simResults.summary.met / simResults.summary.total : 0}
                    height={6}
                    color={simResults.summary.overall === 'ELIGIBLE' ? COLORS.success : COLORS.primary}
                  />
                  {simResults.results.map((rule, index) => (
                    <View key={`${rule.field}-${index}`} style={styles.simRuleRow}>
                      <Ionicons
                        name={rule.status === 'MET' ? 'checkmark-circle' : rule.status === 'UNMET' ? 'close-circle' : 'help-circle'}
                        size={17}
                        color={rule.status === 'MET' ? COLORS.success : rule.status === 'UNMET' ? COLORS.crimson : COLORS.goldDark}
                      />
                      <Text style={styles.simRuleText} numberOfLines={2}>
                        {rule.label || rule.field} · actual {String(rule.actual ?? '—')}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </Card>

            <Card>
              <SectionHeader title="Program stats" />
              <InfoRow label="Applications" value={String(program.stats.total_applications)} />
              <InfoRow label="Selected" value={String(program.stats.selected)} />
              <InfoRow label="Pending" value={String(program.stats.pending)} />
              <InfoRow label="Slots" value={String(program.slots || 'Unlimited')} />
              <InfoRow label="Created" value={formatDate(program.created_at)} />
              <InfoRow label="Updated" value={formatDate(program.updated_at)} />
            </Card>
          </>
        }
      />

      <ConfirmActionDialog
        visible={!!confirm}
        title={confirm === 'PUBLISH' ? 'Publish this program?' : 'Archive this program?'}
        message={
          confirm === 'PUBLISH'
            ? 'Publishing makes the program visible to barangays and residents. The knowledge base will be marked stale for re-indexing.'
            : 'Archiving stops new applications. Existing applications and payouts remain in the audit trail.'
        }
        confirmLabel={confirm === 'PUBLISH' ? 'Publish program' : 'Archive program'}
        variant={confirm === 'PUBLISH' ? 'success' : 'danger'}
        icon={confirm === 'PUBLISH' ? 'checkmark-circle-outline' : 'archive-outline'}
        loading={busy}
        onCancel={() => setConfirm(null)}
        onConfirm={() => confirm && void runAction(confirm)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  muted: {
    ...withFont(TYPOGRAPHY.caption),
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
  form: {
    gap: SPACING.md,
    marginTop: SPACING.base,
  },
  row: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  rowStack: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  dirtyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.goldLight,
  },
  dirtyDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.gold,
  },
  dirtyText: {
    ...withFont({ fontSize: 14, fontWeight: '700', lineHeight: 17 }),
    color: COLORS.goldDark,
  },
  ruleList: {
    gap: SPACING.md,
    marginTop: SPACING.base,
  },
  ruleCard: {
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceAlt,
  },
  ruleHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ruleIndex: {
    ...withFont({ fontSize: 13.5, fontWeight: '800', lineHeight: 16, letterSpacing: 0.7 }),
    color: COLORS.textMuted,
  },
  removeRule: {
    width: 30,
    height: 30,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyRules: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    padding: SPACING.base,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.borderStrong,
  },
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  docIcon: {
    width: 34,
    height: 34,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docTitle: {
    ...withFont({ fontSize: 16.5, fontWeight: '700', lineHeight: 21 }),
    color: COLORS.textPrimary,
  },
  docMeta: {
    ...withFont({ fontSize: 14, fontWeight: '500', lineHeight: 17 }),
    color: COLORS.textMuted,
  },
  docToggle: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.primaryLight,
  },
  docToggleText: {
    ...withFont({ fontSize: 13.5, fontWeight: '800', lineHeight: 16 }),
    color: COLORS.primary,
  },
  docRemove: {
    width: 28,
    height: 28,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateBox: {
    marginTop: SPACING.base,
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADII.md,
    backgroundColor: '#f8fafd',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  stateHint: {
    ...withFont({ fontSize: 15, fontWeight: '500', lineHeight: 20 }),
    color: COLORS.textMuted,
  },
  sideActions: {
    gap: SPACING.sm,
    marginTop: SPACING.base,
  },
  warnText: {
    ...withFont({ fontSize: 14.5, fontWeight: '600', lineHeight: 19 }),
    color: COLORS.crimson,
    marginTop: SPACING.sm,
  },
  kbBox: {
    marginTop: SPACING.base,
    gap: SPACING.sm,
  },
  kbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  kbTime: {
    ...withFont({ fontSize: 14, fontWeight: '500', lineHeight: 17 }),
    color: COLORS.textMuted,
    flexShrink: 1,
  },
  kbHint: {
    ...withFont({ fontSize: 15, fontWeight: '500', lineHeight: 20 }),
    color: COLORS.textMuted,
  },
  simGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
    marginTop: SPACING.base,
  },
  simField: {
    flexBasis: '47%',
    flexGrow: 1,
    minWidth: 0,
  },
  simFieldMobile: {
    flexBasis: '100%',
  },
  simResults: {
    marginTop: SPACING.base,
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADII.md,
    backgroundColor: '#f8fafd',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  simSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  simLabel: {
    ...withFont({ fontSize: 15, fontWeight: '600', lineHeight: 19 }),
    color: COLORS.textSecondary,
  },
  simRuleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  simRuleText: {
    ...withFont({ fontSize: 15, fontWeight: '500', lineHeight: 19 }),
    color: COLORS.textSecondary,
    flex: 1,
  },
});
