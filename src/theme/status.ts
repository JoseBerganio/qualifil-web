import { COLORS } from './tokens';

export type StatusTone = 'blue' | 'green' | 'gold' | 'red' | 'neutral';

export interface StatusStyle {
  label: string;
  bg: string;
  fg: string;
  dot: string;
}

const BLUE: StatusStyle = { label: '', bg: COLORS.primaryLight, fg: COLORS.primary, dot: COLORS.primary };
const GREEN: StatusStyle = { label: '', bg: COLORS.successLight, fg: COLORS.success, dot: COLORS.success };
const GOLD: StatusStyle = { label: '', bg: COLORS.goldLight, fg: COLORS.goldDark, dot: COLORS.gold };
const RED: StatusStyle = { label: '', bg: COLORS.crimsonLight, fg: COLORS.crimson, dot: COLORS.crimson };
const NEUTRAL: StatusStyle = { label: '', bg: '#f1f5f9', fg: COLORS.textSecondary, dot: COLORS.textMuted };

const RAW: Record<string, StatusStyle> = {
  // Residency
  VERIFIED: { ...GREEN, label: 'Verified' },
  PENDING_REVIEW: { ...GOLD, label: 'Pending review' },
  NEEDS_CORRECTION: { ...RED, label: 'Needs correction' },
  REJECTED: { ...RED, label: 'Rejected' },
  DUPLICATE_FLAGGED: { ...RED, label: 'Duplicate flagged' },

  // OCR / documents
  AUTO_CONSISTENT: { ...BLUE, label: 'Auto consistent' },
  FLAGGED_FOR_REVIEW: { ...RED, label: 'Flagged for review' },
  OCR_PROCESSING: { ...BLUE, label: 'OCR processing' },
  NEEDS_REPLACEMENT: { ...RED, label: 'Needs replacement' },
  BRGY_VERIFIED: { ...GREEN, label: 'Barangay verified' },
  LGU_VERIFIED: { ...GREEN, label: 'LGU verified' },
  ESCALATED: { ...GOLD, label: 'Escalated' },

  // Application stages
  SUBMITTED: { ...BLUE, label: 'Submitted' },
  BRGY_CLEARED: { ...GOLD, label: 'Barangay cleared' },
  LGU_SELECTED: { ...GREEN, label: 'LGU selected' },
  DISTRIBUTED: { ...GREEN, label: 'Distributed' },
  CLEARED: { ...GOLD, label: 'Cleared' },
  PENDING: { ...GOLD, label: 'Pending' },

  // Rules
  MET: { ...BLUE, label: 'Met' },
  UNMET: { ...RED, label: 'Unmet' },
  UNKNOWN: { ...GOLD, label: 'Unknown' },
  ELIGIBLE: { ...GREEN, label: 'Eligible' },
  INELIGIBLE: { ...RED, label: 'Ineligible' },
  NEEDS_INFO: { ...GOLD, label: 'Needs info' },

  // Programs & KB
  DRAFT: { ...NEUTRAL, label: 'Draft' },
  PUBLISHED: { ...GREEN, label: 'Published' },
  ARCHIVED: { ...NEUTRAL, label: 'Archived' },
  CURRENT: { ...GREEN, label: 'Current' },
  INDEXING: { ...BLUE, label: 'Indexing' },
  STALE: { ...GOLD, label: 'Stale' },

  // Duplicates
  OPEN: { ...RED, label: 'Open' },
  RESOLVED_DISTINCT: { ...GREEN, label: 'Distinct' },
  RESOLVED_MERGED: { ...NEUTRAL, label: 'Merged' },
  RESOLVED_REJECTED: { ...RED, label: 'Rejected' },
};

export function statusStyle(state?: string | null): StatusStyle {
  if (!state) return { ...NEUTRAL, label: 'Unknown' };
  const key = state.toUpperCase().replace(/[\s-]+/g, '_');
  return RAW[key] ?? { ...NEUTRAL, label: state.replace(/_/g, ' ') };
}

export const RESIDENCY_TABS = [
  { key: 'ALL', label: 'All residents' },
  { key: 'PENDING_REVIEW', label: 'Pending review' },
  { key: 'NEEDS_CORRECTION', label: 'Needs correction' },
  { key: 'VERIFIED', label: 'Verified' },
  { key: 'DUPLICATE_FLAGGED', label: 'Duplicates' },
];

export const APPLICATION_TABS = [
  { key: 'ALL', label: 'All applications' },
  { key: 'SUBMITTED', label: 'Submitted' },
  { key: 'BRGY_CLEARED', label: 'Cleared' },
  { key: 'ESCALATED', label: 'Escalated' },
  { key: 'LGU_SELECTED', label: 'Selected' },
  { key: 'DISTRIBUTED', label: 'Distributed' },
];
