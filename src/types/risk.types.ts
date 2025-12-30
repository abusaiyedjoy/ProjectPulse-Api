import { RiskSeverity, RiskStatus } from '../config/constants';

export interface IRiskCreate {
  projectId: string;
  title: string;
  description: string;
  severity: RiskSeverity;
  mitigationPlan?: string;
}

export interface IRiskUpdate {
  title?: string;
  description?: string;
  severity?: RiskSeverity;
  status?: RiskStatus;
  mitigationPlan?: string;
}

export interface IRiskResponse {
  id: string;
  projectId: string;
  reportedBy: string;
  title: string;
  description: string;
  severity: RiskSeverity;
  status: RiskStatus;
  mitigationPlan?: string;
  resolvedAt?: Date;
  resolvedBy?: string;
  reporter?: {
    id: string;
    name: string;
    email: string;
    department?: string;
  };
  resolver?: {
    id: string;
    name: string;
    email: string;
  };
  project?: {
    id: string;
    name: string;
    status: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface IRiskFilter {
  projectId?: string;
  severity?: RiskSeverity;
  status?: RiskStatus;
  reportedBy?: string;
  search?: string;
}

export interface IRiskStats {
  totalRisks: number;
  openRisks: number;
  inProgressRisks: number;
  resolvedRisks: number;
  closedRisks: number;
  highSeverityCount: number;
  mediumSeverityCount: number;
  lowSeverityCount: number;
  averageResolutionTime?: number;
}

export interface IHighRiskProject {
  projectId: string;
  projectName: string;
  highRiskCount: number;
  mediumRiskCount: number;
  lowRiskCount: number;
  totalOpenRisks: number;
}

export interface IRiskResolution {
  riskId: string;
  resolvedBy: string;
  resolutionNotes?: string;
}