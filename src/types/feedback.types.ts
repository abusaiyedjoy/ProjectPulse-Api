export interface IFeedbackCreate {
  projectId: string;
  weekStartDate: Date;
  satisfactionRating: number;
  communicationRating: number;
  comments?: string;
  issueFlag?: boolean;
}

export interface IFeedbackUpdate {
  satisfactionRating?: number;
  communicationRating?: number;
  comments?: string;
  issueFlag?: boolean;
}

export interface IFeedbackResponse {
  id: string;
  projectId: string;
  clientId: string;
  weekStartDate: Date;
  satisfactionRating: number;
  communicationRating: number;
  comments?: string;
  issueFlag: boolean;
  submittedAt: Date;
  client?: {
    id: string;
    name: string;
    email: string;
    company?: string;
  };
  project?: {
    id: string;
    name: string;
    status: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface IFeedbackFilter {
  projectId?: string;
  clientId?: string;
  weekStartDate?: Date;
  issueFlag?: boolean;
  satisfactionRatingMin?: number;
  satisfactionRatingMax?: number;
  startDate?: Date;
  endDate?: Date;
}

export interface IFeedbackStats {
  totalFeedback: number;
  averageSatisfaction: number;
  averageCommunication: number;
  flaggedIssuesCount: number;
  positiveFeedbackCount: number;
  negativeFeedbackCount: number;
}

export interface IPendingFeedback {
  projectId: string;
  projectName: string;
  weekStartDate: Date;
  isOverdue: boolean;
}

export interface IFeedbackTrend {
  weekStartDate: Date;
  averageSatisfaction: number;
  averageCommunication: number;
  feedbackCount: number;
  flaggedCount: number;
}