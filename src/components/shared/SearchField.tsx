import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { COLORS, RADII, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';

interface SearchFieldProps {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  style?: ViewStyle;
  onSubmit?: () => void;
}

export function SearchField({ value, onChangeText, placeholder = 'Search', style, onSubmit }: SearchFieldProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.wrap, focused && styles.focused, style]}>
      <Ionicons name="search" size={19} color={COLORS.textMuted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.textMuted}
        style={styles.input}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onSubmitEditing={onSubmit}
        returnKeyType="search"
        autoCapitalize="none"
      />
      {value ? (
        <Pressable onPress={() => onChangeText('')} accessibilityLabel="Clear search" style={styles.clear}>
          <Ionicons name="close-circle" size={19} color={COLORS.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    height: 48,
    paddingHorizontal: 14,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    minWidth: 220,
  },
  focused: {
    borderColor: COLORS.primary,
  },
  input: {
    ...withFont(TYPOGRAPHY.body),
    flex: 1,
    minWidth: 0,
    height: '100%',
    color: COLORS.textPrimary,
    outlineStyle: 'none' as never,
  },
  clear: {
    padding: 4,
    marginRight: -4,
  },
});
