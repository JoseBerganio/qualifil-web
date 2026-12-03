import React, { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '../../components/shared/Button';
import { TextField } from '../../components/shared/Field';
import { LogoCircle } from '../../components/shell/LogoCircle';
import { errorMessage, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { useRouter } from '../../lib/router';
import { COLORS, RADII, SHADOWS, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';

const DEMO_ACCOUNTS = [
  {
    id: 'brgy-cabug',
    email: 'brgy.cabug@qualifil.gov.ph',
    password: 'qualifil123',
    name: 'Brgy. Cabug Staff',
    person: 'Marisol F. Aragon',
    role: 'BARANGAY' as const,
    scope: 'Brgy. Cabug',
    icon: 'business-outline' as const,
  },
  {
    id: 'brgy-jaro',
    email: 'brgy.jaro@qualifil.gov.ph',
    password: 'qualifil123',
    name: 'Brgy. Jaro Proper Staff',
    person: 'Danilo P. Escobar',
    role: 'BARANGAY' as const,
    scope: 'Brgy. Jaro Proper',
    icon: 'business-outline' as const,
  },
  {
    id: 'lgu-cswdo',
    email: 'lgu.cswdo@qualifil.gov.ph',
    password: 'qualifil123',
    name: 'CSWDO LGU Officer',
    person: 'Carmela R. Suarez',
    role: 'LGU' as const,
    scope: 'CSWDO • Iloilo City',
    icon: 'shield-checkmark-outline' as const,
  },
];

export function StaffLoginScreen() {
  const { login } = useAuth();
  const { navigate } = useRouter();
  const { showToast } = useToast();
  const { isMobile } = useBreakpoint();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState<string | null>(null);

  const finish = (role: 'BARANGAY' | 'LGU') => {
    navigate(role === 'BARANGAY' ? '/brgy/dashboard' : '/lgu/dashboard', { replace: true });
  };

  const submit = async () => {
    if (!email.trim() || !password) {
      setError('Enter your work email and password.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const user = await login(email.trim(), password);
      showToast(`Welcome back, ${user.full_name.split(' ')[0]}.`, 'success');
      finish(user.role);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const demoLogin = async (account: (typeof DEMO_ACCOUNTS)[number]) => {
    setDemoLoading(account.id);
    setError(null);
    try {
      const user = await login(account.email, account.password);
      showToast(`Signed in as ${account.name}.`, 'success');
      finish(user.role);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setDemoLoading(null);
    }
  };

  return (
    <View style={styles.root}>
      {!isMobile ? <BrandPanel /> : null}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.formScroll, isMobile && styles.formScrollMobile]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.formWrap, isMobile && styles.formWrapMobile]}>
          {isMobile ? (
            <View style={styles.mobileBrand}>
              <LogoCircle size={58} />
              <Text style={styles.mobileTitle}>Qualifil</Text>
              <Text style={styles.mobileSub}>Barangay & LGU Operations Portal</Text>
            </View>
          ) : null}

          <View style={styles.formHeader}>
            <Text style={styles.eyebrow}>STAFF SIGN IN</Text>
            <Text style={styles.title}>Welcome back</Text>
            <Text style={styles.subtitle}>
              Sign in with your provisioned government account to review residents, documents and program beneficiaries.
            </Text>
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={16} color={COLORS.crimson} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.fields}>
            <TextField
              label="Work email"
              value={email}
              onChangeText={setEmail}
              placeholder="name@qualifil.gov.ph"
              keyboardType="email-address"
              autoCapitalize="none"
              icon="mail-outline"
            />
            <TextField
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="Enter your password"
              secureTextEntry
              icon="lock-closed-outline"
            />
            <Button label="Sign in" onPress={submit} loading={loading} fullWidth size="lg" icon="arrow-forward" />
          </View>

          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or continue with a demo account</Text>
            <View style={styles.dividerLine} />
          </View>

          <View style={styles.demoList}>
            {DEMO_ACCOUNTS.map((account) => {
              const isLgu = account.role === 'LGU';
              const busy = demoLoading === account.id;
              return (
                <Pressable
                  key={account.id}
                  onPress={() => demoLogin(account)}
                  disabled={!!demoLoading || loading}
                  style={({ pressed }) => [styles.demoCard, pressed && { backgroundColor: '#f8faff' }]}
                >
                  <View style={[styles.demoIcon, isLgu ? styles.demoIconLgu : styles.demoIconBrgy]}>
                    <Ionicons name={account.icon} size={18} color={isLgu ? COLORS.goldDark : COLORS.primary} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.demoName}>{account.name}</Text>
                    <Text style={styles.demoMeta} numberOfLines={1}>
                      {account.person} · {account.scope}
                    </Text>
                  </View>
                  <View style={[styles.roleTag, isLgu ? styles.roleTagLgu : styles.roleTagBrgy]}>
                    <Text style={[styles.roleText, isLgu ? { color: COLORS.goldDark } : { color: COLORS.primary }]}>
                      {account.role}
                    </Text>
                  </View>
                  {busy ? (
                    <ActivityIndicator size="small" color={COLORS.primary} />
                  ) : (
                    <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
                  )}
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.footnote}>
            Provisioned staff accounts only. Contact the CSWDO administrator for access.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

function BrandPanel() {
  return (
    <View style={styles.brandPanel}>
      <View style={styles.decorOne} />
      <View style={styles.decorTwo} />
      <View style={styles.brandContent}>
        <View style={styles.logoWrap}>
          <LogoCircle size={68} />
        </View>
        <Text style={styles.brandEyebrow}>QUALIFIL • OPERATIONS PORTAL</Text>
        <Text style={styles.brandHeadline}>Serve with clarity.</Text>
        <Text style={styles.brandCopy}>
          One shared workspace for Barangay staff and LGU officers — residency verification, document review,
          program governance and payout tracking without losing context.
        </Text>

        <View style={styles.featureList}>
          <Feature icon="people-outline" title="Residency verification" text="Approve, correct or reject with a full audit trail." />
          <Feature icon="scan-outline" title="Document & OCR review" text="Compare scans against profiles before clearing a case." />
          <Feature icon="shield-checkmark-outline" title="Programs & payouts" text="Rule-based selection, gated safeguards and recorded distributions." />
        </View>

        <View style={styles.brandFoot}>
          <Text style={styles.brandFootText}>LGU</Text>
          <Ionicons name="arrow-forward" size={12} color="rgba(255,255,255,0.6)" />
          <Text style={styles.brandFootText}>Barangays</Text>
          <Ionicons name="arrow-forward" size={12} color="rgba(255,255,255,0.6)" />
          <Text style={styles.brandFootText}>Residents</Text>
        </View>
      </View>
    </View>
  );
}

function Feature({ icon, title, text }: { icon: keyof typeof Ionicons.glyphMap; title: string; text: string }) {
  return (
    <View style={styles.feature}>
      <View style={styles.featureIcon}>
        <Ionicons name={icon} size={18} color={COLORS.gold} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.featureTitle}>{title}</Text>
        <Text style={styles.featureText}>{text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
  },
  brandPanel: {
    flex: 1.1,
    backgroundColor: COLORS.primary,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  decorOne: {
    position: 'absolute',
    width: 520,
    height: 520,
    borderRadius: 260,
    backgroundColor: 'rgba(255,255,255,0.05)',
    top: -160,
    right: -160,
  },
  decorTwo: {
    position: 'absolute',
    width: 360,
    height: 360,
    borderRadius: 180,
    backgroundColor: 'rgba(248,186,9,0.12)',
    bottom: -120,
    left: -80,
  },
  brandContent: {
    paddingHorizontal: 64,
    paddingVertical: 48,
    maxWidth: 620,
    gap: SPACING.base,
  },
  logoWrap: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.base,
  },
  brandEyebrow: {
    ...withFont({ fontSize: 10.5, fontWeight: '800', lineHeight: 14, letterSpacing: 1.4 }),
    color: 'rgba(255,255,255,0.72)',
  },
  brandHeadline: {
    ...withFont({ fontSize: 44, fontWeight: '800', lineHeight: 50, letterSpacing: -1.4 }),
    color: COLORS.white,
    marginTop: -4,
  },
  brandCopy: {
    ...withFont({ fontSize: 14.5, fontWeight: '400', lineHeight: 23 }),
    color: 'rgba(255,255,255,0.78)',
    maxWidth: 470,
  },
  featureList: {
    gap: SPACING.base,
    marginTop: SPACING.base,
  },
  feature: {
    flexDirection: 'row',
    gap: SPACING.md,
    alignItems: 'flex-start',
  },
  featureIcon: {
    width: 38,
    height: 38,
    borderRadius: RADII.md,
    backgroundColor: 'rgba(248,186,9,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTitle: {
    ...withFont({ fontSize: 13.5, fontWeight: '700', lineHeight: 18 }),
    color: COLORS.white,
  },
  featureText: {
    ...withFont({ fontSize: 11.5, fontWeight: '400', lineHeight: 16 }),
    color: 'rgba(255,255,255,0.62)',
  },
  brandFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.xl,
  },
  brandFootText: {
    ...withFont({ fontSize: 10, fontWeight: '800', lineHeight: 13, letterSpacing: 0.9 }),
    color: 'rgba(255,255,255,0.55)',
  },
  formScroll: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xxl,
  },
  formScrollMobile: {
    padding: SPACING.screenX,
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.xxl,
    justifyContent: 'flex-start',
  },
  formWrap: {
    width: '100%',
    maxWidth: 430,
    gap: SPACING.base + 4,
  },
  formWrapMobile: {
    maxWidth: 480,
    gap: SPACING.base,
  },
  mobileBrand: {
    alignItems: 'center',
    gap: 6,
    marginBottom: SPACING.sm,
  },
  mobileTitle: {
    ...withFont({ fontSize: 24, fontWeight: '800', lineHeight: 30, letterSpacing: -0.5 }),
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  mobileSub: {
    ...withFont({ fontSize: 12, fontWeight: '500', lineHeight: 16 }),
    color: COLORS.textMuted,
  },
  formHeader: {
    gap: 5,
  },
  eyebrow: {
    ...withFont({ fontSize: 10, fontWeight: '800', lineHeight: 13, letterSpacing: 1.2 }),
    color: COLORS.primary,
  },
  title: {
    ...withFont({ fontSize: 28, fontWeight: '800', lineHeight: 34, letterSpacing: -0.7 }),
    color: COLORS.textPrimary,
  },
  subtitle: {
    ...withFont({ fontSize: 13, fontWeight: '400', lineHeight: 20 }),
    color: COLORS.textMuted,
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
    ...withFont({ fontSize: 12.5, fontWeight: '600', lineHeight: 17 }),
    color: COLORS.crimson,
    flex: 1,
  },
  fields: {
    gap: SPACING.md,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.border,
  },
  dividerText: {
    ...withFont({ fontSize: 10.5, fontWeight: '600', lineHeight: 14 }),
    color: COLORS.textMuted,
  },
  demoList: {
    gap: SPACING.sm,
  },
  demoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  demoIcon: {
    width: 38,
    height: 38,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoIconBrgy: {
    backgroundColor: COLORS.primaryLight,
  },
  demoIconLgu: {
    backgroundColor: COLORS.goldLight,
  },
  demoName: {
    ...withFont({ fontSize: 13, fontWeight: '700', lineHeight: 17 }),
    color: COLORS.textPrimary,
  },
  demoMeta: {
    ...withFont({ fontSize: 10.5, fontWeight: '500', lineHeight: 14 }),
    color: COLORS.textMuted,
  },
  roleTag: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: RADII.pill,
  },
  roleTagBrgy: {
    backgroundColor: COLORS.primaryLight,
  },
  roleTagLgu: {
    backgroundColor: COLORS.goldLight,
  },
  roleText: {
    ...withFont({ fontSize: 8.5, fontWeight: '800', lineHeight: 11, letterSpacing: 0.5 }),
  },
  footnote: {
    ...withFont({ fontSize: 10.5, fontWeight: '500', lineHeight: 15 }),
    color: COLORS.textMuted,
    textAlign: 'center',
  },
});
