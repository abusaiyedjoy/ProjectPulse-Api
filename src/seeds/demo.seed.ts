import CheckIn from '../models/CheckIn.model';
import Feedback from '../models/Feedback.model';
import Risk from '../models/Risk.model';
import Timeline from '../models/Timeline.model';
import { seedUsers } from './user.seed';
import { seedProjects, getActiveProjects } from './project.seed';
import { 
  RiskSeverity, 
  RiskStatus, 
  ActivityType,
  UserRole,
  ProjectStatus 
} from '../config/constants';
import logger from '../utils/logger.util';

// Helper function to get date relative to today
const getDate = (daysOffset: number, hoursOffset: number = 0): Date => {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  date.setHours(date.getHours() + hoursOffset);
  return date;
};

// Helper function to get random number in range
const randomInRange = (min: number, max: number): number => {
  return Math.floor(Math.random() * (max - min + 1)) + min;
};

// Helper function to get random rating (1-5)
const randomRating = (): number => randomInRange(1, 5);

// Seed check-ins for active projects
const seedCheckIns = async (projects: any[], users: any[]) => {
  try {
    const checkIns: any[] = [];
    const employees = users.filter(u => u.role === UserRole.EMPLOYEE);
    
    for (const project of projects) {
      if (project.status === ProjectStatus.COMPLETED) continue;
      
      const assignedEmployees = employees.filter(e => 
        project.employeeIds.some((id: any) => id.toString() === e._id.toString())
      );
      
      // Create check-ins for the last 4 weeks
      for (let week = 0; week < 4; week++) {
        for (const employee of assignedEmployees) {
          // Determine confidence based on project status
          let confidence: number;
          if (project.status === ProjectStatus.CRITICAL) {
            confidence = randomInRange(1, 3);
          } else if (project.status === ProjectStatus.AT_RISK) {
            confidence = randomInRange(2, 4);
          } else {
            confidence = randomInRange(3, 5);
          }
          
          // Calculate progress based on time elapsed
          const daysSinceStart = Math.floor(
            (new Date().getTime() - project.startDate.getTime()) / (1000 * 60 * 60 * 24)
          );
          const totalDays = Math.floor(
            (project.endDate.getTime() - project.startDate.getTime()) / (1000 * 60 * 60 * 24)
          );
          const baseProgress = Math.min(95, Math.floor((daysSinceStart / totalDays) * 100));
          const progress = Math.max(0, baseProgress + randomInRange(-10, 10));
          
          checkIns.push({
            projectId: project._id,
            employeeId: employee._id,
            weekStartDate: getDate(-7 * (week + 1)),
            progressSummary: generateProgressSummary(confidence, week),
            blockers: confidence < 3 ? generateBlockers(project.status) : '',
            confidenceLevel: confidence,
            estimatedCompletion: progress,
            submittedAt: getDate(-7 * (week + 1), randomInRange(0, 48)),
          });
        }
      }
    }
    
    const createdCheckIns = await CheckIn.insertMany(checkIns);
    logger.info(`✅ Successfully seeded ${createdCheckIns.length} check-ins`);
    return createdCheckIns;
  } catch (error) {
    logger.error('❌ Error seeding check-ins:', error);
    throw error;
  }
};

// Seed client feedback for active projects
const seedFeedback = async (projects: any[], users: any[]) => {
  try {
    const feedback: any[] = [];
    const clients = users.filter(u => u.role === UserRole.CLIENT);
    
    for (const project of projects) {
      if (project.status === ProjectStatus.COMPLETED) continue;
      
      const client = clients.find(c => c._id.toString() === project.clientId.toString());
      if (!client) continue;
      
      // Create feedback for the last 4 weeks
      for (let week = 0; week < 4; week++) {
        // Determine satisfaction based on project status
        let satisfactionRating: number;
        let communicationRating: number;
        let isIssue: boolean = false;
        
        if (project.status === ProjectStatus.CRITICAL) {
          satisfactionRating = randomInRange(1, 2);
          communicationRating = randomInRange(1, 3);
          isIssue = week === 0 ? true : Math.random() > 0.5;
        } else if (project.status === ProjectStatus.AT_RISK) {
          satisfactionRating = randomInRange(2, 3);
          communicationRating = randomInRange(3, 4);
          isIssue = week === 0 && Math.random() > 0.7;
        } else {
          satisfactionRating = randomInRange(4, 5);
          communicationRating = randomInRange(4, 5);
          isIssue = false;
        }
        
        feedback.push({
          projectId: project._id,
          clientId: client._id,
          weekStartDate: getDate(-7 * (week + 1)),
          satisfactionRating,
          communicationRating,
          comments: generateFeedbackComments(satisfactionRating, project.status),
          issueFlag: isIssue,
          submittedAt: getDate(-7 * (week + 1), randomInRange(12, 60)),
        });
      }
    }
    
    const createdFeedback = await Feedback.insertMany(feedback);
    logger.info(`✅ Successfully seeded ${createdFeedback.length} feedback entries`);
    return createdFeedback;
  } catch (error) {
    logger.error('❌ Error seeding feedback:', error);
    throw error;
  }
};

// Seed risks for projects
const seedRisks = async (projects: any[], users: any[]) => {
  try {
    const risks: any[] = [];
    const employees = users.filter(u => u.role === UserRole.EMPLOYEE);
    
    for (const project of projects) {
      if (project.status === ProjectStatus.COMPLETED) continue;
      
      const assignedEmployees = employees.filter(e => 
        project.employeeIds.some((id: any) => id.toString() === e._id.toString())
      );
      
      // Number of risks based on project status
      let riskCount: number;
      if (project.status === ProjectStatus.CRITICAL) {
        riskCount = randomInRange(3, 5);
      } else if (project.status === ProjectStatus.AT_RISK) {
        riskCount = randomInRange(2, 3);
      } else {
        riskCount = randomInRange(0, 2);
      }
      
      for (let i = 0; i < riskCount; i++) {
        const employee = assignedEmployees[Math.floor(Math.random() * assignedEmployees.length)];
        const severity = project.status === ProjectStatus.CRITICAL 
          ? (i === 0 ? RiskSeverity.HIGH : (Math.random() > 0.5 ? RiskSeverity.HIGH : RiskSeverity.MEDIUM))
          : (project.status === ProjectStatus.AT_RISK 
            ? (Math.random() > 0.5 ? RiskSeverity.MEDIUM : RiskSeverity.LOW)
            : RiskSeverity.LOW);
        
        const isResolved = project.status === ProjectStatus.ON_TRACK && Math.random() > 0.5;
        
        risks.push({
          projectId: project._id,
          reportedBy: employee._id,
          title: generateRiskTitle(severity, project.status),
          description: generateRiskDescription(severity),
          severity,
          status: isResolved ? RiskStatus.RESOLVED : RiskStatus.OPEN,
          mitigationPlan: generateMitigationPlan(severity),
          createdAt: getDate(-randomInRange(5, 30)),
          resolvedAt: isResolved ? getDate(-randomInRange(1, 5)) : null,
        });
      }
    }
    
    const createdRisks = await Risk.insertMany(risks);
    logger.info(`✅ Successfully seeded ${createdRisks.length} risks`);
    return createdRisks;
  } catch (error) {
    logger.error('❌ Error seeding risks:', error);
    throw error;
  }
};

// Seed activity timeline
const seedTimeline = async (projects: any[], checkIns: any[], feedback: any[], risks: any[]) => {
  try {
    const timeline: any[] = [];
    
    // Project creation activities
    for (const project of projects) {
      timeline.push({
        projectId: project._id,
        activityType: ActivityType.PROJECT_CREATED,
        description: `Project "${project.name}" was created`,
        performedBy: null, // System action
        timestamp: project.startDate || getDate(-60),
      });
    }
    
    // Check-in activities
    for (const checkIn of checkIns) {
      timeline.push({
        projectId: checkIn.projectId,
        activityType: ActivityType.CHECKIN_SUBMITTED,
        description: `Weekly check-in submitted with ${checkIn.confidenceLevel}/5 confidence`,
        performedBy: checkIn.employeeId,
        timestamp: checkIn.submittedAt,
      });
    }
    
    // Feedback activities
    for (const fb of feedback) {
      timeline.push({
        projectId: fb.projectId,
        activityType: ActivityType.FEEDBACK_SUBMITTED,
        description: `Client feedback received: ${fb.satisfactionRating}/5 satisfaction`,
        performedBy: fb.clientId,
        timestamp: fb.submittedAt,
      });
      
      if (fb.issueFlag) {
        timeline.push({
          projectId: fb.projectId,
          activityType: ActivityType.ISSUE_FLAGGED,
          description: 'Client flagged an issue requiring attention',
          performedBy: fb.clientId,
          timestamp: fb.submittedAt,
        });
      }
    }
    
    // Risk activities
    for (const risk of risks) {
      timeline.push({
        projectId: risk.projectId,
        activityType: ActivityType.RISK_CREATED,
        description: `${risk.severity.toUpperCase()} risk reported: ${risk.title}`,
        performedBy: risk.reportedBy,
        timestamp: risk.createdAt,
      });
      
      if (risk.status === RiskStatus.RESOLVED && risk.resolvedAt) {
        timeline.push({
          projectId: risk.projectId,
          activityType: ActivityType.RISK_RESOLVED,
          description: `Risk resolved: ${risk.title}`,
          performedBy: risk.reportedBy,
          timestamp: risk.resolvedAt,
        });
      }
    }
    
    const createdTimeline = await Timeline.insertMany(timeline);
    logger.info(`✅ Successfully seeded ${createdTimeline.length} timeline entries`);
    return createdTimeline;
  } catch (error) {
    logger.error('❌ Error seeding timeline:', error);
    throw error;
  }
};

// Generate realistic progress summaries
const generateProgressSummary = (confidence: number, week: number): string => {
  const summaries = {
    high: [
      'Completed all planned tasks for this week. Frontend components are fully responsive and tested.',
      'Made significant progress on backend API development. All endpoints are documented and tested.',
      'Successfully integrated payment gateway. Security audit completed with no critical issues.',
      'User testing completed with positive feedback. Minor UI adjustments implemented.',
    ],
    medium: [
      'Completed most planned tasks. Some minor delays due to dependency issues.',
      'Good progress on core features. Awaiting client feedback on design mockups.',
      'Backend development on track. Frontend slightly behind schedule.',
      'Testing phase started. Found and fixed several bugs.',
    ],
    low: [
      'Facing technical challenges with third-party API integration.',
      'Significant delays due to scope changes and resource constraints.',
      'Behind schedule. Need additional resources to meet deadline.',
      'Critical bugs found in production. Focusing on fixes.',
    ],
  };
  
  const level = confidence >= 4 ? 'high' : confidence >= 3 ? 'medium' : 'low';
  return summaries[level][week % summaries[level].length];
};

// Generate blockers
const generateBlockers = (status: ProjectStatus): string => {
  const blockers = [
    'Waiting for client approval on design changes',
    'Third-party API documentation is incomplete',
    'Resource allocation issues - need additional developer',
    'Technical debt from previous sprint causing delays',
    'Dependency on another team\'s deliverables',
    'Performance issues need optimization',
    'Scope creep affecting timeline',
  ];
  return blockers[Math.floor(Math.random() * blockers.length)];
};

// Generate feedback comments
const generateFeedbackComments = (rating: number, status: ProjectStatus): string => {
  if (rating >= 4) {
    return 'Very satisfied with the progress. Communication has been excellent and the team is responsive to our needs.';
  } else if (rating >= 3) {
    return 'Generally satisfied but would like more frequent updates. Some concerns about meeting the deadline.';
  } else {
    return 'Concerned about the current progress. We need to schedule a meeting to discuss the issues and timeline.';
  }
};

// Generate risk titles
const generateRiskTitle = (severity: RiskSeverity, status: ProjectStatus): string => {
  const risks = {
    [RiskSeverity.HIGH]: [
      'Critical security vulnerability discovered',
      'Key team member leaving project',
      'Major scope change requested by client',
      'Third-party service deprecated',
    ],
    [RiskSeverity.MEDIUM]: [
      'Performance issues in production environment',
      'Delayed delivery from external vendor',
      'Budget overrun anticipated',
      'Integration complexity higher than expected',
    ],
    [RiskSeverity.LOW]: [
      'Minor UI inconsistencies across browsers',
      'Documentation needs updating',
      'Code review backlog',
      'Test coverage below target',
    ],
  };
  
  const riskArray = risks[severity];
  return riskArray[Math.floor(Math.random() * riskArray.length)];
};

// Generate risk descriptions
const generateRiskDescription = (severity: RiskSeverity): string => {
  if (severity === RiskSeverity.HIGH) {
    return 'This issue requires immediate attention and may significantly impact project timeline and deliverables.';
  } else if (severity === RiskSeverity.MEDIUM) {
    return 'This issue needs to be addressed soon to prevent it from becoming a critical blocker.';
  }
  return 'This is a minor issue that should be addressed when time permits to maintain project quality.';
};

// Generate mitigation plans
const generateMitigationPlan = (severity: RiskSeverity): string => {
  const plans = {
    [RiskSeverity.HIGH]: [
      'Allocate additional resources immediately and schedule daily standup meetings',
      'Escalate to management and revise project timeline',
      'Engage external consultants for specialized expertise',
    ],
    [RiskSeverity.MEDIUM]: [
      'Monitor closely and adjust sprint planning accordingly',
      'Reallocate team resources to address the issue',
      'Schedule additional code review sessions',
    ],
    [RiskSeverity.LOW]: [
      'Add to backlog for next sprint',
      'Assign to junior developer for learning opportunity',
      'Include in regular maintenance cycle',
    ],
  };
  
  const planArray = plans[severity];
  return planArray[Math.floor(Math.random() * planArray.length)];
};

// Main demo seed function
export const seedDemoData = async () => {
  try {
    logger.info('🌱 Starting complete demo data seeding...\n');
    
    // Seed users
    logger.info('📝 Seeding users...');
    const users = await seedUsers();
    
    // Seed projects
    logger.info('📊 Seeding projects...');
    const projects = await seedProjects(users);
    
    // Get only active projects for check-ins and feedback
    const activeProjects = await getActiveProjects();
    
    // Seed check-ins
    logger.info('✅ Seeding check-ins...');
    const checkIns = await seedCheckIns(activeProjects, users);
    
    // Seed feedback
    logger.info('💬 Seeding feedback...');
    const feedback = await seedFeedback(activeProjects, users);
    
    // Seed risks
    logger.info('⚠️  Seeding risks...');
    const risks = await seedRisks(activeProjects, users);
    
    // Seed timeline
    logger.info('📅 Seeding activity timeline...');
    const timeline = await seedTimeline(projects, checkIns, feedback, risks);
    
    return {
      users,
      projects,
      checkIns,
      feedback,
      risks,
      timeline,
    };
  } catch (error) {
    logger.error('❌ Error in demo data seeding:', error);
    throw error;
  }
};