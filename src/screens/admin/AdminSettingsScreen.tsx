import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/shared/Button';
import { Card, SectionHeader } from '../../components/shared/Card';
import { EmptyState } from '../../components/shared/EmptyState';
import { Checkbox, TextField } from '../../components/shared/Field';
import { PageHeader } from '../../components/shared/PageHeader';
import { errorMessage } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { api } from '../../lib/api';
import { COLORS, RADII, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';

export function AdminSettingsScreen() {
  const { showToast } = useToast();
  const { data, loading, error, reload } = useAsync(() => api.adminSettings(), []);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data?.settings) setDraft(data.settings);
  }, [data]);

  const set = (key: string, value: string) => setDraft((prev) => ({ ...prev, [key]: value }));
  const toggle = (key: string) => setDraft((prev) => ({ ...prev, [key]: String(prev[key] ?? '0') === '1' ? '0' : '1' }));

  const save = async () => {
    setSaving(true);
    try {
      const result = await api.updateAdminSettings(draft);
      setDraft(result.settings);
      showToast('System settings saved.', 'success');
      await reload(false);
    } catch (err) {
      showToast(errorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading && !data) {
    return (
      <Card>
        <Text style={styles.muted}>Loading system settings…</Text>
      </Card>
    );
  }

  if (error && !data) {
    return (
      <Card>
        <EmptyState
          icon="cloud-offline-outline"
          title="Could not load settings"
          message={error}
          actionLabel="Try again"
          onAction={() => void reload()}
        />
      </Card>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Administrator Console"
        title="System settings"
        subtitle="Technical configuration for the CSWDO Silay and Brgy. Hawaiian portal. Operational decisions stay with the Barangay and LGU workspaces."
        actions={<Button label="Save changes" icon="save-outline" loading={saving} onPress={() => void save()} />}
      />

      <View style={styles.columns}>
        <Card style={{ flex: 1.3 }}>
          <SectionHeader title="Portal identity" subtitle="Shown across the sign-in and workspace shell" />
          <View style={styles.form}>
            <TextField
              label="Portal name"
              value={draft.portal_name ?? ''}
              onChangeText={(value) => set('portal_name', value)}
              placeholder="Qualifil Operations Portal"
            />
            <TextField
              label="Support email"
              value={draft.support_email ?? ''}
              onChangeText={(value) => set('support_email', value)}
              placeholder="cswdo.silay@qualifil.gov.ph"
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <TextField
              label="Barangay hall"
              value={draft.barangay_hall ?? ''}
              onChangeText={(value) => set('barangay_hall', value)}
              placeholder="Barangay Hawaiian Hall, Brgy. Hawaiian, Silay City"
            />
            <TextField
              label="LGU office"
              value={draft.lgu_office ?? ''}
              onChangeText={(value) => set('lgu_office', value)}
              placeholder="CSWDO Silay, Silay City Hall, Negros Occidental"
            />
            <TextField
              label="Data privacy officer"
              value={draft.data_privacy_officer ?? ''}
              onChangeText={(value) => set('data_privacy_officer', value)}
              placeholder="Full name of the designated officer"
            />
          </View>
        </Card>

        <View style={{ flex: 1, gap: SPACING.sectionGap }}>
          <Card>
            <SectionHeader title="Access control" subtitle="Applies immediately to the sign-up page" />
            <View style={styles.toggles}>
              <Checkbox
                checked={String(draft.signup_enabled ?? '1') === '1'}
                onToggle={() => toggle('signup_enabled')}
                label="Allow staff self sign-up"
                description="New accounts still require administrator approval before first sign-in."
              />
              <Checkbox
                checked={String(draft.maintenance_mode ?? '0') === '1'}
                onToggle={() => toggle('maintenance_mode')}
                label="Maintenance mode"
                description="Flags the portal as under maintenance on the admin overview."
              />
            </View>
            <View style={styles.statusRow}>
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: String(draft.signup_enabled ?? '1') === '1' ? COLORS.success : COLORS.crimson },
                ]}
              />
              <Text style={styles.statusText}>
                Sign-up is currently{' '}
                <Text style={{ fontWeight: '800' }}>
                  {String(draft.signup_enabled ?? '1') === '1' ? 'open' : 'closed'}
                </Text>
                .
              </Text>
            </View>
          </Card>

          <Card>
            <SectionHeader title="Records & retention" subtitle="Audit configuration" />
            <View style={styles.form}>
              <TextField
                label="Audit retention (days)"
                value={draft.audit_retention_days ?? ''}
                onChangeText={(value) => set('audit_retention_days', value.replace(/[^0-9]/g, ''))}
                placeholder="365"
                keyboardType="numeric"
                hint="The audit log itself is append-only; this value documents the retention policy."
              />
            </View>
          </Card>
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  columns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sectionGap,
    alignItems: 'flex-start',
  },
  form: {
    marginTop: SPACING.base,
    gap: SPACING.md,
  },
  toggles: {
    marginTop: SPACING.base,
    gap: SPACING.md,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.base,
    padding: SPACING.md,
    borderRadius: RADII.md,
    backgroundColor: '#f8fafd',
  },
  statusDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  statusText: {
    ...withFont({ fontSize: 15, fontWeight: '500', lineHeight: 21 }),
    color: COLORS.textSecondary,
    flex: 1,
  },
  muted: {
    ...withFont(TYPOGRAPHY.caption),
    color: COLORS.textMuted,
  },
});
