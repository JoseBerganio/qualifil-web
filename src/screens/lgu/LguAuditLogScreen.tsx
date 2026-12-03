import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Avatar } from '../../components/shared/Avatar';
import { Button } from '../../components/shared/Button';
import { Card } from '../../components/shared/Card';
import { FilterTabs } from '../../components/shared/FilterTabs';
import { PageHeader } from '../../components/shared/PageHeader';
import { ResponsiveDataView, Column } from '../../components/shared/ResponsiveDataView';
import { SearchField } from '../../components/shared/SearchField';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { useAsync } from '../../hooks/useAsync';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { api } from '../../lib/api';
import { formatDateTime, timeAgo, titleCase } from '../../lib/format';
import { COLORS, RADII, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';
import type { AuditLog } from '../../types/domain';

const ENTITY_TABS = [
  { key: 'ALL', label: 'All entities' },
  { key: 'RESIDENT', label: 'Residents' },
  { key: 'APPLICATION', label: 'Applications' },
  { key: 'DOCUMENT', label: 'Documents' },
  { key: 'PROGRAM', label: 'Programs' },
  { key: 'DISTRIBUTION', label: 'Distributions' },
];

export function LguAuditLogScreen() {
  const { isMobile } = useBreakpoint();
  const [entity, setEntity] = useState('ALL');
  const [query, setQuery] = useState('');
  const { data, loading, error, reload } = useAsync(() => api.auditLogs(), []);

  const logs = data?.logs ?? [];

  const counts = useMemo(() => {
    const base: Record<string, number> = { ALL: logs.length };
    logs.forEach((log) => {
      base[log.entity_type] = (base[log.entity_type] ?? 0) + 1;
    });
    return base;
  }, [logs]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return logs.filter((log) => {
      if (entity !== 'ALL' && log.entity_type !== entity) return false;
      if (!needle) return true;
      return (
        log.actor_name.toLowerCase().includes(needle) ||
        log.action.toLowerCase().includes(needle) ||
        log.entity_id.toLowerCase().includes(needle) ||
        (log.remark ?? '').toLowerCase().includes(needle)
      );
    });
  }, [logs, entity, query]);

  const columns: Column<AuditLog>[] = [
    {
      key: 'when',
      label: 'When',
      flex: 0.95,
      render: (log) => (
        <View style={{ gap: 2 }}>
          <Text style={styles.cellText}>{formatDateTime(log.created_at).split(' · ')[0]}</Text>
          <Text style={styles.meta}>{timeAgo(log.created_at)}</Text>
        </View>
      ),
    },
    {
      key: 'actor',
      label: 'Actor',
      flex: 1.25,
      render: (log) => (
        <View style={styles.personCell}>
          <Avatar name={log.actor_name} size={30} tone={log.role === 'LGU' ? 'gold' : 'primary'} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.name} numberOfLines={1}>{log.actor_name}</Text>
            <Text style={styles.roleTag}>{log.role}</Text>
          </View>
        </View>
      ),
    },
    {
      key: 'action',
      label: 'Action',
      flex: 1.35,
      render: (log) => (
        <View style={{ gap: 3, width: '100%' }}>
          <Text style={styles.actionText} numberOfLines={1}>{titleCase(log.action)}</Text>
          <Text style={styles.meta} numberOfLines={1}>
            {log.entity_type} · {log.entity_id}
          </Text>
        </View>
      ),
    },
    {
      key: 'transition',
      label: 'Transition',
      flex: 1.1,
      render: (log) => (
        <View style={styles.transitionRow}>
          <Text style={styles.stateText}>{log.previous_state ? titleCase(log.previous_state) : '—'}</Text>
          <Ionicons name="arrow-forward" size={12} color={COLORS.textMuted} />
          <Text style={[styles.stateText, { color: COLORS.primary, fontWeight: '700' }]}>
            {log.new_state ? titleCase(log.new_state) : '—'}
          </Text>
        </View>
      ),
    },
    {
      key: 'remark',
      label: 'Remark',
      flex: 1.5,
      render: (log) => (
        <Text style={styles.remarkText} numberOfLines={2}>
          {log.remark || '—'}
        </Text>
      ),
    },
  ];

  const tabs = ENTITY_TABS.map((tab) => ({ ...tab, count: counts[tab.key] ?? 0 }));

  return (
    <>
      <PageHeader
        eyebrow="Governance"
        title="Audit log"
        subtitle="Append-only record of every state transition. Entries cannot be edited or deleted."
        actions={
          <>
            <View style={styles.immutablePill}>
              <Ionicons name="lock-closed" size={12} color={COLORS.success} />
              <Text style={styles.immutableText}>Immutable</Text>
            </View>
            <Button label="Refresh" variant="secondary" icon="refresh-outline" onPress={() => void reload()} />
          </>
        }
      />

      <View style={[styles.toolbar, isMobile && styles.toolbarMobile]}>
        <SearchField value={query} onChangeText={setQuery} placeholder="Search actor, action, entity or remark" style={{ flex: 1 }} />
        <FilterTabs options={tabs} value={entity} onChange={setEntity} />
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
          keyExtractor={(log) => log.id}
          emptyTitle={loading ? 'Loading audit entries…' : 'No audit entries match this view'}
          emptyMessage={loading ? undefined : 'Adjust the entity filter or clear the search term.'}
          emptyIcon="shield-checkmark-outline"
          renderCard={(log) => (
            <View style={styles.mobileCard}>
              <View style={styles.mobileTop}>
                <StatusBadge state={log.role === 'LGU' ? 'CLEARED' : 'PENDING_REVIEW'} label={log.role} size="sm" />
                <Text style={styles.meta}>{formatDateTime(log.created_at)}</Text>
              </View>
              <Text style={styles.mobileAction}>{titleCase(log.action)}</Text>
              <View style={styles.personCell}>
                <Avatar name={log.actor_name} size={32} tone={log.role === 'LGU' ? 'gold' : 'primary'} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.name} numberOfLines={1}>{log.actor_name}</Text>
                  <Text style={styles.meta} numberOfLines={1}>{log.entity_type} · {log.entity_id}</Text>
                </View>
              </View>
              <View style={styles.transitionRow}>
                <Text style={styles.stateText}>{log.previous_state ? titleCase(log.previous_state) : '—'}</Text>
                <Ionicons name="arrow-forward" size={12} color={COLORS.textMuted} />
                <Text style={[styles.stateText, { color: COLORS.primary, fontWeight: '700' }]}>
                  {log.new_state ? titleCase(log.new_state) : '—'}
                </Text>
              </View>
              {log.remark ? <Text style={styles.remarkText}>{log.remark}</Text> : null}
            </View>
          )}
        />
      </Card>

      <View style={styles.footerNote}>
        <Ionicons name="information-circle-outline" size={14} color={COLORS.textMuted} />
        <Text style={styles.footerText}>
          Showing the {filtered.length} most recent matching entries. SQLite triggers block UPDATE and DELETE on this table.
        </Text>
      </View>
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
  immutablePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.successLight,
  },
  immutableText: {
    ...withFont({ fontSize: 10.5, fontWeight: '700', lineHeight: 14 }),
    color: COLORS.success,
  },
  personCell: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    width: '100%',
    minWidth: 0,
  },
  name: {
    ...withFont({ fontSize: 12, fontWeight: '700', lineHeight: 16 }),
    color: COLORS.textPrimary,
  },
  roleTag: {
    ...withFont({ fontSize: 9, fontWeight: '800', lineHeight: 12, letterSpacing: 0.4 }),
    color: COLORS.textMuted,
  },
  cellText: {
    ...withFont({ fontSize: 11.5, fontWeight: '600', lineHeight: 15 }),
    color: COLORS.textPrimary,
  },
  actionText: {
    ...withFont({ fontSize: 12, fontWeight: '700', lineHeight: 16 }),
    color: COLORS.textPrimary,
  },
  meta: {
    ...withFont({ fontSize: 9.5, fontWeight: '500', lineHeight: 12 }),
    color: COLORS.textMuted,
  },
  transitionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexWrap: 'wrap',
    width: '100%',
  },
  stateText: {
    ...withFont({ fontSize: 10.5, fontWeight: '600', lineHeight: 14 }),
    color: COLORS.textSecondary,
    textTransform: 'capitalize',
  },
  remarkText: {
    ...withFont({ fontSize: 10.5, fontWeight: '500', lineHeight: 15 }),
    color: COLORS.textSecondary,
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
  mobileAction: {
    ...withFont({ fontSize: 14.5, fontWeight: '800', lineHeight: 19 }),
    color: COLORS.textPrimary,
  },
  footerNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    paddingHorizontal: SPACING.sm,
  },
  footerText: {
    ...withFont({ fontSize: 10.5, fontWeight: '500', lineHeight: 15 }),
    color: COLORS.textMuted,
    flex: 1,
  },
});
