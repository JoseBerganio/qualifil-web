import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { COLORS, RADII, SHADOWS, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';
import { Button, ButtonVariant } from './Button';
import { TextField } from './Field';

interface ConfirmActionDialogProps {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ButtonVariant;
  icon?: keyof typeof Ionicons.glyphMap;
  requireRemark?: boolean;
  remarkLabel?: string;
  remarkPlaceholder?: string;
  loading?: boolean;
  children?: React.ReactNode;
  onCancel: () => void;
  onConfirm: (remark: string) => void;
  style?: ViewStyle;
}

export function ConfirmActionDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'primary',
  icon = 'alert-circle-outline',
  requireRemark,
  remarkLabel = 'Remark',
  remarkPlaceholder = 'Explain the reason for this decision…',
  loading,
  children,
  onCancel,
  onConfirm,
  style,
}: ConfirmActionDialogProps) {
  const [remark, setRemark] = useState('');
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (visible) {
      setRemark('');
      setTouched(false);
    }
  }, [visible]);

  const invalid = requireRemark && !remark.trim();

  const tone =
    variant === 'danger' || variant === 'dangerSoft'
      ? { bg: COLORS.crimsonLight, fg: COLORS.crimson }
      : variant === 'gold'
        ? { bg: COLORS.goldLight, fg: COLORS.goldDark }
        : variant === 'success'
          ? { bg: COLORS.successLight, fg: COLORS.success }
          : { bg: COLORS.primaryLight, fg: COLORS.primary };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.backdrop} onPress={onCancel}>
        <Pressable style={[styles.dialog, style]} onPress={(event) => event.stopPropagation()}>
          <View style={[styles.iconWrap, { backgroundColor: tone.bg }]}>
            <Ionicons name={icon} size={25} color={tone.fg} />
          </View>
          <Text style={styles.title}>{title}</Text>
          {message ? <Text style={styles.message}>{message}</Text> : null}
          {children}
          {requireRemark ? (
            <TextField
              label={remarkLabel}
              required
              value={remark}
              onChangeText={(value) => {
                setRemark(value);
                setTouched(true);
              }}
              placeholder={remarkPlaceholder}
              multiline
              numberOfLines={3}
              error={touched && invalid ? 'A remark is required to continue.' : undefined}
            />
          ) : null}
          <View style={styles.actions}>
            <Button label={cancelLabel} onPress={onCancel} variant="ghost" style={{ flex: 1 }} disabled={loading} />
            <Button
              label={confirmLabel}
              onPress={() => {
                if (invalid) {
                  setTouched(true);
                  return;
                }
                onConfirm(remark.trim());
              }}
              variant={variant}
              loading={loading}
              style={{ flex: 1 }}
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: COLORS.backdrop,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.screenX,
  },
  dialog: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.hero,
    padding: SPACING.cardPad + 4,
    gap: SPACING.md,
    ...SHADOWS.modal,
  },
  iconWrap: {
    width: 46,
    height: 46,
    borderRadius: RADII.base,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...withFont(TYPOGRAPHY.sectionTitle),
    fontSize: 22,
    lineHeight: 28,
  },
  message: {
    ...withFont(TYPOGRAPHY.body),
    color: COLORS.textSecondary,
    marginTop: -4,
  },
  actions: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
});
