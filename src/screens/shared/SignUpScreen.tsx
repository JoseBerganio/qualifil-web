import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '../../components/shared/Button';
import { TextField } from '../../components/shared/Field';
import { LogoCircle } from '../../components/shell/LogoCircle';
import { errorMessage } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { api } from '../../lib/api';
import { useRouter } from '../../lib/router';
import { COLORS, RADII, SHADOWS, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';

type RequestRole = 'BARANGAY' | 'LGU';

export function SignUpScreen() {
  const { navigate } = useRouter();
  const { showToast } = useToast();
  const { isMobile } = useBreakpoint();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [role, setRole] = useState<RequestRole>('BARANGAY');
  const [position, setPosition] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async () => {
    setError(null);
    if (!fullName.trim() || !email.trim() || !password) {
      setError('Complete your full name, work email, and password.');
      return;
    }
    if (password.length < 8) {
      setError('Use a password with at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('The two passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const result = await api.signup({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
        role,
        position: position.trim() || undefined,
        note: note.trim() || undefined,
      });
      showToast(result.message, 'success');
      setSent(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <View style={styles.root}>
        <ScrollView contentContainerStyle={styles.successScroll} showsVerticalScrollIndicator={false}>
          <View style={styles.successCard}>
            <View style={styles.successIcon}>
              <Ionicons name="mail-unread-outline" size={38} color={COLORS.primary} />
            </View>
            <Text style={styles.successEyebrow}>REQUEST SUBMITTED</Text>
            <Text style={styles.successTitle}>Waiting for administrator approval</Text>
            <Text style={styles.successText}>
              Your access request for {fullName.trim() || 'the selected workspace'} was recorded. The system
              administrator will review it, and the account can sign in once approved.
            </Text>
            <View style={styles.successFacts}>
              <Fact label="Work email" value={email.trim()} />
              <Fact label="Requested role" value={role === 'BARANGAY' ? 'Barangay official' : 'LGU personnel'} />
              <Fact label="Assignment" value={role === 'BARANGAY' ? 'Brgy. Hawaiian, Silay City' : 'CSWDO Silay'} />
            </View>
            <View style={styles.successActions}>
              <Button label="Back to sign in" icon="arrow-back" onPress={() => navigate('/login')} fullWidth />
              <Button
                label="Submit another request"
                variant="secondary"
                icon="add-outline"
                onPress={() => {
                  setSent(false);
                  setFullName('');
                  setEmail('');
                  setPassword('');
                  setConfirm('');
                  setPosition('');
                  setNote('');
                }}
                fullWidth
              />
            </View>
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={[styles.scroll, isMobile && styles.scrollMobile]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.wrap}>
          <View style={styles.brandRow}>
            <LogoCircle size={52} />
            <View style={{ flex: 1 }}>
              <Text style={styles.brandName}>Qualifil</Text>
              <Text style={styles.brandSub}>Barangay & LGU Operations Portal</Text>
            </View>
          </View>

          <View style={styles.formHeader}>
            <Text style={styles.eyebrow}>STAFF SIGN UP</Text>
            <Text style={styles.title}>Request staff access</Text>
            <Text style={styles.subtitle}>
              Create a request for a Barangay Hawaiian or CSWDO Silay account. An administrator reviews every
              request before the account becomes active.
            </Text>
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={18} color={COLORS.crimson} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Who are you registering for?</Text>
            <View style={styles.roleSegment}>
              <RoleOption
                active={role === 'BARANGAY'}
                icon="business-outline"
                title="Barangay official"
                caption="Brgy. Hawaiian • Barangay Hawaiian Hall"
                onPress={() => setRole('BARANGAY')}
              />
              <RoleOption
                active={role === 'LGU'}
                icon="shield-checkmark-outline"
                title="LGU personnel"
                caption="CSWDO Silay • City Social Welfare Office"
                onPress={() => setRole('LGU')}
              />
            </View>
          </View>

          <View style={styles.fields}>
            <TextField
              label="Full name"
              required
              value={fullName}
              onChangeText={setFullName}
              placeholder="Juan P. Dela Cruz"
              autoCapitalize="words"
              icon="person-outline"
            />
            <TextField
              label="Work email"
              required
              value={email}
              onChangeText={setEmail}
              placeholder="name@qualifil.gov.ph"
              keyboardType="email-address"
              autoCapitalize="none"
              icon="mail-outline"
            />
            <TextField
              label="Position or designation"
              value={position}
              onChangeText={setPosition}
              placeholder={role === 'BARANGAY' ? 'Barangay Secretary' : 'Social Welfare Officer I'}
              icon="briefcase-outline"
            />
            <TextField
              label="Password"
              required
              value={password}
              onChangeText={setPassword}
              placeholder="At least 8 characters"
              secureTextEntry
              icon="lock-closed-outline"
            />
            <TextField
              label="Confirm password"
              required
              value={confirm}
              onChangeText={setConfirm}
              placeholder="Re-type your password"
              secureTextEntry
              icon="lock-closed-outline"
            />
            <TextField
              label="Reason for access"
              value={note}
              onChangeText={setNote}
              placeholder="Briefly describe your assignment or reason for access."
              multiline
              numberOfLines={3}
            />
            <Button label="Submit access request" onPress={submit} loading={loading} fullWidth size="lg" icon="send-outline" />
          </View>

          <View style={styles.footerRow}>
            <Text style={styles.footerPrompt}>Already have an approved account?</Text>
            <Pressable onPress={() => navigate('/login')} style={styles.footerLink} accessibilityRole="link">
              <Text style={styles.footerLinkText}>Back to sign in</Text>
              <Ionicons name="arrow-forward" size={15} color={COLORS.primary} />
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function RoleOption({
  active,
  icon,
  title,
  caption,
  onPress,
}: {
  active: boolean;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  caption: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.roleOption, active && styles.roleOptionActive]}
      accessibilityRole="radio"
      accessibilityState={{ selected: active }}
    >
      <View style={[styles.roleIcon, active && styles.roleIconActive]}>
        <Ionicons name={icon} size={22} color={active ? COLORS.primary : COLORS.textMuted} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[styles.roleTitle, active && styles.roleTitleActive]}>{title}</Text>
        <Text style={styles.roleCaption}>{caption}</Text>
      </View>
      <View style={[styles.radio, active && styles.radioActive]}>
        {active ? <View style={styles.radioDot} /> : null}
      </View>
    </Pressable>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.factRow}>
      <Text style={styles.factLabel}>{label}</Text>
      <Text style={styles.factValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xxl,
    paddingHorizontal: SPACING.screenX,
  },
  scrollMobile: {
    justifyContent: 'flex-start',
    paddingTop: SPACING.xl,
  },
  wrap: {
    width: '100%',
    maxWidth: 720,
    gap: SPACING.base + 4,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  brandName: {
    ...withFont({ fontSize: 26, fontWeight: '800', lineHeight: 32, letterSpacing: -0.5 }),
    color: COLORS.textPrimary,
  },
  brandSub: {
    ...withFont({ fontSize: 14, fontWeight: '600', lineHeight: 19 }),
    color: COLORS.textMuted,
  },
  formHeader: {
    gap: 6,
  },
  eyebrow: {
    ...withFont({ fontSize: 12, fontWeight: '800', lineHeight: 16, letterSpacing: 1.2 }),
    color: COLORS.primary,
  },
  title: {
    ...withFont({ fontSize: 32, fontWeight: '800', lineHeight: 40, letterSpacing: -0.8 }),
    color: COLORS.textPrimary,
  },
  subtitle: {
    ...withFont({ fontSize: 17, fontWeight: '400', lineHeight: 25 }),
    color: COLORS.textSecondary,
    maxWidth: 620,
  },
  section: {
    gap: SPACING.sm,
  },
  sectionLabel: {
    ...withFont({ fontSize: 15, fontWeight: '700', lineHeight: 20 }),
    color: COLORS.textSecondary,
  },
  roleSegment: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
  },
  roleOption: {
    flex: 1,
    minWidth: 260,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.base,
    borderRadius: RADII.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  roleOptionActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  roleIcon: {
    width: 44,
    height: 44,
    borderRadius: RADII.md,
    backgroundColor: '#eef2f8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleIconActive: {
    backgroundColor: COLORS.surface,
  },
  roleTitle: {
    ...withFont({ fontSize: 17, fontWeight: '700', lineHeight: 22 }),
    color: COLORS.textPrimary,
  },
  roleTitleActive: {
    color: COLORS.primary,
  },
  roleCaption: {
    ...withFont({ fontSize: 14, fontWeight: '500', lineHeight: 19 }),
    color: COLORS.textMuted,
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: {
    borderColor: COLORS.primary,
  },
  radioDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.primary,
  },
  fields: {
    gap: SPACING.md,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADII.md,
    backgroundColor: COLORS.crimsonLight,
  },
  errorText: {
    ...withFont({ fontSize: 15, fontWeight: '600', lineHeight: 21 }),
    color: COLORS.crimson,
    flex: 1,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  footerPrompt: {
    ...withFont({ fontSize: 15, fontWeight: '500', lineHeight: 20 }),
    color: COLORS.textMuted,
  },
  footerLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 44,
    paddingHorizontal: 8,
  },
  footerLinkText: {
    ...withFont({ fontSize: 16, fontWeight: '800', lineHeight: 21 }),
    color: COLORS.primary,
  },
  successScroll: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.screenX,
    paddingVertical: SPACING.xxl,
  },
  successCard: {
    width: '100%',
    maxWidth: 620,
    alignItems: 'center',
    gap: SPACING.sm,
    padding: SPACING.cardPad + 8,
    borderRadius: RADII.hero,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  successIcon: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.sm,
  },
  successEyebrow: {
    ...withFont({ fontSize: 12, fontWeight: '800', lineHeight: 16, letterSpacing: 1.1 }),
    color: COLORS.primary,
    marginTop: SPACING.sm,
  },
  successTitle: {
    ...withFont({ fontSize: 28, fontWeight: '800', lineHeight: 36, letterSpacing: -0.5 }),
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  successText: {
    ...withFont(TYPOGRAPHY.body),
    color: COLORS.textMuted,
    textAlign: 'center',
    maxWidth: 480,
  },
  successFacts: {
    width: '100%',
    marginTop: SPACING.md,
    padding: SPACING.base,
    borderRadius: RADII.md,
    backgroundColor: '#f8fafd',
    gap: 2,
  },
  factRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.md,
    paddingVertical: 6,
  },
  factLabel: {
    ...withFont({ fontSize: 15, fontWeight: '500', lineHeight: 20 }),
    color: COLORS.textMuted,
  },
  factValue: {
    ...withFont({ fontSize: 16, fontWeight: '700', lineHeight: 21 }),
    color: COLORS.textPrimary,
    textAlign: 'right',
    flexShrink: 1,
  },
  successActions: {
    width: '100%',
    gap: SPACING.sm,
    marginTop: SPACING.sm,
  },
});
