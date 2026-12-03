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
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useAsync } from '../../hooks/useAsync';
import { api } from '../../lib/api';
import { formatDate, maskId } from '../../lib/format';
import { useRouter } from '../../lib/router';
import { RESIDENCY_TABS } from '../../theme/status';
import { COLORS, RADII, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';
import type { Resident } from '../../types/domain';

export function BrgyResidentsScreen() {
  const { navigate } = useRouter();
  const { isMobile } = useBreakpoint();
  const [status, setStatus] = useState('ALL');
  const [query, setQuery] = useState('');
  const { data, loading, error, reload } = useAsync(() => api.residents(), []);

  const residents = data?.residents ?? [];

  const counts = useMemo(() => {
    const base: Record<string, number> = { ALL: residents.length };
    residents.forEach((resident) => {
      base[resident.residency_status] = (base[resident.residency_status] ?? 0) + 1;
    });
    base.DUPLICATE_FLAGGED = residents.filter((resident) => resident.duplicate_flag).length;
    return base;
  }, [residents]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return residents.filter((resident) => {
      if (status === 'DUPLICATE_FLAGGED' && !resident.duplicate_flag) return false;
      if (status !== 'ALL' && status !== 'DUPLICATE_FLAGGED' && resident.residency_status !== status) return false;
      if (!needle) return true;
      return (
        resident.full_name.toLowerCase().includes(needle) ||
        resident.id.toLowerCase().includes(needle) ||
        resident.address.toLowerCase().includes(needle)
      );
    });
  }, [residents, status, query]);

  const tabs = RESIDENCY_TABS.map((tab) => ({ ...tab, count: counts[tab.key] ?? 0 }));

  const columns: Column<Resident>[] = [
    {
      key: 'resident',
      label: 'Resident',
      flex: 1.5,
      render: (resident) => (
        <View style={styles.personCell}>
          <Avatar name={resident.full_name} size={36} tone={resident.duplicate_flag ? 'crimson' : 'primary'} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.name} numberOfLines={1}>
              {resident.full_name}
            </Text>
            <Text style={styles.meta} numberOfLines={1}>
              {resident.id.toUpperCase()} · {resident.age} yrs · {resident.sex}
            </Text>
          </View>
        </View>
      ),
    },
    {
      key: 'address',
      label: 'Barangay / address',
      flex: 1.5,
      render: (resident) => (
        <View style={{ minWidth: 0, width: '100%' }}>
          <Text style={styles.cellText} numberOfLines={1}>
            {resident.barangay_name ?? '—'}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            {resident.address}
          </Text>
        </View>
      ),
    },
    {
      key: 'submitted',
      label: 'Submitted',
      flex: 0.85,
      render: (resident) => (
        <View style={{ width: '100%' }}>
          <Text style={styles.cellText}>{formatDate(resident.submitted_at)}</Text>
          <Text style={styles.meta}>ID {maskId(resident.id_document_number)}</Text>
        </View>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      flex: 1.05,
      render: (resident) => (
        <View style={{ gap: 5, width: '100%' }}>
          <StatusBadge state={resident.residency_status} size="sm" />
          {resident.duplicate_flag ? <StatusBadge state="DUPLICATE_FLAGGED" size="sm" label="Possible duplicate" /> : null}
        </View>
      ),
    },
    {
      key: 'action',
      label: '',
      flex: 0.55,
      align: 'right',
      render: (resident) => (
        <Button
          label="Review"
          variant="secondary"
          size="sm"
          iconRight="arrow-forward"
          onPress={() => navigate(`/brgy/residents/${resident.id}`)}
        />
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Residency"
        title="Residency queue"
        subtitle="Verify identity and barangay residency before residents can be selected for LGU programs."
        actions={
          <Button
            label="Refresh"
            variant="secondary"
            icon="refresh-outline"
            onPress={() => void reload()}
          />
        }
      />

      <View style={[styles.toolbar, isMobile && styles.toolbarMobile]}>
        <SearchField
          value={query}
          onChangeText={setQuery}
          placeholder="Search name, resident ID or address"
          style={{ flex: 1 }}
        />
        <FilterTabs options={tabs} value={status} onChange={setStatus} />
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
          keyExtractor={(resident) => resident.id}
          onRowPress={(resident) => navigate(`/brgy/residents/${resident.id}`)}
          emptyTitle={loading ? 'Loading residents…' : 'No residents match this view'}
          emptyMessage={loading ? undefined : 'Adjust the status filter or search term to see more records.'}
          emptyIcon="people-outline"
          renderCard={(resident) => (
            <Pressable
              onPress={() => navigate(`/brgy/residents/${resident.id}`)}
              style={({ pressed }) => [styles.mobileCard, pressed && { backgroundColor: '#f8faff' }]}
            >
              <View style={styles.mobileCardTop}>
                <Text style={styles.mobileId}>{resident.id.toUpperCase()}</Text>
                <StatusBadge state={resident.residency_status} size="sm" />
              </View>
              <View style={styles.personCell}>
                <Avatar name={resident.full_name} size={40} tone={resident.duplicate_flag ? 'crimson' : 'primary'} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.mobileName} numberOfLines={1}>
                    {resident.full_name}
                  </Text>
                  <Text style={styles.meta} numberOfLines={1}>
                    {resident.age} yrs · {resident.barangay_name}
                  </Text>
                </View>
              </View>
              <Text style={styles.mobileAddress} numberOfLines={2}>
                {resident.address}
              </Text>
              <View style={styles.mobileCardFooter}>
                <Text style={styles.meta}>Submitted {formatDate(resident.submitted_at)}</Text>
                <View style={styles.mobileReview}>
                  <Text style={styles.mobileReviewText}>Review</Text>
                  <Ionicons name="arrow-forward" size={14} color={COLORS.primary} />
                </View>
              </View>
            </Pressable>
          )}
        />
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.base,
    flexWrap: 'wrap',
  },
  toolbarMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  personCell: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    width: '100%',
    minWidth: 0,
  },
  name: {
    ...withFont({ fontSize: 13.5, fontWeight: '700', lineHeight: 18 }),
    color: COLORS.textPrimary,
  },
  cellText: {
    ...withFont({ fontSize: 12.5, fontWeight: '600', lineHeight: 17 }),
    color: COLORS.textPrimary,
  },
  meta: {
    ...withFont({ fontSize: 10.5, fontWeight: '500', lineHeight: 14 }),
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
    gap: SPACING.md,
  },
  mobileCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  mobileId: {
    ...withFont({ fontSize: 9.5, fontWeight: '800', lineHeight: 12, letterSpacing: 0.6 }),
    color: COLORS.textMuted,
  },
  mobileName: {
    ...withFont({ fontSize: 15, fontWeight: '700', lineHeight: 20 }),
    color: COLORS.textPrimary,
  },
  mobileAddress: {
    ...withFont({ fontSize: 12, fontWeight: '400', lineHeight: 17 }),
    color: COLORS.textSecondary,
  },
  mobileCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.md,
  },
  mobileReview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  mobileReviewText: {
    ...withFont({ fontSize: 12, fontWeight: '700', lineHeight: 16 }),
    color: COLORS.primary,
  },
});
