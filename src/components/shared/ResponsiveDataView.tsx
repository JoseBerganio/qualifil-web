import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';

import { useBreakpoint } from '../../hooks/useBreakpoint';
import { COLORS, RADII, SPACING, TYPOGRAPHY, withFont } from '../../theme/tokens';
import { EmptyState } from './EmptyState';

export interface Column<T> {
  key: string;
  label: string;
  flex?: number;
  minWidth?: number;
  align?: 'left' | 'right' | 'center';
  render: (row: T) => React.ReactNode;
}

interface ResponsiveDataViewProps<T> {
  columns: Column<T>[];
  rows: T[];
  keyExtractor: (row: T) => string;
  renderCard: (row: T) => React.ReactNode;
  onRowPress?: (row: T) => void;
  emptyTitle?: string;
  emptyMessage?: string;
  emptyIcon?: any;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  style?: ViewStyle;
}

export function ResponsiveDataView<T>({
  columns,
  rows,
  keyExtractor,
  renderCard,
  onRowPress,
  emptyTitle = 'Nothing here yet',
  emptyMessage,
  emptyIcon,
  emptyActionLabel,
  onEmptyAction,
  style,
}: ResponsiveDataViewProps<T>) {
  const { isDesktop } = useBreakpoint();

  if (!rows.length) {
    return (
      <EmptyState
        title={emptyTitle}
        message={emptyMessage}
        icon={emptyIcon}
        actionLabel={emptyActionLabel}
        onAction={onEmptyAction}
      />
    );
  }

  // Tables only on desktop. Tablet and mobile share the stacked action cards so no
  // column is ever clipped at narrower widths.
  if (!isDesktop) {
    return <View style={[styles.cardList, style]}>{rows.map((row) => <React.Fragment key={keyExtractor(row)}>{renderCard(row)}</React.Fragment>)}</View>;
  }

  return (
    <View style={[styles.table, style]}>
      <View style={styles.headerRow}>
        {columns.map((column) => (
          <View
            key={column.key}
            style={[
              styles.headerCell,
              { flex: column.flex ?? 1, minWidth: column.minWidth, alignItems: alignToFlex(column.align) },
            ]}
          >
            <Text style={styles.headerText} numberOfLines={1}>
              {column.label.toUpperCase()}
            </Text>
          </View>
        ))}
      </View>
      {rows.map((row, index) => (
        <Row key={keyExtractor(row)} row={row} columns={columns} onPress={onRowPress} last={index === rows.length - 1} />
      ))}
    </View>
  );
}

function Row<T>({
  row,
  columns,
  onPress,
  last,
}: {
  row: T;
  columns: Column<T>[];
  onPress?: (row: T) => void;
  last: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const Container: any = onPress ? Pressable : View;
  return (
    <Container
      onPress={onPress ? () => onPress(row) : undefined}
      onHoverIn={onPress ? () => setHovered(true) : undefined}
      onHoverOut={onPress ? () => setHovered(false) : undefined}
      style={[
        styles.row,
        !last && styles.rowBorder,
        hovered && styles.rowHover,
        onPress && { cursor: 'pointer' },
      ]}
    >
      {columns.map((column) => (
        <View
          key={column.key}
          style={[
            styles.cell,
            { flex: column.flex ?? 1, minWidth: column.minWidth, alignItems: alignToFlex(column.align) },
          ]}
        >
          {column.render(row)}
        </View>
      ))}
    </Container>
  );
}

function alignToFlex(align?: 'left' | 'right' | 'center') {
  if (align === 'right') return 'flex-end';
  if (align === 'center') return 'center';
  return 'flex-start';
}

const styles = StyleSheet.create({
  table: {
    width: '100%',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.cardPad,
    paddingVertical: 10,
    backgroundColor: COLORS.surfaceAlt,
    borderTopLeftRadius: RADII.md,
    borderTopRightRadius: RADII.md,
  },
  headerCell: {
    justifyContent: 'center',
    minWidth: 0,
    overflow: 'hidden',
  },
  headerText: {
    ...withFont(TYPOGRAPHY.eyebrow),
    color: COLORS.textMuted,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.cardPad,
    paddingVertical: 14,
    minHeight: 64,
    backgroundColor: COLORS.surface,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  rowHover: {
    backgroundColor: '#f8faff',
  },
  cell: {
    justifyContent: 'center',
    minWidth: 0,
    overflow: 'hidden',
  },
  cardList: {
    gap: SPACING.md,
  },
});
