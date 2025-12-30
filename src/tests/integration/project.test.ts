import request from 'supertest';
import app from '../../src/app';
import { connectDatabase, disconnectDatabase } from '../../src/config/database';
import User from '../../src/models/User.model';
import Project from '../../src/models/Project.model';
import { hashPassword } from '../../src/utils/bcrypt.util';
import { ProjectStatus } from '../../src/config/constants';

describe('Project API Integration Tests', () => {
  let adminToken: string;
  let employeeToken: string;
  let clientToken: string;
  let adminId: string;
  let employeeId: string;
  let clientId: string;

  beforeAll(async () => {
    await connectDatabase();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  beforeEach(async () => {
    await User.deleteMany({});
    await Project.deleteMany({});

    const password = await hashPassword('Password@123');

    // Create admin user
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@test.com',
      password,
      role: 'admin',
    });
    adminId = admin._id.toString();

    // Create employee user
    const employee = await User.create({
      name: 'Employee User',
      email: 'employee@test.com',
      password,
      role: 'employee',
    });
    employeeId = employee._id.toString();

    // Create client user
    const client = await User.create({
      name: 'Client User',
      email: 'client@test.com',
      password,
      role: 'client',
    });
    clientId = client._id.toString();

    // Login users
    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@test.com', password: 'Password@123' });
    adminToken = adminLogin.body.data.accessToken;

    const employeeLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'employee@test.com', password: 'Password@123' });
    employeeToken = employeeLogin.body.data.accessToken;

    const clientLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'client@test.com', password: 'Password@123' });
    clientToken = clientLogin.body.data.accessToken;
  });

  describe('POST /api/projects', () => {
    it('should create project as admin', async () => {
      const projectData = {
        name: 'Test Project',
        description: 'This is a test project for integration testing',
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        clientId: clientId,
        employeeIds: [employeeId],
      };

      const response = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(projectData);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe(projectData.name);
    });

    it('should fail to create project as employee', async () => {
      const projectData = {
        name: 'Test Project',
        description: 'This is a test project',
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        clientId: clientId,
        employeeIds: [employeeId],
      };

      const response = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send(projectData);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });

    it('should fail with invalid date range', async () => {
      const projectData = {
        name: 'Test Project',
        description: 'This is a test project',
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
        clientId: clientId,
        employeeIds: [employeeId],
      };

      const response = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(projectData);

      expect(response.status).toBe(422);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/projects', () => {
    beforeEach(async () => {
      await Project.create({
        name: 'Test Project 1',
        description: 'Description for test project 1',
        startDate: new Date(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        clientId: clientId,
        employeeIds: [employeeId],
        status: ProjectStatus.ON_TRACK,
      });

      await Project.create({
        name: 'Test Project 2',
        description: 'Description for test project 2',
        startDate: new Date(),
        endDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
        clientId: clientId,
        employeeIds: [employeeId],
        status: ProjectStatus.AT_RISK,
      });
    });

    it('should get all projects as admin', async () => {
      const response = await request(app)
        .get('/api/projects')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.length).toBeGreaterThanOrEqual(2);
    });

    it('should get only assigned projects as employee', async () => {
      const response = await request(app)
        .get('/api/projects')
        .set('Authorization', `Bearer ${employeeToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.length).toBeGreaterThanOrEqual(1);
    });

    it('should get only client projects as client', async () => {
      const response = await request(app)
        .get('/api/projects')
        .set('Authorization', `Bearer ${clientToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('GET /api/projects/:id', () => {
    let projectId: string;

    beforeEach(async () => {
      const project = await Project.create({
        name: 'Test Project',
        description: 'Description for test project',
        startDate: new Date(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        clientId: clientId,
        employeeIds: [employeeId],
        status: ProjectStatus.ON_TRACK,
      });
      projectId = project._id.toString();
    });

    it('should get project by id as admin', async () => {
      const response = await request(app)
        .get(`/api/projects/${projectId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe('Test Project');
    });

    it('should get project by id as assigned employee', async () => {
      const response = await request(app)
        .get(`/api/projects/${projectId}`)
        .set('Authorization', `Bearer ${employeeToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    it('should fail with invalid project id', async () => {
      const response = await request(app)
        .get('/api/projects/invalid_id')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(422);
      expect(response.body.success).toBe(false);
    });
  });

  describe('PUT /api/projects/:id', () => {
    let projectId: string;

    beforeEach(async () => {
      const project = await Project.create({
        name: 'Test Project',
        description: 'Description for test project',
        startDate: new Date(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        clientId: clientId,
        employeeIds: [employeeId],
        status: ProjectStatus.ON_TRACK,
      });
      projectId = project._id.toString();
    });

    it('should update project as admin', async () => {
      const response = await request(app)
        .put(`/api/projects/${projectId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Updated Project Name',
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe('Updated Project Name');
    });

    it('should fail to update project as employee', async () => {
      const response = await request(app)
        .put(`/api/projects/${projectId}`)
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({
          name: 'Updated Project Name',
        });

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });
  });

  describe('DELETE /api/projects/:id', () => {
    let projectId: string;

    beforeEach(async () => {
      const project = await Project.create({
        name: 'Test Project',
        description: 'Description for test project',
        startDate: new Date(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        clientId: clientId,
        employeeIds: [employeeId],
        status: ProjectStatus.ON_TRACK,
      });
      projectId = project._id.toString();
    });

    it('should delete project as admin', async () => {
      const response = await request(app)
        .delete(`/api/projects/${projectId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);

      const deletedProject = await Project.findById(projectId);
      expect(deletedProject).toBeNull();
    });

    it('should fail to delete project as employee', async () => {
      const response = await request(app)
        .delete(`/api/projects/${projectId}`)
        .set('Authorization', `Bearer ${employeeToken}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });
  });
});