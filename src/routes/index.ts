import { Router } from 'express';
import authRoutes from './auth.routes';
import userRoutes from './user.routes';
import projectRoutes from './project.routes';
import checkinRoutes from './checkin.routes';
import feedbackRoutes from './feedback.routes';
import riskRoutes from './risk.routes';
import dashboardRoutes from './dashboard.routes';
import timelineRoutes from './timeline.routes';
import analyticsRoutes from './analytics.routes';
import healthScoreRoutes from './healthScore.routes';
import notificationRoutes from './notification.routes';

const router = Router();

/**
 * API Routes
 */
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/projects', projectRoutes);
router.use('/checkins', checkinRoutes);
router.use('/feedback', feedbackRoutes);
router.use('/risks', riskRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/timeline', timelineRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/health-score', healthScoreRoutes);
router.use('/notifications', notificationRoutes);

/**
 * API Info Route
 */
router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'ProjectPulse API',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      users: '/api/users',
      projects: '/api/projects',
      checkins: '/api/checkins',
      feedback: '/api/feedback',
      risks: '/api/risks',
      dashboard: '/api/dashboard',
      timeline: '/api/timeline',
      analytics: '/api/analytics',
      healthScore: '/api/health-score',
      notifications: '/api/notifications',
    },
    documentation: 'https://github.com/your-repo/projectpulse',
  });
});

export default router;