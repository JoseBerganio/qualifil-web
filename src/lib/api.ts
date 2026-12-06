import type { StaffAccount, StaffRequest, StaffUser } from '../types/auth';
import type {
  Application,
  ApplicationDocument,
  AuditLog,
  DashboardSummary,
  DistributionItem,
  MessageChannel,
  Program,
  Resident,
  RuleResult,
  MatchSummary,
} from '../types/domain';

export const API_BASE =
  (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_API_URL) ||
  'http://localhost:8000/api/v1';

const TOKEN_KEY = 'qualifil.web.token';

let activeToken: string | null = null;

function readStoredToken(): string | null {
  try {
    if (typeof localStorage !== 'undefined') return localStorage.getItem(TOKEN_KEY);
  } catch {
    /* storage unavailable */
  }
  return null;
}

export function getToken(): string | null {
  if (activeToken) return activeToken;
  activeToken = readStoredToken();
  return activeToken;
}

export function setToken(token: string | null): void {
  activeToken = token;
  try {
    if (typeof localStorage !== 'undefined') {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      else localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    /* storage unavailable */
  }
}

export class ApiError extends Error {
  status: number;
  code: string;
  reasons: string[];
  payload: unknown;

  constructor(status: number, code: string, message: string, reasons: string[] = [], payload?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.reasons = reasons;
    this.payload = payload;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  token?: string | null;
  raw?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const token = options.token === undefined ? getToken() : options.token;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'Cannot reach the Qualifil backend. Start it with: cd server && uvicorn main:app --port 8000',
    );
  }

  if (!response.ok) {
    let detail: any = null;
    try {
      const parsed = await response.json();
      detail = parsed?.detail ?? parsed;
    } catch {
      detail = null;
    }
    const code = typeof detail === 'object' && detail?.code ? detail.code : `HTTP_${response.status}`;
    const message =
      typeof detail === 'object' && detail?.message
        ? detail.message
        : typeof detail === 'string'
          ? detail
          : `Request failed (${response.status}).`;
    const reasons = typeof detail === 'object' && Array.isArray(detail?.reasons) ? detail.reasons : [];
    throw new ApiError(response.status, code, message, reasons, detail);
  }

  if (options.raw) return (await response.text()) as unknown as T;
  if (response.status === 204) return undefined as unknown as T;
  return (await response.json()) as T;
}

export const api = {
  // Auth
  login: (email: string, password: string) =>
    request<{ token: string; user: StaffUser }>('/auth/login', {
      method: 'POST',
      body: { email, password },
      token: null,
    }),
  me: (token?: string) => request<{ user: StaffUser }>('/auth/me', { token }),
  switchRole: (userId: string) =>
    request<{ token: string; user: StaffUser }>('/auth/switch-role', {
      method: 'POST',
      body: { user_id: userId },
    }),
  staffAccounts: () => request<{ accounts: StaffUser[] }>('/staff/accounts'),
  signup: (payload: {
    full_name: string;
    email: string;
    password: string;
    role: 'BARANGAY' | 'LGU';
    position?: string;
    note?: string;
  }) =>
    request<{ request: StaffRequest; message: string }>('/auth/signup', {
      method: 'POST',
      body: payload,
      token: null,
    }),

  // Administrator console
  adminPersonnel: () =>
    request<{
      personnel: StaffAccount[];
      requests: StaffRequest[];
      counts: {
        admin: number;
        barangay: number;
        lgu: number;
        inactive: number;
        pending_requests: number;
      };
    }>('/admin/personnel'),
  setStaffStatus: (staffId: string, isActive: boolean) =>
    request<{ staff: StaffAccount }>(`/admin/personnel/${staffId}/status`, {
      method: 'POST',
      body: { is_active: isActive },
    }),
  approveStaffRequest: (requestId: string, remark?: string) =>
    request<{ staff: StaffAccount }>(`/admin/requests/${requestId}/approve`, {
      method: 'POST',
      body: { remark },
    }),
  rejectStaffRequest: (requestId: string, remark?: string) =>
    request<{ ok: boolean; status: string }>(`/admin/requests/${requestId}/reject`, {
      method: 'POST',
      body: { remark },
    }),
  adminSettings: () => request<{ settings: Record<string, string> }>('/admin/settings'),
  updateAdminSettings: (settings: Record<string, string>) =>
    request<{ settings: Record<string, string> }>('/admin/settings', {
      method: 'PUT',
      body: settings,
    }),

  // Dashboard
  dashboard: () => request<DashboardSummary>('/dashboard/summary'),

  // Residents
  residents: (params: { status?: string; q?: string } = {}) =>
    request<{ residents: Resident[]; total: number }>(`/residents${qs(params)}`),
  resident: (id: string) =>
    request<{
      resident: Resident;
      duplicate_flags: import('../types/domain').DuplicateFlag[];
      applications: { id: string; reference_no: string; program_title: string; stage: string; submitted_at: string }[];
      documents: ApplicationDocument[];
    }>(`/residents/${id}`),
  residencyDecision: (id: string, action: 'APPROVE' | 'REQUEST_CORRECTION' | 'REJECT', remark?: string) =>
    request<{ resident: Resident }>(`/residents/${id}/residency`, {
      method: 'POST',
      body: { action, remark },
    }),
  resolveDuplicate: (residentId: string, flagId: string, resolution: 'DISTINCT' | 'MERGED' | 'REJECTED', remark?: string) =>
    request<{ ok: boolean; status: string }>(`/residents/${residentId}/duplicates/${flagId}/resolve`, {
      method: 'POST',
      body: { resolution, remark },
    }),

  // Applications
  applications: (params: { stage?: string; review?: string; flagged?: boolean; program_id?: string; q?: string } = {}) =>
    request<{ applications: Application[]; total: number }>(`/applications${qs(params)}`),
  application: (id: string) => request<Application>(`/applications/${id}`),
  clearApplication: (id: string) => request<{ application: Application }>(`/applications/${id}/clear`, { method: 'POST' }),
  escalateApplication: (id: string, remark: string) =>
    request<{ application: Application }>(`/applications/${id}/escalate`, { method: 'POST', body: { remark } }),
  reviewDocument: (id: string, action: 'VERIFY' | 'NEEDS_REPLACEMENT' | 'ESCALATE' | 'REJECT', remark?: string) =>
    request<{ document: ApplicationDocument; application: Application }>(`/documents/${id}/review`, {
      method: 'POST',
      body: { action, remark },
    }),
  selectApplication: (id: string, version: number, remark?: string) =>
    request<{ application: Application }>(`/applications/${id}/select`, {
      method: 'POST',
      body: { version, remark },
    }),
  deselectApplication: (id: string, remark?: string) =>
    request<{ application: Application }>(`/applications/${id}/deselect`, {
      method: 'POST',
      body: { remark },
    }),
  walkInAssist: (payload: Record<string, unknown>) =>
    request<{ application: Application }>('/brgy/walk-in-assist', { method: 'POST', body: payload }),

  // Programs
  programs: () => request<{ programs: Program[]; total: number }>('/programs'),
  program: (id: string) => request<{ program: Program }>(`/programs/${id}`),
  createProgram: (payload: Record<string, unknown>) =>
    request<{ program: Program }>('/programs', { method: 'POST', body: payload }),
  updateProgram: (id: string, payload: Record<string, unknown>) =>
    request<{ program: Program }>(`/programs/${id}`, { method: 'PUT', body: payload }),
  publishProgram: (id: string) => request<{ program: Program }>(`/programs/${id}/publish`, { method: 'POST' }),
  archiveProgram: (id: string) => request<{ program: Program }>(`/programs/${id}/archive`, { method: 'POST' }),
  reindexProgram: (id: string) => request<{ program: Program }>(`/programs/${id}/reindex`, { method: 'POST' }),
  simulateProgram: (
    id: string,
    payload: { rules?: unknown[]; resident_id?: string; profile?: Record<string, unknown>; label?: string },
  ) =>
    request<{ results: RuleResult[]; summary: MatchSummary; profile_label: string }>(`/programs/${id}/simulate`, {
      method: 'POST',
      body: payload,
    }),

  // Distributions
  distributions: () =>
    request<{ distributions: DistributionItem[]; pending: DistributionItem[]; completed: DistributionItem[] }>(
      '/distributions',
    ),
  recordDistribution: (applicationId: string, payload: { amount?: number; method?: string; reference?: string }) =>
    request<{ application: Application; distribution_id: string; reference: string }>(
      `/distributions/${applicationId}/record`,
      { method: 'POST', body: payload },
    ),
  recordBatch: (applicationIds: string[], method?: string) =>
    request<{ recorded: string[]; count: number }>('/distributions/batch', {
      method: 'POST',
      body: { application_ids: applicationIds, method },
    }),

  // Messaging
  threads: (applicationId: string) =>
    request<{
      application_id: string;
      reference_no: string;
      threads: Record<string, import('../types/domain').CaseThread>;
      allowed_channels: MessageChannel[];
    }>(`/threads/${applicationId}`),
  sendMessage: (applicationId: string, channel: MessageChannel, body: string, language = 'en') =>
    request<{ message: import('../types/domain').CaseMessage }>(`/threads/${applicationId}/messages`, {
      method: 'POST',
      body: { channel, body, language },
    }),

  // Audit & exports
  auditLogs: (params: { action?: string; entity_type?: string; role?: string; q?: string } = {}) =>
    request<{ logs: AuditLog[]; actions: string[]; total: number }>(`/audit-logs${qs(params)}`),
  exportApplicants: (format: 'csv' | 'json') => request<string>(`/exports/applicants?format=${format}`, { raw: true }),
  resetDemo: () => request<{ ok: boolean; message: string }>('/dev/reset', { method: 'POST' }),
};

function qs(params: Record<string, string | boolean | undefined>): string {
  const entries = Object.entries(params).filter(([, value]) => value !== undefined && value !== '');
  if (!entries.length) return '';
  const search = new URLSearchParams();
  entries.forEach(([key, value]) => search.append(key, String(value)));
  return `?${search.toString()}`;
}
