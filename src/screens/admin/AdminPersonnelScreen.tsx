import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Avatar } from '../../components/shared/Avatar';
import { Button } from '../../components/shared/Button';
import { Card, SectionHeader } from '../../components/shared/Card';
import { ConfirmActionDialog } from '../../components/shared/ConfirmActionDialog';
import { EmptyState } from '../../components/shared/EmptyState';
import { FilterTabs } from '../../components/shared/FilterTabs';
import { PageHeader } from '../../components/shared/PageHeader';
import { SearchField } from '../../components/shared/SearchField';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { errorMessage } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/format';
import type { StaffAccount, StaffRequest, StaffRole } from '../../types/auth';
import { COLORS, RADII, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';

type TabKey = 'requests' | 'barangay' | 'lgu' | 'all';

export function AdminPersonnelScreen() {
  const { showToast } = useToast();
  const { data, loading, error, reload } = useAsync(() => api.adminPersonnel(), []);
  const [tab, setTab] = useState<TabKey>('requests');
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const [approveTarget, setApproveTarget] = useState<StaffRequest | null>(null);
  const [rejectTarget, setRejectTarget] = useState<StaffRequest | null>(null);
  const [statusTarget, setStatusTarget] = useState<StaffAccount | null>(null);

  const personnel = data?.personnel ?? [];
  const requests = data?.requests ?? [];
  const pending = requests.filter((request) => request.status === 'PENDING');

  const needle = query.trim().toLowerCase();
  const matches = (value: string) => value.toLowerCase().includes(needle);

  const filteredPersonnel = useMemo(() => {
    return personnel.filter((person) => {
      if (tab === 'barangay' && person.role !== 'BARANGAY') return false;
      if (tab === 'lgu' && person.role !== 'LGU') return false;
      if (!needle) return true;
      return (
        matches(person.full_name) ||
        matches(person.email) ||
        matches(person.position) ||
        matches(person.scope_label)
      );
    });
  }, [personnel, tab, needle]);

  const filteredRequests = useMemo(() => {
    return requests.filter((request) => {
      if (!needle) return true;
      return (
        matches(request.full_name) ||
        matches(request.email) ||
        matches(request.position) ||
        matches(request.status)
      );
    });
  }, [requests, needle]);

  const tabs = [
    { key: 'requests', label: 'Access requests', count: pending.length },
    { key: 'barangay', label: 'Barangay officials', count: personnel.filter((p) => p.role === 'BARANGAY').length },
    { key: 'lgu', label: 'LGU personnel', count: personnel.filter((p) => p.role === 'LGU').length },
    { key: 'all', label: 'All accounts', count: personnel.length },
  ];

  const approve = async () => {
    if (!approveTarget) return;
    setBusyId(approveTarget.id);
    try {
      const result = await api.approveStaffRequest(approveTarget.id);
      showToast(`${result.staff.full_name} can now sign in.`, 'success');
      setApproveTarget(null);
      await reload(false);
    } catch (err) {
      showToast(errorMessage(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const reject = async (remark: string) => {
    if (!rejectTarget) return;
    setBusyId(rejectTarget.id);
    try {
      await api.rejectStaffRequest(rejectTarget.id, remark);
      showToast('Access request declined.', 'success');
      setRejectTarget(null);
      await reload(false);
    } catch (err) {
      showToast(errorMessage(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const toggleStatus = async () => {
    if (!statusTarget) return;
    setBusyId(statusTarget.id);
    try {
      await api.setStaffStatus(statusTarget.id, !statusTarget.is_active);
      showToast(
        statusTarget.is_active ? `${statusTarget.full_name} was deactivated.` : `${statusTarget.full_name} was reactivated.`,
        'success',
      );
      setStatusTarget(null);
      await reload(false);
    } catch (err) {
      showToast(errorMessage(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Administrator Console"
        title="Personnel & access"
        subtitle="Review provisioned LGU personnel and Barangay Hawaiian officials, then approve or decline new access requests."
        actions={<Button label="Refresh" variant="secondary" icon="refresh-outline" onPress={() => void reload()} />}
      />

      <Card>
        <View style={styles.toolbar}>
          <SearchField value={query} onChangeText={setQuery} placeholder="Search name, email, position or scope" style={{ flex: 1 }} />
          <StatusBadge state="PENDING" label={`${pending.length} pending`} />
        </View>
        <FilterTabs options={tabs} value={tab} onChange={(key) => setTab(key as TabKey)} style={{ marginTop: SPACING.md }} />
      </Card>

      {error ? (
        <Card>
          <EmptyState
            icon="cloud-offline-outline"
            title="Could not load personnel"
            message={error}
            actionLabel="Try again"
            onAction={() => void reload()}
          />
        </Card>
      ) : loading && !data ? (
        <Card>
          <Text style={styles.muted}>Loading accounts and access requests…</Text>
        </Card>
      ) : tab === 'requests' ? (
        <View style={styles.list}>
          <SectionHeader
            title={needle ? 'Matching access requests' : 'Access request queue'}
            subtitle="Approving creates an active staff account with the requested workspace."
          />
          {filteredRequests.length ? (
            filteredRequests.map((request) => (
              <RequestCard
                key={request.id}
                request={request}
                busy={busyId === request.id}
                onApprove={() => setApproveTarget(request)}
                onReject={() => setRejectTarget(request)}
              />
            ))
          ) : (
            <Card>
              <EmptyState
                compact
                icon="mail-open-outline"
                title="No access requests"
                message={needle ? 'No request matches your search.' : 'New sign-up requests will appear here for review.'}
              />
            </Card>
          )}
        </View>
      ) : (
        <View style={styles.list}>
          <SectionHeader
            title={tab === 'barangay' ? 'Barangay Hawaiian officials' : tab === 'lgu' ? 'CSWDO Silay personnel' : 'All provisioned accounts'}
            subtitle="Technical account status only. Operational approvals stay inside the Barangay and LGU workspaces."
          />
          {filteredPersonnel.length ? (
            filteredPersonnel.map((person) => (
              <PersonCard
                key={person.id}
                person={person}
                busy={busyId === person.id}
                onToggle={() => setStatusTarget(person)}
              />
            ))
          ) : (
            <Card>
              <EmptyState
                compact
                icon="people-outline"
                title="No accounts found"
                message={needle ? 'No account matches your search.' : 'Approve an access request to provision a staff account.'}
              />
            </Card>
          )}
        </View>
      )}

      <ConfirmActionDialog
        visible={!!approveTarget}
        title="Approve this access request?"
        message={
          approveTarget
            ? `${approveTarget.full_name} will be provisioned as ${roleLabel(approveTarget.requested_role)} (${approveTarget.position}) for ${
                approveTarget.requested_role === 'BARANGAY' ? 'Brgy. Hawaiian' : 'CSWDO Silay'
              }.`
            : undefined
        }
        confirmLabel="Approve account"
        variant="success"
        icon="checkmark-circle-outline"
        loading={!!busyId}
        onCancel={() => setApproveTarget(null)}
        onConfirm={() => void approve()}
      />

      <ConfirmActionDialog
        visible={!!rejectTarget}
        title="Decline this access request?"
        message={rejectTarget ? `${rejectTarget.full_name} will not receive a staff account. Add a short reason for the record.` : undefined}
        confirmLabel="Decline request"
        variant="danger"
        icon="close-circle-outline"
        requireRemark
        remarkLabel="Reason for declining"
        loading={!!busyId}
        onCancel={() => setRejectTarget(null)}
        onConfirm={(remark) => void reject(remark)}
      />

      <ConfirmActionDialog
        visible={!!statusTarget}
        title={statusTarget?.is_active ? 'Deactivate this account?' : 'Reactivate this account?'}
        message={
          statusTarget
            ? statusTarget.is_active
              ? `${statusTarget.full_name} will lose access immediately. Existing records and audit history are kept.`
              : `${statusTarget.full_name} will be able to sign in again with their provisioned credentials.`
            : undefined
        }
        confirmLabel={statusTarget?.is_active ? 'Deactivate' : 'Reactivate'}
        variant={statusTarget?.is_active ? 'danger' : 'success'}
        icon={statusTarget?.is_active ? 'person-remove-outline' : 'person-add-outline'}
        loading={!!busyId}
        onCancel={() => setStatusTarget(null)}
        onConfirm={() => void toggleStatus()}
      />
    </>
  );
}

function RequestCard({
  request,
  busy,
  onApprove,
  onReject,
}: {
  request: StaffRequest;
  busy: boolean;
  onApprove: () => void;
  onReject: () => void;
}) {
  const pending = request.status === 'PENDING';
  return (
    <Card style={styles.card}>
      <View style={styles.cardHead}>
        <Avatar name={request.full_name} size={48} tone={request.requested_role === 'LGU' ? 'gold' : 'primary'} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.name}>{request.full_name}</Text>
          <Text style={styles.meta} numberOfLines={1}>
            {request.position} · {request.requested_role === 'BARANGAY' ? 'Brgy. Hawaiian' : 'CSWDO Silay'}
          </Text>
          <Text style={styles.email} numberOfLines={1}>
            {request.email}
          </Text>
        </View>
        <StatusBadge
          state={request.status === 'APPROVED' ? 'VERIFIED' : request.status === 'REJECTED' ? 'REJECTED' : 'PENDING_REVIEW'}
          label={request.status === 'PENDING' ? 'Pending' : request.status === 'APPROVED' ? 'Approved' : 'Declined'}
          size="sm"
        />
      </View>

      {request.note ? <Text style={styles.note}>{request.note}</Text> : null}

      <View style={styles.facts}>
        <Fact label="Requested role" value={roleLabel(request.requested_role)} />
        <Fact label="Submitted" value={formatDate(request.created_at)} />
        {request.reviewed_by ? <Fact label="Reviewed by" value={request.reviewed_by} /> : null}
        {request.review_remark ? <Fact label="Review remark" value={request.review_remark} /> : null}
      </View>

      {pending ? (
        <View style={styles.actions}>
          <Button label="Approve" icon="checkmark-outline" variant="success" size="sm" loading={busy} onPress={onApprove} />
          <Button label="Decline" icon="close-outline" variant="dangerSoft" size="sm" onPress={onReject} />
        </View>
      ) : null}
    </Card>
  );
}

function PersonCard({ person, busy, onToggle }: { person: StaffAccount; busy: boolean; onToggle: () => void }) {
  return (
    <Card style={styles.card}>
      <View style={styles.cardHead}>
        <Avatar
          name={person.full_name}
          size={48}
          tone={person.role === 'ADMIN' ? 'neutral' : person.role === 'LGU' ? 'gold' : 'primary'}
        />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.name}>{person.full_name}</Text>
          <Text style={styles.meta} numberOfLines={1}>
            {person.position} · {person.scope_label}
          </Text>
          <Text style={styles.email} numberOfLines={1}>
            {person.email}
          </Text>
        </View>
        <View style={styles.badges}>
          <View style={[styles.rolePill, { backgroundColor: roleBg(person.role) }]}>
            <Text style={[styles.rolePillText, { color: roleFg(person.role) }]}>{person.role}</Text>
          </View>
          <StatusBadge
            state={person.is_active ? 'VERIFIED' : 'REJECTED'}
            label={person.is_active ? 'Active' : 'Inactive'}
            size="sm"
          />
        </View>
      </View>

      <View style={styles.facts}>
        <Fact label="Account created" value={formatDate(person.created_at)} />
        <Fact label="Workspace" value={person.scope_label} />
      </View>

      <View style={styles.actions}>
        <Button
          label={person.is_active ? 'Deactivate account' : 'Reactivate account'}
          icon={person.is_active ? 'person-remove-outline' : 'person-add-outline'}
          variant={person.is_active ? 'dangerSoft' : 'success'}
          size="sm"
          loading={busy}
          onPress={onToggle}
        />
        {person.role === 'ADMIN' ? (
          <Text style={styles.adminNote}>Administrator accounts are protected by the last-admin rule.</Text>
        ) : null}
      </View>
    </Card>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <Text style={styles.factLabel}>{label}</Text>
      <Text style={styles.factValue}>{value}</Text>
    </View>
  );
}

function roleLabel(role: StaffRole): string {
  if (role === 'ADMIN') return 'Administrator';
  if (role === 'BARANGAY') return 'Barangay official';
  return 'LGU personnel';
}

function roleBg(role: StaffRole): string {
  if (role === 'ADMIN') return '#eef2f8';
  if (role === 'LGU') return COLORS.goldLight;
  return COLORS.primaryLight;
}

function roleFg(role: StaffRole): string {
  if (role === 'ADMIN') return COLORS.textSecondary;
  if (role === 'LGU') return COLORS.goldDark;
  return COLORS.primary;
}

const styles = StyleSheet.create({
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  list: {
    gap: SPACING.md,
  },
  card: {
    gap: SPACING.md,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
  },
  badges: {
    alignItems: 'flex-end',
    gap: 6,
    flexShrink: 0,
  },
  name: {
    ...withFont({ fontSize: 18, fontWeight: '800', lineHeight: 24 }),
    color: COLORS.textPrimary,
  },
  meta: {
    ...withFont({ fontSize: 15, fontWeight: '500', lineHeight: 20 }),
    color: COLORS.textSecondary,
  },
  email: {
    ...withFont({ fontSize: 14, fontWeight: '500', lineHeight: 19 }),
    color: COLORS.textMuted,
  },
  note: {
    ...withFont({ fontSize: 15, fontWeight: '400', lineHeight: 21 }),
    color: COLORS.textSecondary,
    backgroundColor: '#f8fafd',
    padding: SPACING.md,
    borderRadius: RADII.sm,
  },
  facts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
  },
  fact: {
    minWidth: 150,
    flexGrow: 1,
  },
  factLabel: {
    ...withFont({ fontSize: 13, fontWeight: '600', lineHeight: 17 }),
    color: COLORS.textMuted,
  },
  factValue: {
    ...withFont({ fontSize: 15, fontWeight: '700', lineHeight: 20 }),
    color: COLORS.textPrimary,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.md,
  },
  adminNote: {
    ...withFont({ fontSize: 13, fontWeight: '500', lineHeight: 18 }),
    color: COLORS.textMuted,
    flex: 1,
  },
  rolePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  rolePillText: {
    ...withFont({ fontSize: 12, fontWeight: '800', lineHeight: 16, letterSpacing: 0.4 }),
  },
  muted: {
    ...withFont(TYPOGRAPHY.caption),
    color: COLORS.textMuted,
  },
});
