export interface ICheckInCreate {
  projectId: string;
  weekStartDate: Date;
  progressSummary: string;
  blockers?: string;
  confidenceLevel: number;
  estimatedCompletion: number;
}

export interface ICheckInUpdate {
  progressSummary?: string;
  blockers?: string;
  confidenceLevel?: number;
  estimatedCompletion?: number;
}

export interface ICheckInResponse {
  id: string;
  projectId: string;
  employeeId: string;
  weekStartDate: Date;
  progressSummary: string;
  blockers?: string;
  confidenceLevel: number;
  estimatedCompletion: number;
  submittedAt: Date;
  employee?: {
    id: string;
    name: string;
    email: string;
    department?: string;
    position?: string;
  };
  project?: {
    id: string;
    name: string;
    status: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface ICheckInFilter {
  projectId?: string;
  employeeId?: string;
  weekStartDate?: Date;
  confidenceLevelMin?: number;
  confidenceLevelMax?: number;
  startDate?: Date;
  endDate?: Date;
}

export interface ICheckInStats {
  totalCheckIns: number;
  averageConfidence: number;
  averageCompletion: number;
  checkInsWithBlockers: number;
  lowConfidenceCount: number;
  highConfidenceCount: number;
}

export interface IPendingCheckIn {
  projectId: string;
  projectName: string;
  weekStartDate: Date;
  isOverdue: boolean;
}

export interface ICheckInTrend {
  weekStartDate: Date;
  averageConfidence: number;
  averageCompletion: number;
  checkInCount: number;
}