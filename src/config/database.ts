import mongoose from 'mongoose';
import { MONGODB_URI, NODE_ENV } from './env';
import logger from '../utils/logger.util';

export const connectDatabase = async (): Promise<void> => {
  try {
    const options: mongoose.ConnectOptions = {
      autoIndex: NODE_ENV === 'development', // Auto-create indexes in dev only
      maxPoolSize: 10, // Maximum number of connections in pool
      minPoolSize: 5,  // Minimum number of connections
      serverSelectionTimeoutMS: 5000, // Timeout for server selection
      socketTimeoutMS: 45000, // Socket timeout
      family: 4, // Use IPv4
    };

    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI, options);

    logger.info('✅ MongoDB connected successfully');
    logger.info(`📦 Database: ${mongoose.connection.name}`);

    // Connection event listeners
    mongoose.connection.on('connected', () => {
      logger.info('Mongoose connected to MongoDB');
    });

    mongoose.connection.on('error', (error) => {
      logger.error('Mongoose connection error:', error);
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('Mongoose disconnected from MongoDB');
    });

    // Indexes logging in development
    if (NODE_ENV === 'development') {
      mongoose.connection.on('index', (index) => {
        logger.info('Index created:', index);
      });
    }

  } catch (error) {
    logger.error('❌ MongoDB connection failed:', error);

    // Retry connection after 5 seconds
    logger.info('Retrying connection in 5 seconds...');
    setTimeout(connectDatabase, 5000);
  }
};

// Function to close database connection
export const disconnectDatabase = async (): Promise<void> => {
  try {
    await mongoose.connection.close();
    logger.info('MongoDB connection closed');
  } catch (error) {
    logger.error('Error closing MongoDB connection:', error);
    throw error;
  }
};

// Function to check database health
export const checkDatabaseHealth = async (): Promise<boolean> => {
  try {
    if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
      // Ping the database
      await mongoose.connection.db.admin().ping();
      return true;
    }
    return false;
  } catch (error) {
    logger.error('Database health check failed:', error);
    return false;
  }
};