import Project from '../models/Project.model';
import { ProjectStatus, UserRole } from '../config/constants';
import { getUsersByRole } from './user.seed';
import logger from '../utils/logger.util';

interface SeedProject {
  name: string;
  description: string;
  startDate: Date;
  endDate: Date;
  status: ProjectStatus;
  clientId: string;
  employeeIds: string[];
}

export const seedProjects = async (users: any[]) => {
  try {
    // Get users by role
    const clients = users.filter(u => u.role === UserRole.CLIENT);
    const employees = users.filter(u => u.role === UserRole.EMPLOYEE);
    
    if (clients.length === 0 || employees.length === 0) {
      throw new Error('Not enough users to create projects');
    }
    
    // Helper function to get date relative to today
    const getDate = (daysOffset: number): Date => {
      const date = new Date();
      date.setDate(date.getDate() + daysOffset);
      return date;
    };
    
    // Helper function to get random employees
    const getRandomEmployees = (count: number) => {
      const shuffled = [...employees].sort(() => 0.5 - Math.random());
      return shuffled.slice(0, Math.min(count, employees.length)).map(e => e._id);
    };
    
    const projects: SeedProject[] = [
      // Project 1: E-commerce Platform (On Track)
      {
        name: 'E-commerce Platform Redesign',
        description: 'Complete redesign of the existing e-commerce platform with modern UI/UX, improved performance, and new features including AI-powered recommendations and real-time inventory management.',
        startDate: getDate(-60), // Started 60 days ago
        endDate: getDate(30), // Ends in 30 days
        status: ProjectStatus.ON_TRACK,
        clientId: clients[0]._id,
        employeeIds: getRandomEmployees(4),
      },
      
      // Project 2: Mobile Banking App (At Risk)
      {
        name: 'Mobile Banking Application',
        description: 'Development of a comprehensive mobile banking application for iOS and Android with features like bill payments, fund transfers, investment tracking, and biometric authentication.',
        startDate: getDate(-45), // Started 45 days ago
        endDate: getDate(45), // Ends in 45 days
        status: ProjectStatus.AT_RISK,
        clientId: clients[1]._id,
        employeeIds: getRandomEmployees(5),
      },
      
      // Project 3: CRM System (Critical)
      {
        name: 'Custom CRM System',
        description: 'Building a custom Customer Relationship Management system tailored to the client\'s specific business processes, including lead management, sales pipeline, and customer analytics.',
        startDate: getDate(-75), // Started 75 days ago
        endDate: getDate(15), // Ends in 15 days
        status: ProjectStatus.CRITICAL,
        clientId: clients[2]._id,
        employeeIds: getRandomEmployees(3),
      },
      
      // Project 4: Healthcare Portal (On Track)
      {
        name: 'Healthcare Patient Portal',
        description: 'Development of a secure patient portal for healthcare providers, enabling patients to view medical records, schedule appointments, communicate with doctors, and access test results.',
        startDate: getDate(-30), // Started 30 days ago
        endDate: getDate(60), // Ends in 60 days
        status: ProjectStatus.ON_TRACK,
        clientId: clients[3]._id,
        employeeIds: getRandomEmployees(4),
      },
      
      // Project 5: Analytics Dashboard (At Risk)
      {
        name: 'Business Analytics Dashboard',
        description: 'Creation of an advanced analytics dashboard with real-time data visualization, predictive analytics, and customizable reports for business intelligence and decision-making.',
        startDate: getDate(-50), // Started 50 days ago
        endDate: getDate(40), // Ends in 40 days
        status: ProjectStatus.AT_RISK,
        clientId: clients[4]._id,
        employeeIds: getRandomEmployees(3),
      },
      
      // Project 6: Inventory Management (On Track)
      {
        name: 'Warehouse Inventory Management System',
        description: 'Development of a comprehensive inventory management system with barcode scanning, automated reordering, real-time stock tracking, and integration with existing ERP systems.',
        startDate: getDate(-40), // Started 40 days ago
        endDate: getDate(50), // Ends in 50 days
        status: ProjectStatus.ON_TRACK,
        clientId: clients[0]._id,
        employeeIds: getRandomEmployees(3),
      },
      
      // Project 7: Social Media Platform (Completed)
      {
        name: 'Corporate Social Media Platform',
        description: 'Internal social media platform for enterprise communication, collaboration, and knowledge sharing among employees across different departments and locations.',
        startDate: getDate(-120), // Started 120 days ago
        endDate: getDate(-10), // Ended 10 days ago
        status: ProjectStatus.COMPLETED,
        clientId: clients[1]._id,
        employeeIds: getRandomEmployees(4),
      },
      
      // Project 8: Learning Management System (On Track)
      {
        name: 'Online Learning Management System',
        description: 'Building a comprehensive LMS with course creation tools, student progress tracking, interactive assessments, video streaming, and certification management.',
        startDate: getDate(-25), // Started 25 days ago
        endDate: getDate(65), // Ends in 65 days
        status: ProjectStatus.ON_TRACK,
        clientId: clients[2]._id,
        employeeIds: getRandomEmployees(4),
      },
    ];
    
    // Insert projects
    const createdProjects = await Project.insertMany(projects);
    
    logger.info(`✅ Successfully seeded ${createdProjects.length} projects`);
    
    // Log project summary
    logger.info('\n📊 Project Status Summary:');
    logger.info('─────────────────────────────────────────────');
    const statusCounts = createdProjects.reduce((acc, p) => {
      acc[p.status] = (acc[p.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    Object.entries(statusCounts).forEach(([status, count]) => {
      logger.info(`  ${status}: ${count} project(s)`);
    });
    logger.info('─────────────────────────────────────────────\n');
    
    return createdProjects;
  } catch (error) {
    logger.error('❌ Error seeding projects:', error);
    throw error;
  }
};

// Function to get projects by status
export const getProjectsByStatus = async (status: ProjectStatus) => {
  return Project.find({ status });
};

// Function to get random project
export const getRandomProject = async () => {
  const projects = await Project.find();
  return projects[Math.floor(Math.random() * projects.length)];
};

// Function to get active projects (not completed)
export const getActiveProjects = async () => {
  return Project.find({ status: { $ne: ProjectStatus.COMPLETED } });
};