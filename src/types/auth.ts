export type StaffRole = 'BARANGAY' | 'LGU';

export interface StaffUser {
  id: string;
  email: string;
  full_name: string;
  role: StaffRole;
  position: string;
  barangay_id: string | null;
  barangay_name: string | null;
  lgu_id: string;
  lgu_name: string;
  lgu_short_name: string | null;
  scope_label: string;
}

export interface SessionState {
  token: string;
  user: StaffUser;
}
