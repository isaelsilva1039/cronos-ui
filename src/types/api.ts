export type Role = "OWNER" | "ADMIN" | "MANAGER" | "MEMBER";

export interface UserResponse {
  id: string;
  name: string;
  email: string;
  jobTitle?: string | null;
  hourlyCost?: number | null;
  active: boolean;
  restrictedAccess: boolean;
  roles: Role[];
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  user: UserResponse;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface Client {
  id: string;
  name: string;
  contactEmail?: string | null;
  contactPhone?: string | null;
  notes?: string | null;
  active: boolean;
}

export type ProjectStatus = "ACTIVE" | "ARCHIVED";

export interface Project {
  id: string;
  name: string;
  clientId?: string | null;
  parentId?: string | null;
  color?: string | null;
  billable: boolean;
  hourlyRate?: number | null;
  budgetHours?: number | null;
  status: ProjectStatus;
  allowTimeEntry: boolean;
}

export interface TimeEntry {
  id: string;
  userId: string;
  projectId: string;
  taskId?: string | null;
  description?: string | null;
  startedAt: string;
  endedAt?: string | null;
  durationMinutes: number;
  billable: boolean;
  running: boolean;
  tagIds: string[];
}

export interface TagItem {
  id: string;
  name: string;
  color?: string | null;
}

export interface ProjectAccess {
  id: string;
  name: string;
  parentId?: string | null;
  memberIds: string[];
}

export const ROLE_LABELS: Record<Role, string> = {
  OWNER: "Proprietário",
  ADMIN: "Administrador",
  MANAGER: "Gerente",
  MEMBER: "Membro",
};

export interface ProjectHours {
  projectId: string;
  totalMinutes: number;
  billableMinutes: number;
}

export interface UserHours {
  userId: string;
  totalMinutes: number;
  billableMinutes: number;
}

export interface DailyHours {
  day: string;
  totalMinutes: number;
  billableMinutes: number;
}

export interface ReportSummary {
  from?: string | null;
  to?: string | null;
  totalMinutes: number;
  billableMinutes: number;
  scopedToUser: boolean;
  byProject: ProjectHours[];
  byUser: UserHours[];
  byDay: DailyHours[];
}

export type DurationFormat = "FULL" | "COMPACT" | "DECIMAL";
export type ThemeMode = "LIGHT" | "DARK";

export interface WorkspaceSettings {
  tenantId: string;
  name: string;
  slug: string;
  plan: string;
  currency: string;
  durationFormat: DurationFormat;
  roundingMinutes: number;
  weekStartsOn: number;
  requireProject: boolean;
  requireDescription: boolean;
  themePrimary: string;
  themeMode: ThemeMode;
}

export type SubmissionStatus = "SUBMITTED" | "APPROVED" | "REJECTED";

export interface TimesheetSubmission {
  id: string;
  userId: string;
  periodStart: string;
  periodEnd: string;
  totalMinutes: number;
  status: SubmissionStatus;
  submittedAt: string;
  reviewedById?: string | null;
  reviewedAt?: string | null;
  note?: string | null;
}

export interface Expense {
  id: string;
  projectId?: string | null;
  userId: string;
  description: string;
  amount: number;
  date: string;
  category?: string | null;
  billable: boolean;
}

export type InvoiceStatus = "DRAFT" | "SENT" | "PAID" | "CANCELLED";
export type NfStatus = "NONE" | "REQUESTED" | "ISSUED";

export interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

export interface Invoice {
  id: string;
  number: string;
  clientId: string;
  issueDate: string;
  dueDate?: string | null;
  status: InvoiceStatus;
  currency: string;
  notes?: string | null;
  total: number;
  nfStatus: NfStatus;
  nfRequestedAt?: string | null;
  items: InvoiceItem[];
}

export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
  fields: { field: string; message: string }[];
}

// ---- Acesso por perfil ----
export interface PageAccessResponse {
  allPages: string[];
  access: Partial<Record<Role, string[]>>;
}

// ---- Folgas (time off) ----
export type TimeOffType = "VACATION" | "SICK" | "UNPAID" | "OTHER";
export type TimeOffStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface TimeOff {
  id: string;
  userId: string;
  type: TimeOffType;
  startDate: string;
  endDate: string;
  days: number;
  status: TimeOffStatus;
  reason?: string | null;
  reviewedById?: string | null;
  reviewedAt?: string | null;
  reviewNote?: string | null;
}

export const TIME_OFF_TYPE_LABELS: Record<TimeOffType, string> = {
  VACATION: "Férias",
  SICK: "Atestado",
  UNPAID: "Não remunerada",
  OTHER: "Outro",
};

export const TIME_OFF_STATUS_LABELS: Record<TimeOffStatus, string> = {
  PENDING: "Pendente",
  APPROVED: "Aprovada",
  REJECTED: "Rejeitada",
};
