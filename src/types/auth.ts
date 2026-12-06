export type StaffRole = 'ADMIN' | 'BARANGAY' | 'LGU';

export interface StaffUser {
  id: string;
  email: string;
  full_name: string;
  role: StaffRole;
  position: string;
  barangay_id: string | null;
  barangay_name: string | null;
  lgu_id: string | null;
  lgu_name: string | null;
  lgu_short_name: string | null;
  scope_label: string;
}

export interface SessionState {
  token: string;
  user: StaffUser;
}

export interface StaffAccount extends StaffUser {
  is_active: boolean;
  created_at: string;
}

export interface StaffRequest {
  id: string;
  full_name: string;
  email: string;
  requested_role: Exclude<StaffRole, 'ADMIN'>;
  position: string;
  barangay_id: string | null;
  lgu_id: string | null;
  barangay_name?: string | null;
  lgu_name?: string | null;
  note?: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  created_at: string;
  reviewed_at?: string | null;
  reviewed_by?: string | null;
  review_remark?: string | null;
}
