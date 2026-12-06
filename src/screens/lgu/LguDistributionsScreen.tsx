import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Avatar } from '../../components/shared/Avatar';
import { Button } from '../../components/shared/Button';
import { Card, SectionHeader } from '../../components/shared/Card';
import { ConfirmActionDialog } from '../../components/shared/ConfirmActionDialog';
import { EmptyState, ProgressBar } from '../../components/shared/EmptyState';
import { SelectField, TextField } from '../../components/shared/Field';
import { KpiCardGrid, KpiItem } from '../../components/shared/KpiCardGrid';
import { PageHeader } from '../../components/shared/PageHeader';
import { SplitLayout } from '../../components/shared/SplitLayout';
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
import type { DistributionItem } from '../../types/domain';

type Tab = 'PENDING' | 'COMPLETED';

const METHODS = ['Cash payout', 'Bank transfer', 'GCash', 'Pick-up at CSWDO'];

export function LguDistributionsScreen() {
  const { navigate } = useRouter();
  const { showToast } = useToast();
  const { isMobile } = useBreakpoint();
  const { refresh: refreshShell } = useShellData();
  const { data, loading, error, reload } = useAsync(() => api.distributions(), []);

  const [tab, setTab] = useState<Tab>('PENDING');
  const [selected, setSelected] = useState<string[]>([]);
  const [payoutTarget, setPayoutTarget] = useState<DistributionItem | null>(null);
  const [batchOpen, setBatchOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState(METHODS[0]);
  const [reference, setReference] = useState('');
  const [busy, setBusy] = useState(false);

  const pending = data?.pending ?? [];
  const completed = data?.completed ?? [];

  const pendingTotal = useMemo(() => pending.reduce((sum, item) => sum + Number(item.aid_amount ?? 0), 0), [pending]);
  const disbursed = useMemo(() => completed.reduce((sum, item) => sum + Number(item.amount ?? 0), 0), [completed]);
  const selectedTotal = useMemo(
    () => pending.filter((item) => selected.includes(item.application_id)).reduce((sum, item) => sum + Number(item.aid_amount ?? 0), 0),
    [pending, selected],
  );

  const rows = tab === 'PENDING' ? pending : completed;

  const items: KpiItem[] = [
    {
      key: 'pending',
      label: 'Awaiting payout',
      value: pending.length,
      hint: currency(pendingTotal) + ' committed',
      icon: 'time-outline',
      tone: 'gold',
    },
    {
      key: 'selected',
      label: 'Selected in this batch',
      value: selected.length,
      hint: currency(selectedTotal),
      icon: 'checkmark-done-outline',
      tone: 'primary',
    },
    {
      key: 'completed',
      label: 'Recorded payouts',
      value: completed.length,
      hint: 'Beneficiaries served',
      icon: 'cube-outline',
      tone: 'success',
    },
    {
      key: 'amount',
      label: 'Total disbursed',
      value: currency(disbursed),
      hint: 'Across all programs',
      icon: 'cash-outline',
      tone: 'success',
    },
  ];

  const openPayout = (item: DistributionItem) => {
    setPayoutTarget(item);
    setAmount(String(item.aid_amount ?? ''));
    setMethod(METHODS[0]);
    setReference('');
  };

  const recordSingle = async () => {
    if (!payoutTarget) return;
    setBusy(true);
    try {
      const result = await api.recordDistribution(payoutTarget.application_id, {
        amount: Number(amount) || payoutTarget.aid_amount,
        method,
        reference: reference.trim() || undefined,
      });
      showToast(`Payout recorded — ${result.reference}.`, 'success');
      setPayoutTarget(null);
      await reload(false);
      void refreshShell();
    } catch (err) {
      showToast(errorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const recordBatch = async () => {
    if (!selected.length) return;
    setBusy(true);
    try {
      const result = await api.recordBatch(selected, method);
      showToast(`${result.count} payout${result.count === 1 ? '' : 's'} recorded.`, 'success');
      setSelected([]);
      setBatchOpen(false);
      await reload(false);
      void refreshShell();
    } catch (err) {
      showToast(errorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const toggle = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const toggleAll = () => {
    setSelected((prev) => (prev.length === pending.length ? [] : pending.map((item) => item.application_id)));
  };

  return (
    <>
      <PageHeader
        eyebrow="Payout operations"
        title="Distributions"
        subtitle="Record single or batch payouts for beneficiaries selected by the LGU. Every payout is audited."
        actions={<Button label="Refresh" variant="secondary" icon="refresh-outline" onPress={() => void reload()} />}
      />

      <KpiCardGrid items={items} />

      <SplitLayout
        main={
          <Card padding={0}>
            <View style={[styles.tableHead, isMobile && styles.tableHeadMobile]}>
              <View style={styles.segment}>
                <Pressable onPress={() => setTab('PENDING')} style={[styles.segmentBtn, tab === 'PENDING' && styles.segmentBtnActive]}>
                  <Text style={[styles.segmentText, tab === 'PENDING' && styles.segmentTextActive]}>Awaiting payout</Text>
                  <View style={[styles.segmentCount, tab === 'PENDING' && styles.segmentCountActive]}>
                    <Text style={[styles.segmentCountText, tab === 'PENDING' && styles.segmentCountTextActive]}>{pending.length}</Text>
                  </View>
                </Pressable>
                <Pressable onPress={() => setTab('COMPLETED')} style={[styles.segmentBtn, tab === 'COMPLETED' && styles.segmentBtnActive]}>
                  <Text style={[styles.segmentText, tab === 'COMPLETED' && styles.segmentTextActive]}>Completed</Text>
                  <View style={[styles.segmentCount, tab === 'COMPLETED' && styles.segmentCountActive]}>
                    <Text style={[styles.segmentCountText, tab === 'COMPLETED' && styles.segmentCountTextActive]}>{completed.length}</Text>
                  </View>
                </Pressable>
              </View>
              {tab === 'PENDING' && pending.length ? (
                <Pressable onPress={toggleAll} style={styles.selectAll}>
                  <Ionicons
                    name={selected.length === pending.length ? 'checkbox' : 'square-outline'}
                    size={18}
                    color={selected.length === pending.length ? COLORS.primary : COLORS.textMuted}
                  />
                  <Text style={styles.selectAllText}>Select all</Text>
                </Pressable>
              ) : null}
            </View>

            {error ? (
              <View style={styles.errorRow}>
                <Ionicons name="cloud-offline-outline" size={20} color={COLORS.crimson} />
                <Text style={styles.errorText}>{error}</Text>
                <Button label="Retry" size="sm" variant="secondary" onPress={() => void reload()} />
              </View>
            ) : null}

            {loading && !rows.length ? (
              <Text style={styles.muted}>Loading payouts…</Text>
            ) : rows.length ? (
              <View>
                {rows.map((item, index) => (
                  <PayoutRow
                    key={item.application_id}
                    item={item}
                    checked={selected.includes(item.application_id)}
                    last={index === rows.length - 1}
                    mobile={isMobile}
                    onToggle={() => toggle(item.application_id)}
                    onRecord={() => openPayout(item)}
                  />
                ))}
              </View>
            ) : (
              <EmptyState
                icon={tab === 'PENDING' ? 'checkmark-done-outline' : 'cube-outline'}
                title={tab === 'PENDING' ? 'No beneficiaries awaiting payout' : 'No payouts recorded yet'}
                message={
                  tab === 'PENDING'
                    ? 'Select beneficiaries from the applicants workspace to build a payout roster.'
                    : 'Recorded payouts will appear here with their references.'
                }
                actionLabel={tab === 'PENDING' ? 'Go to applicants' : undefined}
                onAction={tab === 'PENDING' ? () => navigate('/lgu/applicants') : undefined}
              />
            )}
          </Card>
        }
        side={
          <>
            <Card>
              <SectionHeader title="Batch payout" subtitle="Record all selected beneficiaries at once" />
              <View style={styles.batchBox}>
                <View style={styles.batchRow}>
                  <Text style={styles.batchLabel}>Selected</Text>
                  <Text style={styles.batchValue}>{selected.length} beneficiaries</Text>
                </View>
                <View style={styles.batchRow}>
                  <Text style={styles.batchLabel}>Committed amount</Text>
                  <Text style={styles.batchValue}>{currency(selectedTotal)}</Text>
                </View>
                <ProgressBar value={pending.length ? selected.length / pending.length : 0} height={6} />
              </View>
              <SelectField
                label="Payout method"
                value={method}
                onChange={setMethod}
                options={METHODS.map((item) => ({ value: item, label: item }))}
                style={{ marginTop: SPACING.base }}
              />
              <Button
                label={selected.length ? `Record ${selected.length} payout${selected.length === 1 ? '' : 's'}` : 'Select beneficiaries'}
                icon="cash-outline"
                fullWidth
                disabled={!selected.length}
                onPress={() => setBatchOpen(true)}
                style={{ marginTop: SPACING.md }}
              />
              <Text style={styles.batchHint}>
                Batch recording uses each program's aid amount. Individual amounts can be adjusted when recording a single payout.
              </Text>
            </Card>

            <Card>
              <SectionHeader title="Distribution policy" />
              <View style={styles.policyList}>
                <PolicyItem icon="shield-checkmark-outline" text="Only LGU_SELECTED beneficiaries can receive a payout." />
                <PolicyItem icon="document-text-outline" text="Each payout stores a reference, method and timestamp." />
                <PolicyItem icon="lock-closed-outline" text="Distributed cases are locked from further selection changes." />
              </View>
            </Card>
          </>
        }
      />

      <ConfirmActionDialog
        visible={!!payoutTarget}
        title="Record this payout?"
        message={
          payoutTarget
            ? `${payoutTarget.resident_name} · ${payoutTarget.program_title}. The case will move to DISTRIBUTED and a payout reference will be generated.`
            : undefined
        }
        confirmLabel="Record payout"
        variant="success"
        icon="cash-outline"
        loading={busy}
        onCancel={() => setPayoutTarget(null)}
        onConfirm={() => void recordSingle()}
      >
        <View style={{ gap: SPACING.md }}>
          <TextField label="Amount (₱)" value={amount} onChangeText={setAmount} keyboardType="numeric" />
          <SelectField label="Method" value={method} onChange={setMethod} options={METHODS.map((item) => ({ value: item, label: item }))} />
          <TextField label="Reference (optional)" value={reference} onChangeText={setReference} placeholder="Auto-generated if left blank" />
        </View>
      </ConfirmActionDialog>

      <ConfirmActionDialog
        visible={batchOpen}
        title={`Record ${selected.length} payouts?`}
        message={`${selected.length} beneficiaries will be marked DISTRIBUTED using the ${method.toLowerCase()} method, totaling ${currency(selectedTotal)}.`}
        confirmLabel="Record batch"
        variant="success"
        icon="layers-outline"
        loading={busy}
        onCancel={() => setBatchOpen(false)}
        onConfirm={() => void recordBatch()}
      />
    </>
  );
}

function PayoutRow({
  item,
  checked,
  last,
  mobile,
  onToggle,
  onRecord,
}: {
  item: DistributionItem;
  checked: boolean;
  last: boolean;
  mobile: boolean;
  onToggle: () => void;
  onRecord: () => void;
}) {
  const isPending = item.stage === 'LGU_SELECTED';
  const amount = currency(isPending ? item.aid_amount : item.amount ?? item.aid_amount);
  const marker = isPending ? (
    <Pressable onPress={onToggle} style={styles.check} accessibilityLabel="Select beneficiary">
      <Ionicons name={checked ? 'checkbox' : 'square-outline'} size={22} color={checked ? COLORS.primary : COLORS.borderStrong} />
    </Pressable>
  ) : (
    <View style={styles.check}>
      <Ionicons name="checkmark-circle" size={22} color={COLORS.success} />
    </View>
  );

  if (mobile) {
    return (
      <View style={[styles.mobileCard, checked && styles.mobileCardChecked]}>
        <View style={styles.mobilePerson}>
          {marker}
          <Avatar name={item.resident_name} size={41} tone={isPending ? 'gold' : 'primary'} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.name} numberOfLines={1}>{item.resident_name}</Text>
            <Text style={styles.meta} numberOfLines={1}>{item.reference_no} · {item.barangay_name}</Text>
          </View>
        </View>
        <Text style={styles.program} numberOfLines={2}>{item.program_title}</Text>
        <View style={styles.mobileFooter}>
          <Text style={styles.amount}>{amount}</Text>
          {isPending ? (
            <Button label="Record payout" size="sm" variant="secondary" onPress={onRecord} />
          ) : (
            <Text style={styles.date}>{formatDate(item.distributed_at)}</Text>
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.row, !last && styles.rowBorder, checked && styles.rowChecked]}>
      {marker}
      <Avatar name={item.resident_name} size={39} tone={isPending ? 'gold' : 'primary'} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.name} numberOfLines={1}>{item.resident_name}</Text>
        <Text style={styles.meta} numberOfLines={1}>
          {item.reference_no} · {item.barangay_name}
        </Text>
        <Text style={styles.program} numberOfLines={1}>{item.program_title}</Text>
      </View>
      <View style={styles.amountCol}>
        <Text style={styles.amount}>{amount}</Text>
        {isPending ? (
          <Button label="Record" size="sm" variant="secondary" onPress={onRecord} />
        ) : (
          <Text style={styles.date}>{formatDate(item.distributed_at)}</Text>
        )}
      </View>
    </View>
  );
}

function PolicyItem({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <View style={styles.policyRow}>
      <View style={styles.policyIcon}>
        <Ionicons name={icon} size={17} color={COLORS.primary} />
      </View>
      <Text style={styles.policyText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tableHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tableHeadMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  segment: {
    flexDirection: 'row',
    gap: 3,
    padding: 3,
    borderRadius: RADII.md,
    backgroundColor: '#f1f5f9',
    flexShrink: 1,
  },
  segmentBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 38,
    paddingHorizontal: 12,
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
  segmentCount: {
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: '#e6ebf4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentCountActive: {
    backgroundColor: COLORS.primaryLight,
  },
  segmentCountText: {
    ...withFont({ fontSize: 13.5, fontWeight: '700', lineHeight: 16 }),
    color: COLORS.textSecondary,
  },
  segmentCountTextActive: {
    color: COLORS.primary,
  },
  selectAll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 36,
  },
  selectAllText: {
    ...withFont({ fontSize: 15.5, fontWeight: '600', lineHeight: 19 }),
    color: COLORS.textSecondary,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.cardPad,
    paddingVertical: 13,
    minHeight: 72,
  },
  mobileCard: {
    margin: SPACING.md,
    marginBottom: SPACING.sm,
    padding: SPACING.base,
    gap: SPACING.sm,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  mobileCardChecked: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  mobilePerson: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  mobileFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.sm,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  rowChecked: {
    backgroundColor: COLORS.primaryLight,
  },
  check: {
    width: 26,
    alignItems: 'center',
  },
  name: {
    ...withFont({ fontSize: 17, fontWeight: '700', lineHeight: 21 }),
    color: COLORS.textPrimary,
  },
  meta: {
    ...withFont({ fontSize: 14, fontWeight: '500', lineHeight: 17 }),
    color: COLORS.textMuted,
  },
  program: {
    ...withFont({ fontSize: 14.5, fontWeight: '600', lineHeight: 18 }),
    color: COLORS.textSecondary,
  },
  amountCol: {
    alignItems: 'flex-end',
    gap: 4,
  },
  amount: {
    ...withFont({ fontSize: 17, fontWeight: '800', lineHeight: 21 }),
    color: COLORS.textPrimary,
  },
  date: {
    ...withFont({ fontSize: 13.5, fontWeight: '500', lineHeight: 16 }),
    color: COLORS.textMuted,
  },
  batchBox: {
    marginTop: SPACING.base,
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADII.md,
    backgroundColor: '#f8fafd',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  batchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  batchLabel: {
    ...withFont({ fontSize: 15.5, fontWeight: '500', lineHeight: 19 }),
    color: COLORS.textMuted,
  },
  batchValue: {
    ...withFont({ fontSize: 16.5, fontWeight: '800', lineHeight: 21 }),
    color: COLORS.textPrimary,
  },
  batchHint: {
    ...withFont({ fontSize: 14.5, fontWeight: '500', lineHeight: 19 }),
    color: COLORS.textMuted,
    marginTop: SPACING.md,
  },
  policyList: {
    gap: SPACING.md,
    marginTop: SPACING.base,
  },
  policyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  policyIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  policyText: {
    ...withFont({ fontSize: 15.5, fontWeight: '500', lineHeight: 20 }),
    color: COLORS.textSecondary,
    flex: 1,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.cardPad,
    backgroundColor: COLORS.crimsonLight,
  },
  errorText: {
    ...withFont({ fontSize: 16.5, fontWeight: '600', lineHeight: 21 }),
    color: COLORS.crimson,
    flex: 1,
  },
  muted: {
    ...withFont(TYPOGRAPHY.caption),
    color: COLORS.textMuted,
    padding: SPACING.cardPad,
  },
});
