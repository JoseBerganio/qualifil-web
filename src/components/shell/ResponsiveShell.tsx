import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ShellDataProvider } from '../../context/ShellContext';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { COLORS, SPACING } from '../../theme/tokens';
import { DesktopSidebar } from './DesktopSidebar';
import { MobileFloatingNav } from './MobileFloatingNav';
import { MobileTopHeader } from './MobileTopHeader';
import { TopUtilityBar } from './TopUtilityBar';

interface ResponsiveShellProps {
  path: string;
  children: React.ReactNode;
}

export function ResponsiveShell({ path, children }: ResponsiveShellProps) {
  return (
    <ShellDataProvider>
      <ShellInner path={path}>{children}</ShellInner>
    </ShellDataProvider>
  );
}

function ShellInner({ path, children }: ResponsiveShellProps) {
  const { isMobile, isTablet } = useBreakpoint();

  if (isMobile) {
    return (
      <View style={styles.root}>
        <MobileTopHeader />
        <ScrollView
          key={path}
          style={styles.scroll}
          contentContainerStyle={styles.mobileContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
        <MobileFloatingNav path={path} />
      </View>
    );
  }

  return (
    <View style={styles.rowRoot}>
      <DesktopSidebar path={path} compact={isTablet} />
      <View style={styles.main}>
        <TopUtilityBar path={path} />
        <ScrollView
          key={path}
          style={styles.scroll}
          contentContainerStyle={styles.desktopScroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.content, isTablet && styles.contentTablet]}>{children}</View>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  rowRoot: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: COLORS.background,
  },
  main: {
    flex: 1,
    minWidth: 0,
  },
  scroll: {
    flex: 1,
  },
  desktopScroll: {
    paddingVertical: SPACING.xl,
    paddingHorizontal: SPACING.sectionGap,
  },
  content: {
    width: '100%',
    maxWidth: 1360,
    alignSelf: 'center',
    gap: SPACING.sectionGap,
  },
  contentTablet: {
    gap: SPACING.base + 4,
  },
  mobileContent: {
    paddingHorizontal: SPACING.screenX,
    paddingTop: SPACING.base + 4,
    paddingBottom: SPACING.bottomSafe,
    gap: SPACING.base + 4,
  },
});
