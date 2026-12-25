export const WORK_ENTRY_STATUSES = [
  'completed',
  'in_progress',
  'pending',
] as const;
export type WorkEntryStatus = (typeof WORK_ENTRY_STATUSES)[number];

export const WORK_ENTRY_STATUS_LABELS: Record<WorkEntryStatus, string> = {
  completed: 'Completed',
  in_progress: 'In Progress',
  pending: 'Pending',
};

export interface IWorkEntry {
  _id: string;
  assignmentId: string;
  candidateId: string;
  clientId: string;
  candidateName?: string;
  companyName?: string;
  entryDate: string; // 'YYYY-MM-DD'
  entryTime: string; // 'HH:MM'
  taskCategory: string;
  taskDescription: string;
  /** Missing on entries logged before the form asked for it. */
  quantity?: number | null;
  timeSpent: number; // minutes
  status: WorkEntryStatus;
  notes?: string;
  createdAt: string;
}

export interface CreateWorkEntryPayload {
  assignmentId: string;
  entryDate: string;
  entryTime: string;
  taskCategory: string;
  taskDescription: string;
  quantity: number;
  timeSpent: number;
  status: WorkEntryStatus;
  notes?: string;
}

export interface UpdateWorkEntryPayload {
  entryDate?: string;
  entryTime?: string;
  taskCategory?: string;
  taskDescription?: string;
  quantity?: number;
  timeSpent?: number;
  status?: WorkEntryStatus;
  notes?: string;
}
