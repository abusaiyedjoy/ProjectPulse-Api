import User from '../models/User.model';
import { UserRole } from '../config/constants';
import { hashPassword } from '../utils/bcrypt.util';
import logger from '../utils/logger.util';

interface SeedUser {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  phone?: string;
  department?: string;
  position?: string;
  company?: string;
}

export const seedUsers = async () => {
  try {
    // Default password for all demo users
    const defaultPassword = await hashPassword('Password@123');
    
    const users: SeedUser[] = [
      // Admin Users
      {
        name: 'Admin User',
        email: 'admin@projectpulse.com',
        password: defaultPassword,
        role: UserRole.ADMIN,
        phone: '+1234567890',
        department: 'Management',
        position: 'System Administrator',
      },
      {
        name: 'Sarah Johnson',
        email: 'sarah.admin@projectpulse.com',
        password: defaultPassword,
        role: UserRole.ADMIN,
        phone: '+1234567891',
        department: 'Management',
        position: 'Project Manager',
      },
      
      // Employee Users
      {
        name: 'John Smith',
        email: 'john.smith@projectpulse.com',
        password: defaultPassword,
        role: UserRole.EMPLOYEE,
        phone: '+1234567892',
        department: 'Engineering',
        position: 'Senior Developer',
      },
      {
        name: 'Emily Davis',
        email: 'emily.davis@projectpulse.com',
        password: defaultPassword,
        role: UserRole.EMPLOYEE,
        phone: '+1234567893',
        department: 'Engineering',
        position: 'Full Stack Developer',
      },
      {
        name: 'Michael Brown',
        email: 'michael.brown@projectpulse.com',
        password: defaultPassword,
        role: UserRole.EMPLOYEE,
        phone: '+1234567894',
        department: 'Engineering',
        position: 'Backend Developer',
      },
      {
        name: 'Jessica Wilson',
        email: 'jessica.wilson@projectpulse.com',
        password: defaultPassword,
        role: UserRole.EMPLOYEE,
        phone: '+1234567895',
        department: 'Engineering',
        position: 'Frontend Developer',
      },
      {
        name: 'David Lee',
        email: 'david.lee@projectpulse.com',
        password: defaultPassword,
        role: UserRole.EMPLOYEE,
        phone: '+1234567896',
        department: 'Engineering',
        position: 'DevOps Engineer',
      },
      {
        name: 'Amanda Martinez',
        email: 'amanda.martinez@projectpulse.com',
        password: defaultPassword,
        role: UserRole.EMPLOYEE,
        phone: '+1234567897',
        department: 'Design',
        position: 'UI/UX Designer',
      },
      
      // Client Users
      {
        name: 'Robert Taylor',
        email: 'robert.taylor@techcorp.com',
        password: defaultPassword,
        role: UserRole.CLIENT,
        phone: '+1234567898',
        company: 'TechCorp Solutions',
        position: 'CTO',
      },
      {
        name: 'Lisa Anderson',
        email: 'lisa.anderson@innovate.com',
        password: defaultPassword,
        role: UserRole.CLIENT,
        phone: '+1234567899',
        company: 'Innovate Inc',
        position: 'Product Manager',
      },
      {
        name: 'James White',
        email: 'james.white@globaltech.com',
        password: defaultPassword,
        role: UserRole.CLIENT,
        phone: '+1234567800',
        company: 'GlobalTech Industries',
        position: 'VP of Technology',
      },
      {
        name: 'Maria Garcia',
        email: 'maria.garcia@startupco.com',
        password: defaultPassword,
        role: UserRole.CLIENT,
        phone: '+1234567801',
        company: 'StartupCo',
        position: 'Founder & CEO',
      },
      {
        name: 'Thomas Clark',
        email: 'thomas.clark@enterprise.com',
        password: defaultPassword,
        role: UserRole.CLIENT,
        phone: '+1234567802',
        company: 'Enterprise Solutions Ltd',
        position: 'IT Director',
      },
    ];
    
    // Insert users
    const createdUsers = await User.insertMany(users);
    
    logger.info(`✅ Successfully seeded ${createdUsers.length} users`);
    
    // Log demo credentials
    logger.info('\n📝 Demo Login Credentials:');
    logger.info('─────────────────────────────────────────────');
    logger.info('Admin Account:');
    logger.info('  Email: admin@projectpulse.com');
    logger.info('  Password: Password@123');
    logger.info('');
    logger.info('Employee Account:');
    logger.info('  Email: john.smith@projectpulse.com');
    logger.info('  Password: Password@123');
    logger.info('');
    logger.info('Client Account:');
    logger.info('  Email: robert.taylor@techcorp.com');
    logger.info('  Password: Password@123');
    logger.info('─────────────────────────────────────────────\n');
    
    return createdUsers;
  } catch (error) {
    logger.error('❌ Error seeding users:', error);
    throw error;
  }
};

// Function to get users by role
export const getUsersByRole = async (role: UserRole) => {
  return User.find({ role });
};

// Function to get random user by role
export const getRandomUserByRole = async (role: UserRole) => {
  const users = await User.find({ role });
  return users[Math.floor(Math.random() * users.length)];
};

// Function to get multiple random users by role
export const getRandomUsersByRole = async (role: UserRole, count: number) => {
  const users = await User.find({ role });
  const shuffled = users.sort(() => 0.5 - Math.random());
  return shuffled.slice(0, Math.min(count, users.length));
};