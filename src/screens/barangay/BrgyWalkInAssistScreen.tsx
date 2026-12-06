import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Avatar } from '../../components/shared/Avatar';
import { Button } from '../../components/shared/Button';
import { Card, SectionHeader } from '../../components/shared/Card';
import { Checkbox, SelectField, TextField } from '../../components/shared/Field';
import { EmptyState, InfoRow } from '../../components/shared/EmptyState';
import { PageHeader } from '../../components/shared/PageHeader';
import { SearchField } from '../../components/shared/SearchField';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { errorMessage } from '../../context/AuthContext';
import { useShellData } from '../../context/ShellContext';
import { useToast } from '../../context/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { api } from '../../lib/api';
import { currency, formatDate } from '../../lib/format';
import { useRouter } from '../../lib/router';
import { COLORS, RADII, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';
import type { Application, Program, Resident } from '../../types/domain';

const EMPTY_FORM = {
  first_name: '',
  middle_name: '',
  last_name: '',
  sex: 'Female',
  birthdate: '',
  contact_number: '',
  address: 'Brgy. Hawaiian, Silay City',
  household_size: '1',
  monthly_income: '0',
  occupation: '',
  id_document_type: 'PhilSys National ID',
  id_document_number: '',
};

export function BrgyWalkInAssistScreen() {
  const { navigate } = useRouter();
  const { showToast } = useToast();
  const { isMobile } = useBreakpoint();
  const { refresh: refreshShell } = useShellData();
  const { data, loading } = useAsync(async () => {
    const [residents, programs] = await Promise.all([api.residents(), api.programs()]);
    return { residents: residents.residents, programs: programs.programs };
  }, []);

  const [mode, setMode] = useState<'existing' | 'new'>('existing');
  const [query, setQuery] = useState('');
  const [selectedResident, setSelectedResident] = useState<Resident | null>(null);
  const [programId, setProgramId] = useState('');
  const [staged, setStaged] = useState<Record<string, boolean>>({});
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<Application | null>(null);

  const residents = data?.residents ?? [];
  const programs = data?.programs ?? [];
  const selectedProgram = programs.find((program) => program.id === programId);

  const searchResults = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return residents.slice(0, 4);
    return residents
      .filter(
        (resident) =>
          resident.full_name.toLowerCase().includes(needle) ||
          resident.id.toLowerCase().includes(needle) ||
          resident.address.toLowerCase().includes(needle),
      )
      .slice(0, 5);
  }, [residents, query]);

  const setField = (key: keyof typeof EMPTY_FORM, value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  const chooseProgram = (program: Program) => {
    setProgramId(program.id);
    const next: Record<string, boolean> = {};
    program.documents.forEach((doc) => {
      next[doc.id] = true;
    });
    setStaged(next);
  };

  const selectedDocs = selectedProgram?.documents.filter((doc) => staged[doc.id]) ?? [];
  const residentReady = mode === 'existing' ? !!selectedResident : !!(form.first_name && form.last_name && form.birthdate);
  const canSubmit = residentReady && !!selectedProgram && selectedDocs.length > 0 && !submitting;

  const submit = async () => {
    if (!canSubmit || !selectedProgram) return;
    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        program_id: selectedProgram.id,
        documents: selectedDocs.map((doc) => ({ document_type: doc.document_type })),
      };
      if (mode === 'existing' && selectedResident) {
        payload.resident_id = selectedResident.id;
      } else {
        Object.assign(payload, {
          ...form,
          household_size: Number(form.household_size) || 1,
          monthly_income: Number(form.monthly_income) || 0,
        });
      }
      const result = await api.walkInAssist(payload);
      setCreated(result.application);
      showToast(`Walk-in application ${result.application.reference_no} submitted.`, 'success');
      void refreshShell();
    } catch (err) {
      showToast(errorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setCreated(null);
    setSelectedResident(null);
    setProgramId('');
    setStaged({});
    setForm({ ...EMPTY_FORM });
    setQuery('');
  };

  if (created) {
    return (
      <>
        <PageHeader eyebrow="Walk-in assist" title="Walk-in submitted" subtitle="The application is now in your barangay review queue." />
        <Card style={styles.successCard}>
          <View style={styles.successIcon}>
            <Ionicons name="checkmark-circle" size={37} color={COLORS.success} />
          </View>
          <Text style={styles.successTitle}>{created.reference_no}</Text>
          <Text style={styles.successMeta}>
            {created.resident.full_name} · {created.program.title}
          </Text>
          <View style={styles.successFacts}>
            <InfoRow label="Submitted" value={formatDate(created.submitted_at)} />
            <InfoRow label="Documents staged" value={`${created.documents.length} files`} />
            <InfoRow label="Stage" value="Submitted" />
          </View>
          <View style={styles.successActions}>
            <Button label="Open application" icon="arrow-forward" onPress={() => navigate(`/brgy/applications/${created.id}`)} />
            <Button label="New walk-in" variant="secondary" icon="add-outline" onPress={reset} />
          </View>
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Walk-in assist"
        title="Assisted intake"
        subtitle="Help a resident submit an application at the barangay desk. Documents can be staged for later OCR review."
        actions={<Button label="Residency queue" variant="secondary" icon="people-outline" onPress={() => navigate('/brgy/residents')} />}
      />

      <View style={styles.stack}>
        <Card>
          <StepHeader step={1} title="Choose the resident" subtitle="Search an existing record or create a new one" />
          <View style={styles.segment}>
            <Pressable onPress={() => setMode('existing')} style={[styles.segmentBtn, mode === 'existing' && styles.segmentBtnActive]}>
              <Ionicons name="search-outline" size={17} color={mode === 'existing' ? COLORS.primary : COLORS.textMuted} />
              <Text style={[styles.segmentText, mode === 'existing' && styles.segmentTextActive]}>Existing resident</Text>
            </Pressable>
            <Pressable onPress={() => setMode('new')} style={[styles.segmentBtn, mode === 'new' && styles.segmentBtnActive]}>
              <Ionicons name="person-add-outline" size={17} color={mode === 'new' ? COLORS.primary : COLORS.textMuted} />
              <Text style={[styles.segmentText, mode === 'new' && styles.segmentTextActive]}>New resident</Text>
            </Pressable>
          </View>

          {mode === 'existing' ? (
            <View style={{ marginTop: SPACING.base, gap: SPACING.md }}>
              {selectedResident ? (
                <View style={styles.selectedResident}>
                  <Avatar name={selectedResident.full_name} size={45} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.selectedName}>{selectedResident.full_name}</Text>
                    <Text style={styles.selectedMeta} numberOfLines={1}>
                      {selectedResident.id.toUpperCase()} · {selectedResident.barangay_name}
                    </Text>
                  </View>
                  <StatusBadge state={selectedResident.residency_status} size="sm" />
                  <Button label="Change" variant="ghost" size="sm" onPress={() => setSelectedResident(null)} />
                </View>
              ) : (
                <>
                  <SearchField value={query} onChangeText={setQuery} placeholder="Search resident name, ID or address" />
                  <View style={{ gap: 6 }}>
                    {loading ? (
                      <Text style={styles.muted}>Loading residents…</Text>
                    ) : searchResults.length ? (
                      searchResults.map((resident) => (
                        <Pressable key={resident.id} onPress={() => setSelectedResident(resident)} style={styles.resultRow}>
                          <Avatar name={resident.full_name} size={37} />
                          <View style={{ flex: 1, minWidth: 0 }}>
                            <Text style={styles.resultName} numberOfLines={1}>{resident.full_name}</Text>
                            <Text style={styles.resultMeta} numberOfLines={1}>
                              {resident.id.toUpperCase()} · {resident.address}
                            </Text>
                          </View>
                          <StatusBadge state={resident.residency_status} size="sm" />
                          <Ionicons name="chevron-forward" size={17} color={COLORS.textMuted} />
                        </Pressable>
                      ))
                    ) : (
                      <EmptyState compact icon="person-outline" title="No resident found" message="Switch to “New resident” to create a walk-in record." />
                    )}
                  </View>
                </>
              )}
            </View>
          ) : (
            <View style={styles.formGrid}>
              <FieldWrap mobile={isMobile}>
                <TextField label="First name" required value={form.first_name} onChangeText={(v) => setField('first_name', v)} placeholder="Juan" />
              </FieldWrap>
              <FieldWrap mobile={isMobile}>
                <TextField label="Middle name" value={form.middle_name} onChangeText={(v) => setField('middle_name', v)} placeholder="Torres" />
              </FieldWrap>
              <FieldWrap mobile={isMobile}>
                <TextField label="Last name" required value={form.last_name} onChangeText={(v) => setField('last_name', v)} placeholder="Dela Cruz" />
              </FieldWrap>
              <FieldWrap mobile={isMobile}>
                <SelectField
                  label="Sex"
                  value={form.sex}
                  onChange={(v) => setField('sex', v)}
                  options={[
                    { value: 'Female', label: 'Female' },
                    { value: 'Male', label: 'Male' },
                  ]}
                />
              </FieldWrap>
              <FieldWrap mobile={isMobile}>
                <TextField label="Birthdate" required value={form.birthdate} onChangeText={(v) => setField('birthdate', v)} placeholder="YYYY-MM-DD" />
              </FieldWrap>
              <FieldWrap mobile={isMobile}>
                <TextField label="Contact number" value={form.contact_number} onChangeText={(v) => setField('contact_number', v)} placeholder="0917 000 0000" keyboardType="phone-pad" />
              </FieldWrap>
              <FieldWrap mobile={isMobile} full>
                <TextField label="Address" required value={form.address} onChangeText={(v) => setField('address', v)} placeholder="Brgy. Hawaiian, Silay City" hint="Barangay-level address only — house and street numbers are not recorded." />
              </FieldWrap>
              <FieldWrap mobile={isMobile}>
                <TextField label="Household size" value={form.household_size} onChangeText={(v) => setField('household_size', v)} keyboardType="numeric" />
              </FieldWrap>
              <FieldWrap mobile={isMobile}>
                <TextField label="Monthly income (₱)" value={form.monthly_income} onChangeText={(v) => setField('monthly_income', v)} keyboardType="numeric" />
              </FieldWrap>
              <FieldWrap mobile={isMobile}>
                <TextField label="Occupation" value={form.occupation} onChangeText={(v) => setField('occupation', v)} placeholder="e.g. Vendor" />
              </FieldWrap>
              <FieldWrap mobile={isMobile}>
                <TextField label="ID type" value={form.id_document_type} onChangeText={(v) => setField('id_document_type', v)} />
              </FieldWrap>
              <FieldWrap mobile={isMobile} full>
                <TextField label="ID number" value={form.id_document_number} onChangeText={(v) => setField('id_document_number', v)} placeholder="0000-0000-0000" />
              </FieldWrap>
              <Text style={[styles.muted, { width: '100%' }]}>
                New residents start as PENDING_REVIEW and appear in the residency queue.
              </Text>
            </View>
          )}
        </Card>

        <Card>
          <StepHeader step={2} title="Select a published program" subtitle="Only programs currently open for applications are listed" />
          <View style={{ gap: SPACING.sm, marginTop: SPACING.base }}>
            {programs.length ? (
              programs.map((program) => {
                const active = program.id === programId;
                return (
                  <Pressable key={program.id} onPress={() => chooseProgram(program)} style={[styles.programRow, active && styles.programRowActive]}>
                    <View style={[styles.radio, active && styles.radioActive]}>{active ? <View style={styles.radioDot} /> : null}</View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={styles.programTitle}>{program.title}</Text>
                      <Text style={styles.programMeta} numberOfLines={1}>
                        {program.category} · {currency(program.aid_amount)} · {program.rules.length} rules · {program.documents.length} documents
                      </Text>
                    </View>
                    <StatusBadge state={program.status} size="sm" />
                  </Pressable>
                );
              })
            ) : (
              <EmptyState compact icon="albums-outline" title="No published programs" message="The LGU has not opened any program yet." />
            )}
          </View>
        </Card>

        <Card>
          <StepHeader step={3} title="Stage supporting documents" subtitle="Unchecked slots can be uploaded later during review" />
          <View style={{ marginTop: SPACING.base, gap: SPACING.sm }}>
            {selectedProgram ? (
              selectedProgram.documents.map((doc) => (
                <View key={doc.id} style={styles.docRow}>
                  <View style={styles.docIcon}>
                    <Ionicons name="document-attach-outline" size={19} color={COLORS.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.docTitle}>{doc.label}</Text>
                    <Text style={styles.docMeta}>Required document</Text>
                  </View>
                  <Checkbox checked={!!staged[doc.id]} onToggle={() => setStaged((prev) => ({ ...prev, [doc.id]: !prev[doc.id] }))} />
                </View>
              ))
            ) : (
              <Text style={styles.muted}>Select a program to see its document checklist.</Text>
            )}
          </View>
        </Card>

        <Card style={styles.summaryCard}>
          <SectionHeader title="Review and submit" subtitle="This creates a SUBMITTED application for barangay review" />
          <View style={styles.summaryFacts}>
            <InfoRow label="Resident" value={mode === 'existing' ? selectedResident?.full_name ?? 'Not selected' : `${form.first_name} ${form.last_name}`.trim() || 'Not provided'} />
            <InfoRow label="Program" value={selectedProgram?.title ?? 'Not selected'} />
            <InfoRow label="Documents" value={`${selectedDocs.length} staged`} />
            <InfoRow label="Starting stage" value="Submitted" />
          </View>
          <Button label="Submit walk-in application" icon="paper-plane-outline" size="lg" fullWidth disabled={!canSubmit} loading={submitting} onPress={submit} />
        </Card>
      </View>
    </>
  );
}

function StepHeader({ step, title, subtitle }: { step: number; title: string; subtitle: string }) {
  return (
    <View style={styles.stepHeader}>
      <View style={styles.stepNumber}>
        <Text style={styles.stepNumberText}>{step}</Text>
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.stepTitle}>{title}</Text>
        <Text style={styles.stepSubtitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

function FieldWrap({ children, mobile, full }: { children: React.ReactNode; mobile: boolean; full?: boolean }) {
  return <View style={{ flexBasis: mobile || full ? '100%' : '47%', flexGrow: 1, minWidth: 0 }}>{children}</View>;
}

const styles = StyleSheet.create({
  stack: {
    gap: SPACING.sectionGap,
    maxWidth: 960,
    width: '100%',
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    ...withFont({ fontSize: 17, fontWeight: '800', lineHeight: 21 }),
    color: COLORS.white,
  },
  stepTitle: {
    ...withFont(TYPOGRAPHY.sectionTitle),
  },
  stepSubtitle: {
    ...withFont(TYPOGRAPHY.caption),
    color: COLORS.textMuted,
  },
  segment: {
    flexDirection: 'row',
    gap: 4,
    marginTop: SPACING.base,
    padding: 4,
    borderRadius: RADII.md,
    backgroundColor: '#f1f5f9',
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 40,
    borderRadius: RADII.sm,
  },
  segmentBtnActive: {
    backgroundColor: COLORS.surface,
  },
  segmentText: {
    ...withFont({ fontSize: 16, fontWeight: '600', lineHeight: 20 }),
    color: COLORS.textMuted,
  },
  segmentTextActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  selectedResident: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.primarySoft,
    backgroundColor: COLORS.primaryLight,
  },
  selectedName: {
    ...withFont({ fontSize: 17.5, fontWeight: '800', lineHeight: 22 }),
    color: COLORS.textPrimary,
  },
  selectedMeta: {
    ...withFont({ fontSize: 14.5, fontWeight: '500', lineHeight: 18 }),
    color: COLORS.textMuted,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    minHeight: 58,
  },
  resultName: {
    ...withFont({ fontSize: 16.5, fontWeight: '700', lineHeight: 21 }),
    color: COLORS.textPrimary,
  },
  resultMeta: {
    ...withFont({ fontSize: 14, fontWeight: '500', lineHeight: 17 }),
    color: COLORS.textMuted,
  },
  formGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
    marginTop: SPACING.base,
  },
  muted: {
    ...withFont(TYPOGRAPHY.caption),
    color: COLORS.textMuted,
  },
  programRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    minHeight: 64,
  },
  programRowActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: {
    borderColor: COLORS.primary,
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
  },
  programTitle: {
    ...withFont({ fontSize: 17, fontWeight: '700', lineHeight: 21 }),
    color: COLORS.textPrimary,
  },
  programMeta: {
    ...withFont({ fontSize: 14.5, fontWeight: '500', lineHeight: 18 }),
    color: COLORS.textMuted,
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
    width: 36,
    height: 36,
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
  summaryCard: {
    borderColor: COLORS.primarySoft,
  },
  summaryFacts: {
    marginVertical: SPACING.base,
  },
  successCard: {
    alignItems: 'center',
    maxWidth: 620,
    width: '100%',
    alignSelf: 'center',
    gap: SPACING.sm,
  },
  successIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.successLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.sm,
  },
  successTitle: {
    ...withFont({ fontSize: 26, fontWeight: '800', lineHeight: 30, letterSpacing: -0.4 }),
    color: COLORS.textPrimary,
  },
  successMeta: {
    ...withFont(TYPOGRAPHY.body),
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  successFacts: {
    width: '100%',
    marginTop: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADII.md,
    backgroundColor: '#f8fafd',
  },
  successActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.sm,
  },
});
