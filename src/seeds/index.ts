import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase } from '../config/database';
import { seedUsers } from './user.seed';
import { seedProjects } from './project.seed';
import { seedDemoData } from './demo.seed';
import logger from '../utils/logger.util';

// Clear all collections
const clearDatabase = async () => {
  try {
    const db = mongoose.connection.db;
    if (!db) {
      throw new Error('Database connection is not established.');
    }
    const collections = await db.collections();
    for (const collection of collections) {
      await collection.deleteMany({});
    }
    logger.info('✅ Database cleared successfully');
  } catch (error) {
    logger.error('❌ Error clearing database:', error);
    throw error;
  }
};

// Seed basic data (users and projects only)
export const seedBasicData = async () => {
  try {
    logger.info('🌱 Starting basic data seeding...');

    await clearDatabase();

    const users = await seedUsers();
    logger.info(`✅ Seeded ${users.length} users`);

    const projects = await seedProjects(users);
    logger.info(`✅ Seeded ${projects.length} projects`);

    logger.info('✅ Basic data seeding completed successfully!');

    return { users, projects };
  } catch (error) {
    logger.error('❌ Error in basic data seeding:', error);
    throw error;
  }
};

// Seed complete demo data (including check-ins, feedback, risks, timeline)
export const seedCompleteData = async () => {
  try {
    logger.info('🌱 Starting complete demo data seeding...');

    await clearDatabase();

    const data = await seedDemoData();

    logger.info('✅ Complete demo data seeding finished!');
    logger.info(`
      📊 Seeded Data Summary:
      - Users: ${data.users.length}
      - Projects: ${data.projects.length}
      - Check-ins: ${data.checkIns.length}
      - Feedback: ${data.feedback.length}
      - Risks: ${data.risks.length}
      - Timeline entries: ${data.timeline.length}
    `);

    return data;
  } catch (error) {
    logger.error('❌ Error in complete data seeding:', error);
    throw error;
  }
};

// Main seed function
const runSeed = async () => {
  try {
    // Connect to database
    await connectDatabase();

    // Get seed type from command line argument
    const seedType = process.argv[2] || 'complete';

    if (seedType === 'basic') {
      await seedBasicData();
    } else if (seedType === 'complete' || seedType === 'demo') {
      await seedCompleteData();
    } else {
      logger.error(`Unknown seed type: ${seedType}`);
      logger.info('Usage: npm run seed [basic|complete|demo]');
      process.exit(1);
    }

    // Disconnect from database
    await disconnectDatabase();

    logger.info('🎉 Seeding process completed successfully!');
    process.exit(0);
  } catch (error) {
    logger.error('❌ Seeding process failed:', error);
    await disconnectDatabase();
    process.exit(1);
  }
};

// Run seed if this file is executed directly
if (require.main === module) {
  runSeed();
}

export default runSeed;