import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { COLORS, RADII, SHADOWS, SPACING, TYPOGRAPHY, withFont } from '../theme/tokens';

type ToastTone = 'info' | 'success' | 'error' | 'warning';

interface ToastState {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastValue {
  showToast: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastValue | null>(null);

const TONE: Record<ToastTone, { bg: string; fg: string; icon: keyof typeof Ionicons.glyphMap }> = {
  info: { bg: COLORS.primary, fg: COLORS.white, icon: 'information-circle' },
  success: { bg: '#12803c', fg: COLORS.white, icon: 'checkmark-circle' },
  error: { bg: COLORS.crimson, fg: COLORS.white, icon: 'alert-circle' },
  warning: { bg: COLORS.goldDark, fg: COLORS.white, icon: 'warning' },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string, tone: ToastTone = 'info') => {
    setToast({ id: Date.now(), message, tone });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 4200);
  }, []);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const value = useMemo(() => ({ showToast }), [showToast]);
  const tone = TONE[toast?.tone ?? 'info'];

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast ? (
        <View pointerEvents="none" style={styles.wrap}>
          <View style={[styles.toast, { backgroundColor: tone.bg }]}>
            <Ionicons name={tone.icon} size={20} color={tone.fg} />
            <Text style={[styles.text, { color: tone.fg }]}>{toast.message}</Text>
          </View>
        </View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastValue {
  const value = useContext(ToastContext);
  if (!value) throw new Error('useToast must be used inside ToastProvider');
  return value;
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 28,
    alignItems: 'center',
    zIndex: 90,
    paddingHorizontal: SPACING.screenX,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: RADII.pill,
    maxWidth: 560,
    ...SHADOWS.raised,
  },
  text: {
    ...withFont(TYPOGRAPHY.bodyStrong),
    color: COLORS.white,
    flexShrink: 1,
  },
});
