export type ResidencyStatus = 'PENDING_REVIEW' | 'VERIFIED' | 'NEEDS_CORRECTION' | 'REJECTED';
export type DocumentStatus =
  | 'OCR_PROCESSING'
  | 'AUTO_CONSISTENT'
  | 'FLAGGED_FOR_REVIEW'
  | 'BRGY_VERIFIED'
  | 'NEEDS_REPLACEMENT'
  | 'ESCALATED'
  | 'LGU_VERIFIED'
  | 'REJECTED';
export type ApplicationStage =
  | 'SUBMITTED'
  | 'BRGY_CLEARED'
  | 'ESCALATED'
  | 'LGU_SELECTED'
  | 'DISTRIBUTED'
  | 'REJECTED';
export type ProgramStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type KbStatus = 'STALE' | 'INDEXING' | 'CURRENT';
export type RuleStatus = 'MET' | 'UNMET' | 'UNKNOWN';

export interface Barangay {
  id: string;
  lgu_id: string;
  name: string;
  city: string;
}

export interface DuplicateFlag {
  id: string;
  resident_id: string;
  matched_resident_id: string;
  match_score: number;
  reasons: string[];
  status: string;
  created_at: string;
  resolved_at?: string | null;
  remark?: string | null;
  matched_resident?: Resident | null;
}

export interface Resident {
  id: string;
  barangay_id: string;
  barangay_name?: string;
  first_name: string;
  middle_name?: string | null;
  last_name: string;
  full_name: string;
  sex: string;
  birthdate: string;
  age: number;
  civil_status: string;
  contact_number?: string | null;
  email?: string | null;
  address: string;
  household_size: number;
  monthly_income: number;
  occupation?: string | null;
  residency_status: ResidencyStatus;
  id_document_type?: string | null;
  id_document_number?: string | null;
  submitted_at: string;
  reviewed_at?: string | null;
  review_remark?: string | null;
  duplicate_flag?: DuplicateFlag | null;
}

export interface OcrField {
  key: string;
  value: string;
  match: boolean;
}

export interface ApplicationDocument {
  id: string;
  application_id: string;
  document_type: string;
  label: string;
  file_name: string;
  file_size: string;
  uploaded_at: string;
  status: DocumentStatus;
  ocr_confidence: number;
  ocr_fields: OcrField[];
  review_remark?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
}

export interface ProgramRule {
  id: string;
  program_id?: string;
  field: string;
  operator: string;
  value: string;
  label: string;
  sort_order?: number;
}

export interface ProgramDocumentSlot {
  id: string;
  program_id?: string;
  document_type: string;
  label: string;
  required: boolean;
  sort_order?: number;
}

export interface Program {
  id: string;
  lgu_id: string;
  title: string;
  category: string;
  description: string;
  aid_amount: number;
  slots: number;
  deadline?: string | null;
  status: ProgramStatus;
  kb_status: KbStatus;
  kb_updated_at?: string | null;
  created_at: string;
  updated_at: string;
  rules: ProgramRule[];
  documents: ProgramDocumentSlot[];
  stats: { total_applications: number; selected: number; pending: number };
}

export interface RuleResult {
  id: string;
  field: string;
  operator: string;
  value: string;
  label: string;
  actual: string | number | null;
  status: RuleStatus;
}

export interface MatchSummary {
  met: number;
  unmet: number;
  unknown: number;
  total: number;
  overall: 'ELIGIBLE' | 'INELIGIBLE' | 'NEEDS_INFO';
  label: string;
}

export interface ApplicationSnapshot {
  program: { id: string; title: string; category: string; aid_amount: number };
  resident: Record<string, string | number | null>;
  rules: RuleResult[];
  summary: MatchSummary;
  documents: { document_type: string; file_name: string }[];
  frozen_at: string;
}

export interface Application {
  id: string;
  reference_no: string;
  program_id: string;
  resident_id: string;
  barangay_id: string;
  stage: ApplicationStage;
  barangay_review: 'PENDING' | 'CLEARED' | 'ESCALATED';
  lgu_review: 'PENDING' | 'VERIFIED' | 'REJECTED';
  version: number;
  snapshot: ApplicationSnapshot;
  submitted_at: string;
  updated_at: string;
  selection_remark?: string | null;
  program: Program;
  resident: Resident;
  barangay_name: string;
  documents: ApplicationDocument[];
  document_counts: {
    total: number;
    flagged: number;
    escalated: number;
    verified: number;
    processing: number;
  };
  match_summary: MatchSummary;
  threads?: Record<string, CaseThread>;
  selection_guard?: SelectionGuard;
  allowed_channels?: MessageChannel[];
}

export interface SelectionGuard {
  allowed: boolean;
  reasons: string[];
  version: number;
}

export interface CaseMessage {
  id: string;
  thread_id: string;
  sender_name: string;
  sender_role: string;
  body: string;
  language: string;
  created_at: string;
}

export interface CaseThread {
  id: string;
  channel: MessageChannel;
  messages: CaseMessage[];
}

export type MessageChannel = 'RESIDENT_BRGY' | 'BRGY_LGU';

export interface DistributionItem {
  application_id: string;
  reference_no: string;
  stage: ApplicationStage;
  updated_at: string;
  selection_remark?: string | null;
  program_id: string;
  program_title: string;
  aid_amount: number;
  resident_id: string;
  first_name: string;
  last_name: string;
  resident_name: string;
  address: string;
  barangay_name: string;
  distribution_id?: string | null;
  amount?: number | null;
  method?: string | null;
  reference?: string | null;
  distributed_at?: string | null;
}

export interface AuditLog {
  id: string;
  actor_name: string;
  role: string;
  action: string;
  entity_type: string;
  entity_id: string;
  previous_state?: string | null;
  new_state?: string | null;
  remark?: string | null;
  created_at: string;
}

export interface DashboardSummary {
  role: 'ADMIN' | 'BARANGAY' | 'LGU';
  scope: Record<string, string>;
  kpis: Record<string, number>;
  closing_soon?: { id: string; title: string; deadline: string; category?: string; status?: string }[];
  recent_applications?: {
    id: string;
    reference_no: string;
    stage: ApplicationStage;
    barangay_review: string;
    resident_name: string;
    program_title: string;
    submitted_at: string;
  }[];
  recent_audit?: AuditLog[];
  settings?: Record<string, string>;
  by_barangay?: { name: string; c: number }[];
}
