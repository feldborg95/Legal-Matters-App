export type Role = "admin" | "counsel" | "commercial" | "viewer";

export interface User {
  id: string;
  name: string;
  email: string;
  title: string;
  role: Role;
  initials: string;
  active: boolean;
}

export type MatterStatus = "open" | "on_hold" | "settled" | "closed";

export type MatterStage =
  | "pre_action"
  | "notice"
  | "tribunal_constituted"
  | "pleadings"
  | "disclosure"
  | "witness_evidence"
  | "hearing"
  | "award"
  | "appeal"
  | "enforcement"
  | "settlement";

export type Party = "claimant" | "respondent";

export type Priority = "low" | "medium" | "high" | "critical";

export type Currency = "USD" | "EUR" | "GBP" | "DKK" | "SGD" | "NOK";

export interface KeyDate {
  id: string;
  label: string;
  date: string; // ISO yyyy-mm-dd
  done: boolean;
}

export interface Note {
  id: string;
  authorId: string;
  createdAt: string; // ISO datetime
  text: string;
}

export interface Matter {
  id: string;
  reference: string;
  title: string;
  type: string;
  forum: string;
  status: MatterStatus;
  stage: MatterStage;
  party: Party;
  priority: Priority;
  businessUnit: string;
  vessel: string;
  imo: string;
  counterparty: string;
  externalCounsel: string;
  contract: string; // e.g. "Charterparty dated 12 March 2025 (NYPE 2015)"
  claimAmount: number;
  counterclaimAmount: number;
  currency: Currency;
  reserve: number;
  legalSpend: number;
  budget: number;
  settlementAmount?: number;
  ownerId: string;
  teamIds: string[];
  incidentDate: string;
  openedDate: string;
  closedDate?: string;
  timeBar?: string;
  keyDates: KeyDate[];
  notes: Note[];
  description: string;
  updatedAt: string;
}

export interface ReferenceLists {
  matterTypes: string[];
  forums: string[];
  businessUnits: string[];
}

export type Theme = "light" | "dark" | "system";
export type Density = "comfortable" | "compact";
export type Accent = "navy" | "teal" | "slate" | "indigo" | "emerald";

export interface DashboardWidgets {
  kpis: boolean;
  deadlines: boolean;
  timeBars: boolean;
  stageBreakdown: boolean;
  recentActivity: boolean;
  watchlist: boolean;
}

export interface UserSettings {
  theme: Theme;
  accent: Accent;
  density: Density;
  defaultMatterScope: "mine" | "all";
  reportingCurrency: Currency;
  dateFormat: "dd-mm-yyyy" | "yyyy-mm-dd" | "d mmm yyyy";
  deadlineHorizonDays: number;
  widgets: DashboardWidgets;
  watchlist: string[]; // matter ids
}

export interface AuditEntry {
  id: string;
  at: string;
  userId: string;
  action: string;
}

export interface AppState {
  version: number;
  currentUserId: string;
  users: User[];
  matters: Matter[];
  lists: ReferenceLists;
  settings: Record<string, UserSettings>;
  fxToUsd: Record<Currency, number>;
  audit: AuditEntry[];
}
