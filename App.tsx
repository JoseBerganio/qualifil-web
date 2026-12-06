import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';

import { Button } from './src/components/shared/Button';
import { Card } from './src/components/shared/Card';
import { ResponsiveShell } from './src/components/shell/ResponsiveShell';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { ToastProvider } from './src/context/ToastContext';
import { useRouter, matchRoute, RouterProvider } from './src/lib/router';
import { COLORS, RADII, SPACING, TYPOGRAPHY, withFont } from './src/theme/tokens';
import type { StaffRole } from './src/types/auth';

import { AdminDashboardScreen } from './src/screens/admin/AdminDashboardScreen';
import { AdminPersonnelScreen } from './src/screens/admin/AdminPersonnelScreen';
import { AdminSettingsScreen } from './src/screens/admin/AdminSettingsScreen';
import { BrgyApplicationReviewScreen } from './src/screens/barangay/BrgyApplicationReviewScreen';
import { BrgyApplicationsScreen } from './src/screens/barangay/BrgyApplicationsScreen';
import { BrgyDashboardScreen } from './src/screens/barangay/BrgyDashboardScreen';
import { BrgyResidentDetailScreen } from './src/screens/barangay/BrgyResidentDetailScreen';
import { BrgyResidentsScreen } from './src/screens/barangay/BrgyResidentsScreen';
import { BrgyWalkInAssistScreen } from './src/screens/barangay/BrgyWalkInAssistScreen';
import { LguApplicantEvalScreen } from './src/screens/lgu/LguApplicantEvalScreen';
import { LguApplicantsScreen } from './src/screens/lgu/LguApplicantsScreen';
import { LguAuditLogScreen } from './src/screens/lgu/LguAuditLogScreen';
import { LguDashboardScreen } from './src/screens/lgu/LguDashboardScreen';
import { LguDistributionsScreen } from './src/screens/lgu/LguDistributionsScreen';
import { LguProgramEditorScreen } from './src/screens/lgu/LguProgramEditorScreen';
import { LguProgramsScreen } from './src/screens/lgu/LguProgramsScreen';
import { SignUpScreen } from './src/screens/shared/SignUpScreen';
import { StaffLoginScreen } from './src/screens/shared/StaffLoginScreen';
import { UnauthorizedScreen } from './src/screens/shared/UnauthorizedScreen';

const HOME_BY_ROLE: Record<StaffRole, string> = {
  ADMIN: '/admin/dashboard',
  BARANGAY: '/brgy/dashboard',
  LGU: '/lgu/dashboard',
};

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <RouterProvider>
        <AuthProvider>
          <ToastProvider>
            <Root />
          </ToastProvider>
        </AuthProvider>
      </RouterProvider>
    </SafeAreaProvider>
  );
}

function Root() {
  const { user, booting } = useAuth();
  const { path, navigate } = useRouter();

  useEffect(() => {
    if (booting) return;
    if (!user) {
      if (path !== '/login' && path !== '/signup' && path !== '/403') navigate('/login', { replace: true });
      return;
    }
    if (path === '/' || path === '' || path === '/login' || path === '/signup') {
      navigate(HOME_BY_ROLE[user.role], { replace: true });
    }
  }, [booting, user, path, navigate]);

  if (booting) {
    return (
      <View style={styles.loadingRoot}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Restoring your workspace…</Text>
      </View>
    );
  }

  if (!user) {
    if (path === '/403') return <UnauthorizedScreen />;
    if (path === '/signup') return <SignUpScreen />;
    return <StaffLoginScreen />;
  }

  const onBrgyRoute = path.startsWith('/brgy');
  const onLguRoute = path.startsWith('/lgu');
  const onAdminRoute = path.startsWith('/admin');
  const roleMismatch =
    (onBrgyRoute && user.role !== 'BARANGAY') ||
    (onLguRoute && user.role !== 'LGU') ||
    (onAdminRoute && user.role !== 'ADMIN');

  if (roleMismatch || path === '/403') {
    return <UnauthorizedScreen />;
  }

  if (!onBrgyRoute && !onLguRoute && !onAdminRoute) {
    if (path === '/' || path === '' || path === '/login' || path === '/signup') {
      return (
        <View style={styles.loadingRoot}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      );
    }
    return <NotFoundScreen />;
  }

  return (
    <ResponsiveShell path={path}>
      <ScreenRouter path={path} />
    </ResponsiveShell>
  );
}

function ScreenRouter({ path }: { path: string }) {
  const residentMatch = matchRoute('/brgy/residents/:id', path);
  if (residentMatch) return <BrgyResidentDetailScreen residentId={residentMatch.id} />;

  const applicationMatch = matchRoute('/brgy/applications/:id', path);
  if (applicationMatch) return <BrgyApplicationReviewScreen applicationId={applicationMatch.id} />;

  const programMatch = matchRoute('/lgu/programs/:id/edit', path);
  if (programMatch) return <LguProgramEditorScreen programId={programMatch.id} />;

  const applicantMatch = matchRoute('/lgu/applicants/:id', path);
  if (applicantMatch) return <LguApplicantEvalScreen applicationId={applicantMatch.id} />;

  switch (path) {
    case '/brgy/dashboard':
      return <BrgyDashboardScreen />;
    case '/brgy/residents':
      return <BrgyResidentsScreen />;
    case '/brgy/applications':
      return <BrgyApplicationsScreen />;
    case '/brgy/assist':
      return <BrgyWalkInAssistScreen />;
    case '/lgu/dashboard':
      return <LguDashboardScreen />;
    case '/lgu/programs':
      return <LguProgramsScreen />;
    case '/lgu/applicants':
      return <LguApplicantsScreen />;
    case '/lgu/distributions':
      return <LguDistributionsScreen />;
    case '/lgu/audit':
      return <LguAuditLogScreen />;
    case '/admin/dashboard':
      return <AdminDashboardScreen />;
    case '/admin/personnel':
      return <AdminPersonnelScreen />;
    case '/admin/settings':
      return <AdminSettingsScreen />;
    default:
      return <NotFoundScreen />;
  }
}

function NotFoundScreen() {
  const { user } = useAuth();
  const { navigate } = useRouter();
  const home = user ? HOME_BY_ROLE[user.role] : '/login';

  return (
    <View style={styles.notFoundRoot}>
      <Card style={styles.notFoundCard}>
        <View style={styles.notFoundIcon}>
          <Ionicons name="compass-outline" size={26} color={COLORS.primary} />
        </View>
        <Text style={styles.notFoundTitle}>Page not found</Text>
        <Text style={styles.notFoundText}>
          This workspace route does not exist. Head back to your dashboard to continue.
        </Text>
        <Button label="Go to dashboard" icon="arrow-forward" onPress={() => navigate(home)} />
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  loadingRoot: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.md,
  },
  loadingText: {
    ...withFont(TYPOGRAPHY.caption),
    color: COLORS.textMuted,
  },
  notFoundRoot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xxl,
  },
  notFoundCard: {
    width: '100%',
    maxWidth: 460,
    alignItems: 'center',
    gap: SPACING.sm,
  },
  notFoundIcon: {
    width: 56,
    height: 56,
    borderRadius: RADII.base,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.sm,
  },
  notFoundTitle: {
    ...withFont(TYPOGRAPHY.sectionTitle),
    marginTop: SPACING.xs,
  },
  notFoundText: {
    ...withFont(TYPOGRAPHY.body),
    color: COLORS.textMuted,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
});
