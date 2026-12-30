export interface IAssignment {
  _id: string;
  candidateId: string;
  clientId: string;
  companyName?: string;
  candidateName?: string;
  accountManagerName?: string;
  accountManagerEmail?: string;
  status: 'active' | 'on_hold' | 'ended';
  serviceType?: string;
  roleTypeId?: string | null;
  /** Work categories added for this assignment only. */
  extraCategoryIds?: string[];
  /** Work categories hidden for this assignment only. */
  hiddenCategoryIds?: string[];
  weeklyHours?: number;
  accountManagerId?: string;
  startDate: string;
  endDate?: string;
  notes?: string;
  createdAt: string;
}

export interface CreateAssignmentPayload {
  candidateId: string;
  clientId: string;
  accountManagerId: string;
  startDate: string;
  endDate?: string;
  status?: 'active' | 'on_hold' | 'ended';
  serviceType: string;
  roleTypeId?: string | null;
  /** Work categories added for this assignment only. */
  extraCategoryIds?: string[];
  /** Work categories hidden for this assignment only. */
  hiddenCategoryIds?: string[];
  weeklyHours?: number;
  notes?: string;
}

export interface UpdateAssignmentPayload {
  weeklyHours?: number;
  accountManagerId?: string;
  endDate?: string | null;
  status?: 'active' | 'on_hold' | 'ended';
  serviceType?: string;
  roleTypeId?: string | null;
  /** Work categories added for this assignment only. */
  extraCategoryIds?: string[];
  /** Work categories hidden for this assignment only. */
  hiddenCategoryIds?: string[];
  notes?: string;
}
