import { Ionicons } from '@expo/vector-icons';

import type { StaffRole } from '../../types/auth';

export interface NavItem {
  key: string;
  label: string;
  shortLabel: string;
  path: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconActive: keyof typeof Ionicons.glyphMap;
  badgeKey?: string;
}

export const BARANGAY_NAV: NavItem[] = [
  { key: 'dashboard', label: 'Overview', shortLabel: 'Overview', path: '/brgy/dashboard', icon: 'grid-outline', iconActive: 'grid' },
  {
    key: 'residents',
    label: 'Residency',
    shortLabel: 'Residency',
    path: '/brgy/residents',
    icon: 'people-outline',
    iconActive: 'people',
    badgeKey: 'pending_residency',
  },
  {
    key: 'applications',
    label: 'Applications',
    shortLabel: 'Applications',
    path: '/brgy/applications',
    icon: 'document-text-outline',
    iconActive: 'document-text',
    badgeKey: 'pending_applications',
  },
  {
    key: 'assist',
    label: 'Walk-In Assist',
    shortLabel: 'Walk-In',
    path: '/brgy/assist',
    icon: 'add-circle-outline',
    iconActive: 'add-circle',
  },
];

export const LGU_NAV: NavItem[] = [
  { key: 'dashboard', label: 'Overview', shortLabel: 'Overview', path: '/lgu/dashboard', icon: 'grid-outline', iconActive: 'grid' },
  {
    key: 'programs',
    label: 'Programs',
    shortLabel: 'Programs',
    path: '/lgu/programs',
    icon: 'albums-outline',
    iconActive: 'albums',
  },
  {
    key: 'applicants',
    label: 'Applicants',
    shortLabel: 'Applicants',
    path: '/lgu/applicants',
    icon: 'people-outline',
    iconActive: 'people',
    badgeKey: 'awaiting_review',
  },
  {
    key: 'distributions',
    label: 'Distributions',
    shortLabel: 'Payouts',
    path: '/lgu/distributions',
    icon: 'cash-outline',
    iconActive: 'cash',
    badgeKey: 'selected',
  },
  {
    key: 'audit',
    label: 'Audit Log',
    shortLabel: 'Audit',
    path: '/lgu/audit',
    icon: 'shield-checkmark-outline',
    iconActive: 'shield-checkmark',
  },
];

export function navForRole(role: StaffRole): NavItem[] {
  return role === 'BARANGAY' ? BARANGAY_NAV : LGU_NAV;
}

export function isNavActive(item: NavItem, path: string): boolean {
  if (path === item.path) return true;
  if (item.key === 'residents') return path.startsWith('/brgy/residents');
  if (item.key === 'applications') return path.startsWith('/brgy/applications');
  if (item.key === 'programs') return path.startsWith('/lgu/programs');
  if (item.key === 'applicants') return path.startsWith('/lgu/applicants');
  return false;
}
