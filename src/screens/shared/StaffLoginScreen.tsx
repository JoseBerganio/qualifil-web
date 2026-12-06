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
    id: 'admin',
    email: 'admin@qualifil.gov.ph',
    password: 'qualifil123',
    name: 'System Administrator',
    person: 'Eduardo S. Villamor',
    role: 'ADMIN' as const,
    scope: 'System configuration',
    icon: 'settings-outline' as const,
  },
  {
    id: 'brgy-hawaiian',
    email: 'brgy.hawaiian@qualifil.gov.ph',
    password: 'qualifil123',
    name: 'Brgy. Hawaiian Treasurer',
    person: 'Maria Fe D. Salazar',
    role: 'BARANGAY' as const,
    scope: 'Barangay Hawaiian Hall',
    icon: 'business-outline' as const,
  },
  {
    id: 'lgu-cswdo',
    email: 'lgu.cswdo@qualifil.gov.ph',
    password: 'qualifil123',
    name: 'CSWDO Personnel',
    person: 'Jonathan P. Mercado, RSW',
    role: 'LGU' as const,
    scope: 'CSWDO Silay',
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

  const finish = (role: 'ADMIN' | 'BARANGAY' | 'LGU') => {
    navigate(
      role === 'ADMIN' ? '/admin/dashboard' : role === 'BARANGAY' ? '/brgy/dashboard' : '/lgu/dashboard',
      { replace: true },
    );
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
              <LogoCircle size={61} />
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
              <Ionicons name="alert-circle" size={18} color={COLORS.crimson} />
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
              const isAdmin = account.role === 'ADMIN';
              const busy = demoLoading === account.id;
              return (
                <Pressable
                  key={account.id}
                  onPress={() => demoLogin(account)}
                  disabled={!!demoLoading || loading}
                  style={({ pressed }) => [styles.demoCard, pressed && { backgroundColor: '#f8faff' }]}
                >
                  <View
                    style={[
                      styles.demoIcon,
                      isAdmin ? styles.demoIconAdmin : isLgu ? styles.demoIconLgu : styles.demoIconBrgy,
                    ]}
                  >
                    <Ionicons
                      name={account.icon}
                      size={20}
                      color={isAdmin ? COLORS.textSecondary : isLgu ? COLORS.goldDark : COLORS.primary}
                    />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.demoName} numberOfLines={1}>
                      {account.name}
                    </Text>
                    <Text style={styles.demoMeta} numberOfLines={1}>
                      {account.person}
                    </Text>
                    <Text style={styles.demoScope} numberOfLines={1}>
                      {account.scope}
                    </Text>
                  </View>
                  {!isMobile ? (
                    <View
                      style={[
                        styles.roleTag,
                        isAdmin ? styles.roleTagAdmin : isLgu ? styles.roleTagLgu : styles.roleTagBrgy,
                      ]}
                    >
                      <Text
                        style={[
                          styles.roleText,
                          isAdmin
                            ? { color: COLORS.textSecondary }
                            : isLgu
                              ? { color: COLORS.goldDark }
                              : { color: COLORS.primary },
                        ]}
                      >
                        {account.role}
                      </Text>
                    </View>
                  ) : null}
                  {busy ? (
                    <ActivityIndicator size="small" color={COLORS.primary} />
                  ) : (
                    <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
                  )}
                </Pressable>
              );
            })}
          </View>

          <View style={styles.signupRow}>
            <Text style={styles.signupPrompt}>New to Qualifil?</Text>
            <Pressable
              onPress={() => navigate('/signup')}
              style={styles.signupLink}
              accessibilityRole="link"
              accessibilityLabel="Create an account"
            >
              <Text style={styles.signupLinkText}>Create an account</Text>
              <Ionicons name="arrow-forward" size={17} color={COLORS.primary} />
            </Pressable>
          </View>

          <Text style={styles.footnote}>
            Accounts need admin approval before first sign-in.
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
          <LogoCircle size={71} />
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
          <Ionicons name="arrow-forward" size={15} color="rgba(255,255,255,0.6)" />
          <Text style={styles.brandFootText}>Barangays</Text>
          <Ionicons name="arrow-forward" size={15} color="rgba(255,255,255,0.6)" />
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
        <Ionicons name={icon} size={20} color={COLORS.gold} />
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
    ...withFont({ fontSize: 14.5, fontWeight: '800', lineHeight: 18, letterSpacing: 1.4 }),
    color: 'rgba(255,255,255,0.72)',
  },
  brandHeadline: {
    ...withFont({ fontSize: 46, fontWeight: '800', lineHeight: 52, letterSpacing: -1.4 }),
    color: COLORS.white,
    marginTop: -4,
  },
  brandCopy: {
    ...withFont({ fontSize: 18.5, fontWeight: '400', lineHeight: 27 }),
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
    ...withFont({ fontSize: 17.5, fontWeight: '700', lineHeight: 22 }),
    color: COLORS.white,
  },
  featureText: {
    ...withFont({ fontSize: 15.5, fontWeight: '400', lineHeight: 20 }),
    color: 'rgba(255,255,255,0.62)',
  },
  brandFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.xl,
  },
  brandFootText: {
    ...withFont({ fontSize: 14, fontWeight: '800', lineHeight: 17, letterSpacing: 0.9 }),
    color: 'rgba(255,255,255,0.55)',
  },
  formScroll: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.sectionGap,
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
    gap: 14,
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
    ...withFont({ fontSize: 28, fontWeight: '800', lineHeight: 32, letterSpacing: -0.5 }),
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  mobileSub: {
    ...withFont({ fontSize: 16, fontWeight: '500', lineHeight: 20 }),
    color: COLORS.textMuted,
  },
  formHeader: {
    gap: 5,
  },
  eyebrow: {
    ...withFont({ fontSize: 14, fontWeight: '800', lineHeight: 17, letterSpacing: 1.2 }),
    color: COLORS.primary,
  },
  title: {
    ...withFont({ fontSize: 30, fontWeight: '800', lineHeight: 36, letterSpacing: -0.7 }),
    color: COLORS.textPrimary,
  },
  subtitle: {
    ...withFont({ fontSize: 17, fontWeight: '400', lineHeight: 24 }),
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
    ...withFont({ fontSize: 16.5, fontWeight: '600', lineHeight: 21 }),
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
    ...withFont({ fontSize: 14.5, fontWeight: '600', lineHeight: 18 }),
    color: COLORS.textMuted,
  },
  demoList: {
    gap: SPACING.sm,
  },
  demoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: 10,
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
  demoIconAdmin: {
    backgroundColor: '#eef2f8',
  },
  demoName: {
    ...withFont({ fontSize: 17, fontWeight: '700', lineHeight: 20 }),
    color: COLORS.textPrimary,
  },
  demoMeta: {
    ...withFont({ fontSize: 14.5, fontWeight: '600', lineHeight: 17 }),
    color: COLORS.textSecondary,
  },
  demoScope: {
    ...withFont({ fontSize: 13.5, fontWeight: '500', lineHeight: 16 }),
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
  roleTagAdmin: {
    backgroundColor: '#eef2f8',
  },
  roleText: {
    ...withFont({ fontSize: 13.5, fontWeight: '800', lineHeight: 15, letterSpacing: 0.5 }),
  },
  signupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  signupPrompt: {
    ...withFont({ fontSize: 16.5, fontWeight: '500', lineHeight: 21 }),
    color: COLORS.textMuted,
  },
  signupLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 44,
    paddingHorizontal: 8,
  },
  signupLinkText: {
    ...withFont({ fontSize: 17, fontWeight: '800', lineHeight: 22 }),
    color: COLORS.primary,
  },
  footnote: {
    ...withFont({ fontSize: 14.5, fontWeight: '500', lineHeight: 19 }),
    color: COLORS.textMuted,
    textAlign: 'center',
  },
});
