import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '../../components/shared/Button';
import { Card } from '../../components/shared/Card';
import { EmptyState, ProgressBar } from '../../components/shared/EmptyState';
import { FilterTabs } from '../../components/shared/FilterTabs';
import { PageHeader } from '../../components/shared/PageHeader';
import { SearchField } from '../../components/shared/SearchField';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { errorMessage } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { api } from '../../lib/api';
import { currency, daysUntil, formatDate } from '../../lib/format';
import { useRouter } from '../../lib/router';
import { COLORS, RADII, SHADOWS, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';
import type { Program } from '../../types/domain';
import { ProgramCreateDialog } from './ProgramCreateDialog';

export function LguProgramsScreen() {
  const { navigate } = useRouter();
  const { showToast } = useToast();
  const { isMobile } = useBreakpoint();
  const { data, loading, error, reload } = useAsync(() => api.programs(), []);
  const [status, setStatus] = useState('ALL');
  const [query, setQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const programs = data?.programs ?? [];

  const counts = useMemo(() => {
    const base: Record<string, number> = { ALL: programs.length };
    programs.forEach((program) => {
      base[program.status] = (base[program.status] ?? 0) + 1;
    });
    return base;
  }, [programs]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return programs.filter((program) => {
      if (status !== 'ALL' && program.status !== status) return false;
      if (!needle) return true;
      return (
        program.title.toLowerCase().includes(needle) ||
        program.category.toLowerCase().includes(needle)
      );
    });
  }, [programs, status, query]);

  const create = async (payload: { title: string; category: string; description: string; aid_amount: number; slots: number; deadline: string }) => {
    setCreating(true);
    try {
      const { program } = await api.createProgram(payload);
      showToast(`“${program.title}” created as a draft.`, 'success');
      setCreateOpen(false);
      navigate(`/lgu/programs/${program.id}/edit`);
    } catch (err) {
      showToast(errorMessage(err), 'error');
    } finally {
      setCreating(false);
    }
  };

  const tabs = [
    { key: 'ALL', label: 'All programs', count: counts.ALL ?? 0 },
    { key: 'PUBLISHED', label: 'Published', count: counts.PUBLISHED ?? 0 },
    { key: 'DRAFT', label: 'Drafts', count: counts.DRAFT ?? 0 },
    { key: 'ARCHIVED', label: 'Archived', count: counts.ARCHIVED ?? 0 },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Program governance"
        title="Programs"
        subtitle="Design eligibility rules, stage document requirements and publish assistance programs for barangays."
        actions={
          <>
            <Button label="Refresh" variant="secondary" icon="refresh-outline" onPress={() => void reload()} />
            <Button label="New program" icon="add-outline" onPress={() => setCreateOpen(true)} />
          </>
        }
      />

      <View style={[styles.toolbar, isMobile && styles.toolbarMobile]}>
        <SearchField value={query} onChangeText={setQuery} placeholder="Search program title or category" style={{ flex: 1 }} />
        <FilterTabs options={tabs} value={status} onChange={setStatus} />
      </View>

      {error ? (
        <Card style={styles.errorCard}>
          <Ionicons name="cloud-offline-outline" size={18} color={COLORS.crimson} />
          <Text style={styles.errorText}>{error}</Text>
          <Button label="Retry" size="sm" variant="secondary" onPress={() => void reload()} />
        </Card>
      ) : null}

      {loading && !programs.length ? (
        <Text style={styles.muted}>Loading programs…</Text>
      ) : filtered.length ? (
        <View style={[styles.grid, isMobile && styles.gridMobile]}>
          {filtered.map((program) => (
            <ProgramCard
              key={program.id}
              program={program}
              onPress={() => navigate(`/lgu/programs/${program.id}/edit`)}
            />
          ))}
        </View>
      ) : (
        <Card>
          <EmptyState
            icon="albums-outline"
            title={programs.length ? 'No programs match this view' : 'No programs yet'}
            message={
              programs.length
                ? 'Adjust the status filter or clear your search.'
                : 'Create your first assistance program to start accepting applications.'
            }
            actionLabel={programs.length ? undefined : 'Create a program'}
            onAction={programs.length ? undefined : () => setCreateOpen(true)}
          />
        </Card>
      )}

      <ProgramCreateDialog
        visible={createOpen}
        loading={creating}
        onCancel={() => setCreateOpen(false)}
        onSubmit={create}
      />
    </>
  );
}

function ProgramCard({ program, onPress }: { program: Program; onPress: () => void }) {
  const days = daysUntil(program.deadline);
  const fill = program.slots ? Math.min(1, program.stats.selected / program.slots) : 0;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.cardTop}>
        <View style={styles.categoryPill}>
          <Text style={styles.categoryText} numberOfLines={1}>
            {program.category}
          </Text>
        </View>
        <StatusBadge state={program.status} size="sm" />
      </View>

      <Text style={styles.cardTitle} numberOfLines={2}>
        {program.title}
      </Text>
      <Text style={styles.cardDescription} numberOfLines={2}>
        {program.description || 'No description yet.'}
      </Text>

      <View style={styles.metaRow}>
        <View style={styles.metaItem}>
          <Ionicons name="cash-outline" size={14} color={COLORS.textMuted} />
          <Text style={styles.metaText}>{currency(program.aid_amount)}</Text>
        </View>
        <View style={styles.metaItem}>
          <Ionicons name="people-outline" size={14} color={COLORS.textMuted} />
          <Text style={styles.metaText}>
            {program.stats.selected}/{program.slots || '∞'} selected
          </Text>
        </View>
        <View style={styles.metaItem}>
          <Ionicons name="calendar-outline" size={14} color={COLORS.textMuted} />
          <Text style={styles.metaText}>
            {program.deadline ? `${formatDate(program.deadline)}${days !== null ? ` · ${days <= 0 ? 'closed' : `${days}d`}` : ''}` : 'No deadline'}
          </Text>
        </View>
      </View>

      <ProgressBar value={fill} height={6} color={program.status === 'PUBLISHED' ? COLORS.primary : COLORS.textMuted} />

      <View style={styles.cardFooter}>
        <View style={styles.kbRow}>
          <StatusBadge state={program.kb_status} size="sm" />
          <Text style={styles.kbHint}>Knowledge base</Text>
        </View>
        <View style={styles.openRow}>
          <Text style={styles.openText}>Open editor</Text>
          <Ionicons name="arrow-forward" size={14} color={COLORS.primary} />
        </View>
      </View>
    </Pressable>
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
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.base,
  },
  gridMobile: {
    flexDirection: 'column',
  },
  card: {
    flexBasis: '48%',
    flexGrow: 1,
    minWidth: 280,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.cardPad,
    gap: SPACING.sm,
    ...SHADOWS.card,
  },
  cardPressed: {
    borderColor: COLORS.primarySoft,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  categoryPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.primaryLight,
    flexShrink: 1,
  },
  categoryText: {
    ...withFont({ fontSize: 10, fontWeight: '800', lineHeight: 13, letterSpacing: 0.3 }),
    color: COLORS.primary,
  },
  cardTitle: {
    ...withFont({ fontSize: 16, fontWeight: '800', lineHeight: 21, letterSpacing: -0.2 }),
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  cardDescription: {
    ...withFont({ fontSize: 12, fontWeight: '400', lineHeight: 17 }),
    color: COLORS.textMuted,
    minHeight: 34,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
    marginTop: 2,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    ...withFont({ fontSize: 11, fontWeight: '600', lineHeight: 15 }),
    color: COLORS.textSecondary,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.md,
    marginTop: 2,
  },
  kbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  kbHint: {
    ...withFont({ fontSize: 10, fontWeight: '500', lineHeight: 13 }),
    color: COLORS.textMuted,
  },
  openRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  openText: {
    ...withFont({ fontSize: 12, fontWeight: '700', lineHeight: 16 }),
    color: COLORS.primary,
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
  muted: {
    ...withFont(TYPOGRAPHY.caption),
    color: COLORS.textMuted,
  },
});
