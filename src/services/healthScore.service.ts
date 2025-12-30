import mongoose from 'mongoose';
import CheckIn from '../models/CheckIn.model';
import Feedback from '../models/Feedback.model';
import Risk from '../models/Risk.model';
import Project from '../models/Project.model';
import { HEALTH_SCORE_CONFIG, RiskSeverity, getHealthScoreStatus } from '../config/constants';
import { IHealthScoreBreakdown } from '../types/project.types';
import logger from '../utils/logger.util';

/**
 * Calculate project health score based on multiple factors
 * 
 * Health Score Components:
 * 1. Client Satisfaction (35%)
 * 2. Employee Confidence (25%)
 * 3. Progress Completion (25%)
 * 4. Risk Factor (15%)
 */
export const calculateHealthScore = async (projectId: string): Promise<number> => {
  try {
    const project = await Project.findById(projectId);

    if (!project) {
      throw new Error('Project not found');
    }

    // Get recent data (last 4 weeks)
    const weeksAgo = new Date();
    weeksAgo.setDate(weeksAgo.getDate() - (HEALTH_SCORE_CONFIG.RECENT_RECORDS_COUNT * 7));

    // Get recent check-ins
    const recentCheckIns = await CheckIn.find({
      projectId: new mongoose.Types.ObjectId(projectId),
      weekStartDate: { $gte: weeksAgo },
    }).sort({ weekStartDate: -1 });

    // Get recent feedback
    const recentFeedback = await Feedback.find({
      projectId: new mongoose.Types.ObjectId(projectId),
      weekStartDate: { $gte: weeksAgo },
    }).sort({ weekStartDate: -1 });

    // Get open risks
    const openRisks = await Risk.find({
      projectId: new mongoose.Types.ObjectId(projectId),
      status: { $in: ['open', 'in_progress'] },
    });

    // Calculate individual scores
    const clientSatisfactionScore = calculateClientSatisfactionScore(recentFeedback);
    const employeeConfidenceScore = calculateEmployeeConfidenceScore(recentCheckIns);
    const progressCompletionScore = calculateProgressCompletionScore(recentCheckIns, project);
    const riskFactorScore = calculateRiskFactorScore(openRisks);

    // Calculate weighted health score
    const healthScore = Math.round(
      (clientSatisfactionScore * HEALTH_SCORE_CONFIG.WEIGHTS.CLIENT_SATISFACTION / 100) +
      (employeeConfidenceScore * HEALTH_SCORE_CONFIG.WEIGHTS.EMPLOYEE_CONFIDENCE / 100) +
      (progressCompletionScore * HEALTH_SCORE_CONFIG.WEIGHTS.PROGRESS_COMPLETION / 100) +
      (riskFactorScore * HEALTH_SCORE_CONFIG.WEIGHTS.RISK_FACTOR / 100)
    );

    // Ensure score is between 0 and 100
    const finalScore = Math.max(0, Math.min(100, healthScore));

    logger.info(`Health score calculated for project ${projectId}: ${finalScore}`);
    logger.debug({
      projectId,
      clientSatisfactionScore,
      employeeConfidenceScore,
      progressCompletionScore,
      riskFactorScore,
      finalScore,
    });

    return finalScore;
  } catch (error) {
    logger.error('Calculate health score error:', error);
    // Return default score on error
    return 100;
  }
};

/**
 * Calculate detailed health score breakdown
 */
export const getHealthScoreBreakdown = async (projectId: string): Promise<IHealthScoreBreakdown> => {
  try {
    const project = await Project.findById(projectId);

    if (!project) {
      throw new Error('Project not found');
    }

    const weeksAgo = new Date();
    weeksAgo.setDate(weeksAgo.getDate() - (HEALTH_SCORE_CONFIG.RECENT_RECORDS_COUNT * 7));

    const [recentCheckIns, recentFeedback, openRisks] = await Promise.all([
      CheckIn.find({
        projectId: new mongoose.Types.ObjectId(projectId),
        weekStartDate: { $gte: weeksAgo },
      }),
      Feedback.find({
        projectId: new mongoose.Types.ObjectId(projectId),
        weekStartDate: { $gte: weeksAgo },
      }),
      Risk.find({
        projectId: new mongoose.Types.ObjectId(projectId),
        status: { $in: ['open', 'in_progress'] },
      }),
    ]);

    const clientSatisfaction = calculateClientSatisfactionScore(recentFeedback);
    const employeeConfidence = calculateEmployeeConfidenceScore(recentCheckIns);
    const progressCompletion = calculateProgressCompletionScore(recentCheckIns, project);
    const riskFactor = calculateRiskFactorScore(openRisks);

    const totalScore = Math.round(
      (clientSatisfaction * HEALTH_SCORE_CONFIG.WEIGHTS.CLIENT_SATISFACTION / 100) +
      (employeeConfidence * HEALTH_SCORE_CONFIG.WEIGHTS.EMPLOYEE_CONFIDENCE / 100) +
      (progressCompletion * HEALTH_SCORE_CONFIG.WEIGHTS.PROGRESS_COMPLETION / 100) +
      (riskFactor * HEALTH_SCORE_CONFIG.WEIGHTS.RISK_FACTOR / 100)
    );

    const finalScore = Math.max(0, Math.min(100, totalScore));

    return {
      clientSatisfaction,
      employeeConfidence,
      progressCompletion,
      riskFactor,
      totalScore: finalScore,
      status: getHealthScoreStatus(finalScore),
      calculatedAt: new Date(),
    };
  } catch (error) {
    logger.error('Get health score breakdown error:', error);
    throw error;
  }
};

/**
 * Calculate client satisfaction score (0-100)
 */
const calculateClientSatisfactionScore = (feedback: any[]): number => {
  if (feedback.length === 0) return 100; // No feedback = assume good

  // Calculate average satisfaction rating (1-5 scale)
  const avgSatisfaction = feedback.reduce(
    (sum, f) => sum + f.satisfactionRating,
    0
  ) / feedback.length;

  // Convert to 0-100 scale
  let score = (avgSatisfaction / 5) * 100;

  // Penalize for flagged issues
  const flaggedCount = feedback.filter(f => f.issueFlag).length;
  const flagPenalty = flaggedCount * 10; // 10 points penalty per flagged issue

  score = Math.max(0, score - flagPenalty);

  return Math.round(score);
};

/**
 * Calculate employee confidence score (0-100)
 */
const calculateEmployeeConfidenceScore = (checkIns: any[]): number => {
  if (checkIns.length === 0) return 100; // No check-ins = assume good

  // Calculate average confidence level (1-5 scale)
  const avgConfidence = checkIns.reduce(
    (sum, c) => sum + c.confidenceLevel,
    0
  ) / checkIns.length;

  // Convert to 0-100 scale
  let score = (avgConfidence / 5) * 100;

  // Penalize for blockers
  const blockersCount = checkIns.filter(c => c.blockers && c.blockers.length > 0).length;
  const blockerPenalty = (blockersCount / checkIns.length) * 15; // Up to 15 points penalty

  score = Math.max(0, score - blockerPenalty);

  return Math.round(score);
};

/**
 * Calculate progress completion score (0-100)
 */
const calculateProgressCompletionScore = (checkIns: any[], project: any): number => {
  if (checkIns.length === 0) {
    // Use time-based completion if no check-ins
    return calculateTimeBasedCompletion(project);
  }

  // Get latest check-in's estimated completion
  const latestCheckIn = checkIns[0];
  const estimatedCompletion = latestCheckIn.estimatedCompletion;

  // Calculate expected completion based on time elapsed
  const expectedCompletion = calculateTimeBasedCompletion(project);

  // Compare actual vs expected
  let score = 100;

  if (estimatedCompletion < expectedCompletion - 20) {
    // More than 20% behind schedule
    score = 60;
  } else if (estimatedCompletion < expectedCompletion - 10) {
    // 10-20% behind schedule
    score = 75;
  } else if (estimatedCompletion < expectedCompletion) {
    // Slightly behind schedule
    score = 85;
  } else if (estimatedCompletion >= expectedCompletion) {
    // On track or ahead
    score = 100;
  }

  return score;
};

/**
 * Calculate risk factor score (0-100)
 */
const calculateRiskFactorScore = (risks: any[]): number => {
  if (risks.length === 0) return 100; // No risks = perfect score

  let totalPenalty = 0;

  risks.forEach(risk => {
    const penalty = HEALTH_SCORE_CONFIG.RISK_IMPACT[risk.severity as RiskSeverity] || 0;
    totalPenalty += penalty;
  });

  // Cap the maximum penalty
  totalPenalty = Math.min(totalPenalty, HEALTH_SCORE_CONFIG.MAX_RISK_PENALTY);

  const score = 100 - totalPenalty;

  return Math.max(0, score);
};

/**
 * Calculate time-based completion percentage
 */
const calculateTimeBasedCompletion = (project: any): number => {
  const now = new Date();
  const start = new Date(project.startDate);
  const end = new Date(project.endDate);

  const totalTime = end.getTime() - start.getTime();
  const elapsedTime = now.getTime() - start.getTime();

  if (elapsedTime <= 0) return 0;
  if (elapsedTime >= totalTime) return 100;

  return Math.round((elapsedTime / totalTime) * 100);
};

/**
 * Update project health score
 */
export const updateProjectHealthScore = async (projectId: string): Promise<void> => {
  try {
    const healthScore = await calculateHealthScore(projectId);
    const status = getHealthScoreStatus(healthScore);

    await Project.findByIdAndUpdate(projectId, {
      healthScore,
      status,
      lastHealthScoreUpdate: new Date(),
    });

    logger.info(`Updated health score for project ${projectId}: ${healthScore} (${status})`);
  } catch (error) {
    logger.error('Update project health score error:', error);
    throw error;
  }
};