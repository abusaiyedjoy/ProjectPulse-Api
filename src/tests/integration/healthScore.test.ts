import { calculateHealthScore } from '../../src/services/healthScore.service';
import { connectDatabase, disconnectDatabase } from '../../src/config/database';
import User from '../../src/models/User.model';
import Project from '../../src/models/Project.model';
import CheckIn from '../../src/models/CheckIn.model';
import Feedback from '../../src/models/Feedback.model';
import Risk from '../../src/models/Risk.model';
import { ProjectStatus, RiskSeverity } from '../../src/config/constants';

describe('Health Score Calculation Tests', () => {
  let projectId: string;
  let clientId: string;
  let employeeId: string;

  beforeAll(async () => {
    await connectDatabase();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  beforeEach(async () => {
    await User.deleteMany({});
    await Project.deleteMany({});
    await CheckIn.deleteMany({});
    await Feedback.deleteMany({});
    await Risk.deleteMany({});

    // Create test users
    const client = await User.create({
      name: 'Test Client',
      email: 'client@test.com',
      password: 'hashedpassword',
      role: 'client',
    });
    clientId = client._id.toString();

    const employee = await User.create({
      name: 'Test Employee',
      email: 'employee@test.com',
      password: 'hashedpassword',
      role: 'employee',
    });
    employeeId = employee._id.toString();

    // Create test project
    const project = await Project.create({
      name: 'Test Project',
      description: 'Test project for health score calculation',
      startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      clientId: clientId,
      employeeIds: [employeeId],
      status: ProjectStatus.ON_TRACK,
    });
    projectId = project._id.toString();
  });

  describe('Health Score with High Satisfaction', () => {
    it('should calculate high health score with positive metrics', async () => {
      // Create positive check-ins
      await CheckIn.create({
        projectId,
        employeeId,
        weekStartDate: new Date(),
        progressSummary: 'Great progress this week',
        confidenceLevel: 5,
        estimatedCompletion: 80,
      });

      // Create positive feedback
      await Feedback.create({
        projectId,
        clientId,
        weekStartDate: new Date(),
        satisfactionRating: 5,
        communicationRating: 5,
        issueFlag: false,
      });

      const healthScore = await calculateHealthScore(projectId);

      expect(healthScore).toBeGreaterThanOrEqual(80);
      expect(healthScore).toBeLessThanOrEqual(100);
    });
  });

  describe('Health Score with Low Satisfaction', () => {
    it('should calculate low health score with negative metrics', async () => {
      // Create negative check-ins
      await CheckIn.create({
        projectId,
        employeeId,
        weekStartDate: new Date(),
        progressSummary: 'Facing many challenges',
        confidenceLevel: 2,
        estimatedCompletion: 30,
      });

      // Create negative feedback
      await Feedback.create({
        projectId,
        clientId,
        weekStartDate: new Date(),
        satisfactionRating: 2,
        communicationRating: 2,
        issueFlag: true,
      });

      // Create high severity risk
      await Risk.create({
        projectId,
        reportedBy: employeeId,
        title: 'Critical issue',
        description: 'This is a critical issue',
        severity: RiskSeverity.HIGH,
        status: 'open',
      });

      const healthScore = await calculateHealthScore(projectId);

      expect(healthScore).toBeLessThan(60);
    });
  });

  describe('Health Score with Mixed Metrics', () => {
    it('should calculate moderate health score with mixed metrics', async () => {
      // Create mixed check-ins
      await CheckIn.create({
        projectId,
        employeeId,
        weekStartDate: new Date(),
        progressSummary: 'Decent progress',
        confidenceLevel: 3,
        estimatedCompletion: 50,
      });

      // Create mixed feedback
      await Feedback.create({
        projectId,
        clientId,
        weekStartDate: new Date(),
        satisfactionRating: 3,
        communicationRating: 4,
        issueFlag: false,
      });

      // Create medium severity risk
      await Risk.create({
        projectId,
        reportedBy: employeeId,
        title: 'Medium issue',
        description: 'This is a medium severity issue',
        severity: RiskSeverity.MEDIUM,
        status: 'open',
      });

      const healthScore = await calculateHealthScore(projectId);

      expect(healthScore).toBeGreaterThanOrEqual(60);
      expect(healthScore).toBeLessThan(80);
    });
  });

  describe('Health Score with No Data', () => {
    it('should return default health score with no check-ins or feedback', async () => {
      const healthScore = await calculateHealthScore(projectId);

      // Should return default score (100) when no data exists
      expect(healthScore).toBe(100);
    });
  });

  describe('Health Score with Multiple Risks', () => {
    it('should decrease health score with multiple high risks', async () => {
      // Create positive check-ins and feedback
      await CheckIn.create({
        projectId,
        employeeId,
        weekStartDate: new Date(),
        progressSummary: 'Good progress',
        confidenceLevel: 4,
        estimatedCompletion: 70,
      });

      await Feedback.create({
        projectId,
        clientId,
        weekStartDate: new Date(),
        satisfactionRating: 4,
        communicationRating: 4,
        issueFlag: false,
      });

      // Create multiple high severity risks
      await Risk.create({
        projectId,
        reportedBy: employeeId,
        title: 'Critical issue 1',
        description: 'First critical issue',
        severity: RiskSeverity.HIGH,
        status: 'open',
      });

      await Risk.create({
        projectId,
        reportedBy: employeeId,
        title: 'Critical issue 2',
        description: 'Second critical issue',
        severity: RiskSeverity.HIGH,
        status: 'open',
      });

      const healthScore = await calculateHealthScore(projectId);

      // Multiple high risks should significantly decrease health score
      expect(healthScore).toBeLessThan(70);
    });
  });

  describe('Health Score Trend Over Time', () => {
    it('should reflect improvement in health score over weeks', async () => {
      // Week 1 - Poor metrics
      await CheckIn.create({
        projectId,
        employeeId,
        weekStartDate: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
        progressSummary: 'Struggling',
        confidenceLevel: 2,
        estimatedCompletion: 20,
      });

      await Feedback.create({
        projectId,
        clientId,
        weekStartDate: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
        satisfactionRating: 2,
        communicationRating: 2,
        issueFlag: true,
      });

      const earlyScore = await calculateHealthScore(projectId);

      // Week 2 - Improved metrics
      await CheckIn.create({
        projectId,
        employeeId,
        weekStartDate: new Date(),
        progressSummary: 'Much better progress',
        confidenceLevel: 4,
        estimatedCompletion: 60,
      });

      await Feedback.create({
        projectId,
        clientId,
        weekStartDate: new Date(),
        satisfactionRating: 4,
        communicationRating: 5,
        issueFlag: false,
      });

      const laterScore = await calculateHealthScore(projectId);

      // Later score should be higher due to recent improvements
      expect(laterScore).toBeGreaterThan(earlyScore);
    });
  });
});