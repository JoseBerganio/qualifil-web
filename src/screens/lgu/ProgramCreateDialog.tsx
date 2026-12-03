import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '../../components/shared/Button';
import { SelectField, TextField } from '../../components/shared/Field';
import { COLORS, RADII, SHADOWS, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';

interface ProgramCreateDialogProps {
  visible: boolean;
  loading?: boolean;
  onCancel: () => void;
  onSubmit: (payload: {
    title: string;
    category: string;
    description: string;
    aid_amount: number;
    slots: number;
    deadline: string;
  }) => void;
}

const CATEGORIES = [
  'Financial Assistance',
  'Food Assistance',
  'Medical Assistance',
  'Educational Assistance',
  'Emergency Relief',
  'Livelihood Support',
  'Senior Citizen Support',
  'General Assistance',
];

export function ProgramCreateDialog({ visible, loading, onCancel, onSubmit }: ProgramCreateDialogProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [aidAmount, setAidAmount] = useState('5000');
  const [slots, setSlots] = useState('50');
  const [deadline, setDeadline] = useState('');
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (visible) {
      setTitle('');
      setCategory(CATEGORIES[0]);
      setDescription('');
      setAidAmount('5000');
      setSlots('50');
      setDeadline('');
      setTouched(false);
    }
  }, [visible]);

  const invalid = !title.trim();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.backdrop} onPress={onCancel}>
        <Pressable style={styles.dialog} onPress={(event) => event.stopPropagation()}>
          <View style={styles.header}>
            <View style={styles.iconWrap}>
              <Ionicons name="add-circle-outline" size={22} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>New program</Text>
              <Text style={styles.subtitle}>Start with the essentials — you can add rules and documents next.</Text>
            </View>
            <Pressable onPress={onCancel} style={styles.close} accessibilityLabel="Close">
              <Ionicons name="close" size={19} color={COLORS.textSecondary} />
            </Pressable>
          </View>

          <ScrollView style={{ maxHeight: 460 }} contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            <TextField
              label="Program title"
              required
              value={title}
              onChangeText={(value) => {
                setTitle(value);
                setTouched(true);
              }}
              placeholder="e.g. 2026 Senior Citizen Financial Assistance"
              error={touched && invalid ? 'A program title is required.' : undefined}
            />
            <SelectField
              label="Category"
              value={category}
              onChange={setCategory}
              options={CATEGORIES.map((item) => ({ value: item, label: item }))}
            />
            <TextField
              label="Description"
              value={description}
              onChangeText={setDescription}
              placeholder="Short summary shown to residents and barangay staff"
              multiline
              numberOfLines={3}
            />
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <TextField
                  label="Aid amount (₱)"
                  value={aidAmount}
                  onChangeText={setAidAmount}
                  keyboardType="numeric"
                  placeholder="5000"
                />
              </View>
              <View style={{ flex: 1 }}>
                <TextField
                  label="Beneficiary slots"
                  value={slots}
                  onChangeText={setSlots}
                  keyboardType="numeric"
                  placeholder="50"
                />
              </View>
            </View>
            <TextField
              label="Deadline"
              value={deadline}
              onChangeText={setDeadline}
              placeholder="YYYY-MM-DD (optional)"
              hint="Leave blank if the program has no closing date."
            />
          </ScrollView>

          <View style={styles.footer}>
            <Button label="Cancel" variant="ghost" onPress={onCancel} style={{ flex: 1 }} disabled={loading} />
            <Button
              label="Create draft"
              icon="arrow-forward"
              onPress={() => {
                if (invalid) {
                  setTouched(true);
                  return;
                }
                onSubmit({
                  title: title.trim(),
                  category,
                  description: description.trim(),
                  aid_amount: Number(aidAmount) || 0,
                  slots: Number(slots) || 0,
                  deadline: deadline.trim(),
                });
              }}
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
    maxWidth: 560,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.hero,
    padding: SPACING.cardPad,
    gap: SPACING.base,
    ...SHADOWS.modal,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...withFont(TYPOGRAPHY.sectionTitle),
  },
  subtitle: {
    ...withFont(TYPOGRAPHY.caption),
    color: COLORS.textMuted,
  },
  close: {
    width: 34,
    height: 34,
    borderRadius: RADII.pill,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    gap: SPACING.md,
    paddingBottom: SPACING.xs,
  },
  row: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  footer: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
});
