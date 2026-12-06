import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { COLORS, RADII, SHADOWS, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';

interface BaseFieldProps {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  style?: ViewStyle;
}

export function TextField({
  label,
  hint,
  error,
  required,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  keyboardType,
  autoCapitalize = 'sentences',
  multiline,
  numberOfLines,
  editable = true,
  icon,
  style,
}: BaseFieldProps & {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address' | 'numeric' | 'phone-pad';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  multiline?: boolean;
  numberOfLines?: number;
  editable?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.field, style]}>
      {label ? (
        <Text style={styles.label}>
          {label}
          {required ? <Text style={styles.required}> *</Text> : null}
        </Text>
      ) : null}
      <View
        style={[
          styles.inputWrap,
          multiline && styles.inputWrapMultiline,
          focused && styles.inputFocused,
          !!error && styles.inputError,
          !editable && styles.inputDisabled,
        ]}
      >
        {icon ? <Ionicons name={icon} size={19} color={COLORS.textMuted} style={styles.inputIcon} /> : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={COLORS.textMuted}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          multiline={multiline}
          numberOfLines={numberOfLines}
          editable={editable}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[styles.input, multiline && styles.inputMultiline]}
        />
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

export interface SelectOption {
  value: string;
  label: string;
  hint?: string;
}

export function SelectField({
  label,
  hint,
  error,
  required,
  value,
  options,
  onChange,
  placeholder = 'Select an option',
  style,
  disabled,
}: BaseFieldProps & {
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);
  return (
    <View style={[styles.field, style]}>
      {label ? (
        <Text style={styles.label}>
          {label}
          {required ? <Text style={styles.required}> *</Text> : null}
        </Text>
      ) : null}
      <Pressable
        onPress={disabled ? undefined : () => setOpen(true)}
        style={[styles.inputWrap, !!error && styles.inputError, disabled && styles.inputDisabled]}
        accessibilityRole="button"
      >
        <Text style={[styles.selectText, !selected && styles.placeholder]} numberOfLines={1}>
          {selected ? selected.label : placeholder}
        </Text>
        <Ionicons name="chevron-down" size={18} color={COLORS.textMuted} />
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : hint ? <Text style={styles.hint}>{hint}</Text> : null}
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={(event) => event.stopPropagation()}>
            <Text style={styles.sheetTitle}>{label ?? 'Select an option'}</Text>
            <ScrollView style={{ maxHeight: 380 }}>
              {options.map((option) => {
                const active = option.value === value;
                return (
                  <Pressable
                    key={option.value}
                    onPress={() => {
                      onChange(option.value);
                      setOpen(false);
                    }}
                    style={[styles.option, active && styles.optionActive]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.optionLabel, active && styles.optionLabelActive]}>{option.label}</Text>
                      {option.hint ? <Text style={styles.optionHint}>{option.hint}</Text> : null}
                    </View>
                    {active ? <Ionicons name="checkmark" size={18} color={COLORS.primary} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

export function Checkbox({
  checked,
  onToggle,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onToggle: () => void;
  label?: string;
  description?: string;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={disabled ? undefined : onToggle}
      style={styles.checkboxRow}
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled: !!disabled }}
    >
      <View style={[styles.checkbox, checked && styles.checkboxChecked, disabled && { opacity: 0.4 }]}>
        {checked ? <Ionicons name="checkmark" size={14} color={COLORS.white} /> : null}
      </View>
      {label || description ? (
        <View style={{ flex: 1 }}>
          {label ? <Text style={styles.checkboxLabel}>{label}</Text> : null}
          {description ? <Text style={styles.hint}>{description}</Text> : null}
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: 6,
  },
  label: {
    ...withFont({ fontSize: 15, fontWeight: '700', lineHeight: 20 }),
    color: COLORS.textSecondary,
  },
  required: {
    color: COLORS.crimson,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 50,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 14,
    gap: SPACING.sm,
  },
  inputWrapMultiline: {
    alignItems: 'flex-start',
    paddingVertical: 10,
  },
  inputFocused: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
  },
  inputError: {
    borderColor: COLORS.crimson,
  },
  inputDisabled: {
    backgroundColor: '#f3f6fb',
  },
  inputIcon: {
    marginTop: 1,
  },
  input: {
    ...withFont({ fontSize: 16, fontWeight: '400', lineHeight: 22 }),
    flex: 1,
    minWidth: 0,
    minHeight: 46,
    color: COLORS.textPrimary,
    outlineStyle: 'none' as never,
  },
  inputMultiline: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  selectText: {
    ...withFont({ fontSize: 16, fontWeight: '400', lineHeight: 22 }),
    flex: 1,
    color: COLORS.textPrimary,
  },
  placeholder: {
    color: COLORS.textMuted,
  },
  hint: {
    ...withFont({ fontSize: 14, fontWeight: '500', lineHeight: 19 }),
    color: COLORS.textMuted,
  },
  error: {
    ...withFont({ fontSize: 14, fontWeight: '500', lineHeight: 19 }),
    color: COLORS.crimson,
  },
  backdrop: {
    flex: 1,
    backgroundColor: COLORS.backdrop,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.screenX,
  },
  sheet: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.hero,
    padding: SPACING.cardPad,
    gap: SPACING.sm,
    ...SHADOWS.modal,
  },
  sheetTitle: {
    ...withFont(TYPOGRAPHY.sectionTitle),
    marginBottom: 4,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    minHeight: 48,
    paddingHorizontal: SPACING.md,
    borderRadius: RADII.md,
  },
  optionActive: {
    backgroundColor: COLORS.primaryLight,
  },
  optionLabel: {
    ...withFont(TYPOGRAPHY.body),
    color: COLORS.textPrimary,
  },
  optionLabelActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  optionHint: {
    ...withFont(TYPOGRAPHY.caption),
    color: COLORS.textMuted,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    minHeight: 44,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  checkboxChecked: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  checkboxLabel: {
    ...withFont(TYPOGRAPHY.bodyStrong),
  },
});
