import nodemailer from 'nodemailer';
import {
  EMAIL_HOST,
  EMAIL_PORT,
  EMAIL_USER,
  EMAIL_PASSWORD,
  EMAIL_FROM,
  FRONTEND_URL,
  NODE_ENV,
} from '../config/env';
import logger from '../utils/logger.util';

// Create email transporter
const createTransporter = () => {
  if (!EMAIL_HOST || !EMAIL_USER || !EMAIL_PASSWORD) {
    logger.warn('Email configuration is incomplete. Email service disabled.');
    return null;
  }

  return nodemailer.createTransport({
    host: EMAIL_HOST,
    port: EMAIL_PORT,
    secure: EMAIL_PORT === 465, // true for 465, false for other ports
    auth: {
      user: EMAIL_USER,
      pass: EMAIL_PASSWORD,
    },
  });
};

const transporter = createTransporter();

/**
 * Send email
 */
const sendEmail = async (
  to: string,
  subject: string,
  html: string,
  text?: string
): Promise<boolean> => {
  try {
    if (!transporter) {
      logger.warn('Email transporter not configured. Skipping email send.');
      return false;
    }

    const mailOptions = {
      from: EMAIL_FROM,
      to,
      subject,
      html,
      text: text || html.replace(/<[^>]*>/g, ''), // Strip HTML for text version
    };

    const info = await transporter.sendMail(mailOptions);

    logger.info(`Email sent to ${to}: ${info.messageId}`);
    return true;
  } catch (error) {
    logger.error(`Failed to send email to ${to}:`, error);
    return false;
  }
};

/**
 * Send check-in reminder email
 */
export const sendCheckInReminderEmail = async (
  employeeEmail: string,
  employeeName: string,
  projectName: string,
  projectId: string
): Promise<boolean> => {
  try {
    const subject = `Weekly Check-in Reminder: ${projectName}`;
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #4F46E5; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
          .content { background-color: #f9fafb; padding: 30px; border-radius: 0 0 5px 5px; }
          .button { display: inline-block; background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
          .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>ProjectPulse</h1>
          </div>
          <div class="content">
            <h2>Weekly Check-in Reminder</h2>
            <p>Hi ${employeeName},</p>
            <p>This is a friendly reminder to submit your weekly check-in for the project <strong>${projectName}</strong>.</p>
            <p>Your check-in helps the team stay informed about:</p>
            <ul>
              <li>Progress made this week</li>
              <li>Current confidence level</li>
              <li>Any blockers or challenges</li>
              <li>Estimated completion percentage</li>
            </ul>
            <p>Click the button below to submit your check-in:</p>
            <a href="${FRONTEND_URL}/projects/${projectId}/checkin" class="button">Submit Check-in</a>
            <p>Thank you for keeping the team updated!</p>
          </div>
          <div class="footer">
            <p>This is an automated message from ProjectPulse</p>
            <p>&copy; ${new Date().getFullYear()} ProjectPulse. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return await sendEmail(employeeEmail, subject, html);
  } catch (error) {
    logger.error('Send check-in reminder email error:', error);
    return false;
  }
};

/**
 * Send feedback reminder email
 */
export const sendFeedbackReminderEmail = async (
  clientEmail: string,
  clientName: string,
  projectName: string,
  projectId: string
): Promise<boolean> => {
  try {
    const subject = `Weekly Feedback Reminder: ${projectName}`;
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #4F46E5; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
          .content { background-color: #f9fafb; padding: 30px; border-radius: 0 0 5px 5px; }
          .button { display: inline-block; background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
          .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>ProjectPulse</h1>
          </div>
          <div class="content">
            <h2>Weekly Feedback Reminder</h2>
            <p>Hi ${clientName},</p>
            <p>We'd love to hear your feedback on the progress of <strong>${projectName}</strong> this week.</p>
            <p>Your feedback helps us:</p>
            <ul>
              <li>Understand your satisfaction level</li>
              <li>Improve communication</li>
              <li>Address any concerns promptly</li>
              <li>Maintain project quality</li>
            </ul>
            <p>Click the button below to submit your feedback:</p>
            <a href="${FRONTEND_URL}/projects/${projectId}/feedback" class="button">Submit Feedback</a>
            <p>Your input is valuable to us. Thank you!</p>
          </div>
          <div class="footer">
            <p>This is an automated message from ProjectPulse</p>
            <p>&copy; ${new Date().getFullYear()} ProjectPulse. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return await sendEmail(clientEmail, subject, html);
  } catch (error) {
    logger.error('Send feedback reminder email error:', error);
    return false;
  }
};

/**
 * Send risk alert email
 */
export const sendRiskAlertEmail = async (
  recipientEmail: string,
  recipientName: string,
  projectName: string,
  riskTitle: string,
  riskSeverity: string,
  projectId: string
): Promise<boolean> => {
  try {
    const subject = `${riskSeverity.toUpperCase()} Risk Alert: ${projectName}`;
    
    const severityColor = {
      high: '#DC2626',
      medium: '#F59E0B',
      low: '#10B981',
    }[riskSeverity.toLowerCase()] || '#6B7280';

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: ${severityColor}; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
          .content { background-color: #f9fafb; padding: 30px; border-radius: 0 0 5px 5px; }
          .alert-box { background-color: #FEF2F2; border-left: 4px solid ${severityColor}; padding: 15px; margin: 20px 0; }
          .button { display: inline-block; background-color: ${severityColor}; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
          .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>⚠️ Risk Alert</h1>
          </div>
          <div class="content">
            <h2>${riskSeverity.toUpperCase()} Risk Reported</h2>
            <p>Hi ${recipientName},</p>
            <p>A <strong>${riskSeverity}</strong> severity risk has been reported on project <strong>${projectName}</strong>.</p>
            <div class="alert-box">
              <strong>Risk:</strong> ${riskTitle}
            </div>
            <p>Please review this risk and take appropriate action to mitigate it.</p>
            <a href="${FRONTEND_URL}/projects/${projectId}/risks" class="button">View Risk Details</a>
            <p>Prompt attention to this matter is appreciated.</p>
          </div>
          <div class="footer">
            <p>This is an automated message from ProjectPulse</p>
            <p>&copy; ${new Date().getFullYear()} ProjectPulse. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return await sendEmail(recipientEmail, subject, html);
  } catch (error) {
    logger.error('Send risk alert email error:', error);
    return false;
  }
};

/**
 * Send project assignment email
 */
export const sendProjectAssignmentEmail = async (
  recipientEmail: string,
  recipientName: string,
  projectName: string,
  role: string,
  projectId: string
): Promise<boolean> => {
  try {
    const subject = `You've been assigned to: ${projectName}`;
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #4F46E5; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
          .content { background-color: #f9fafb; padding: 30px; border-radius: 0 0 5px 5px; }
          .button { display: inline-block; background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
          .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>ProjectPulse</h1>
          </div>
          <div class="content">
            <h2>New Project Assignment</h2>
            <p>Hi ${recipientName},</p>
            <p>You have been assigned to a new project: <strong>${projectName}</strong></p>
            <p>Your role: <strong>${role}</strong></p>
            <p>You can now access this project and start contributing.</p>
            <a href="${FRONTEND_URL}/projects/${projectId}" class="button">View Project</a>
            <p>Welcome to the team!</p>
          </div>
          <div class="footer">
            <p>This is an automated message from ProjectPulse</p>
            <p>&copy; ${new Date().getFullYear()} ProjectPulse. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return await sendEmail(recipientEmail, subject, html);
  } catch (error) {
    logger.error('Send project assignment email error:', error);
    return false;
  }
};

/**
 * Send issue flagged email
 */
export const sendIssueFlaggedEmail = async (
  recipientEmail: string,
  recipientName: string,
  projectName: string,
  clientName: string,
  projectId: string
): Promise<boolean> => {
  try {
    const subject = `Issue Flagged: ${projectName}`;
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #DC2626; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
          .content { background-color: #f9fafb; padding: 30px; border-radius: 0 0 5px 5px; }
          .alert-box { background-color: #FEE2E2; border-left: 4px solid #DC2626; padding: 15px; margin: 20px 0; }
          .button { display: inline-block; background-color: #DC2626; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
          .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🚩 Issue Flagged</h1>
          </div>
          <div class="content">
            <h2>Client Issue Report</h2>
            <p>Hi ${recipientName},</p>
            <div class="alert-box">
              <p><strong>${clientName}</strong> has flagged an issue on project <strong>${projectName}</strong>.</p>
            </div>
            <p>This requires your immediate attention. Please review the client's feedback and take appropriate action.</p>
            <a href="${FRONTEND_URL}/projects/${projectId}/feedback" class="button">View Feedback</a>
            <p>Addressing client concerns promptly helps maintain trust and project success.</p>
          </div>
          <div class="footer">
            <p>This is an automated message from ProjectPulse</p>
            <p>&copy; ${new Date().getFullYear()} ProjectPulse. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return await sendEmail(recipientEmail, subject, html);
  } catch (error) {
    logger.error('Send issue flagged email error:', error);
    return false;
  }
};

/**
 * Send project status change email
 */
export const sendProjectStatusChangeEmail = async (
  recipientEmail: string,
  recipientName: string,
  projectName: string,
  oldStatus: string,
  newStatus: string,
  projectId: string
): Promise<boolean> => {
  try {
    const subject = `Project Status Update: ${projectName}`;
    
    const statusColors: Record<string, string> = {
      on_track: '#10B981',
      at_risk: '#F59E0B',
      critical: '#DC2626',
      completed: '#6366F1',
    };

    const color = statusColors[newStatus.toLowerCase()] || '#6B7280';

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: ${color}; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
          .content { background-color: #f9fafb; padding: 30px; border-radius: 0 0 5px 5px; }
          .status-box { background-color: #EEF2FF; border-left: 4px solid ${color}; padding: 15px; margin: 20px 0; }
          .button { display: inline-block; background-color: ${color}; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
          .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>ProjectPulse</h1>
          </div>
          <div class="content">
            <h2>Project Status Changed</h2>
            <p>Hi ${recipientName},</p>
            <p>The status of <strong>${projectName}</strong> has been updated.</p>
            <div class="status-box">
              <p><strong>Previous Status:</strong> ${oldStatus.replace(/_/g, ' ').toUpperCase()}</p>
              <p><strong>New Status:</strong> ${newStatus.replace(/_/g, ' ').toUpperCase()}</p>
            </div>
            <p>You can view the updated project details by clicking the button below.</p>
            <a href="${FRONTEND_URL}/projects/${projectId}" class="button">View Project</a>
          </div>
          <div class="footer">
            <p>This is an automated message from ProjectPulse</p>
            <p>&copy; ${new Date().getFullYear()} ProjectPulse. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return await sendEmail(recipientEmail, subject, html);
  } catch (error) {
    logger.error('Send project status change email error:', error);
    return false;
  }
};

/**
 * Test email configuration
 */
export const testEmailConfiguration = async (
  testEmail: string
): Promise<boolean> => {
  try {
    if (!transporter) {
      logger.error('Email transporter not configured');
      return false;
    }

    const subject = 'ProjectPulse Email Test';
    const html = `
      <h2>Email Configuration Test</h2>
      <p>This is a test email from ProjectPulse.</p>
      <p>If you received this, your email configuration is working correctly!</p>
      <p>Timestamp: ${new Date().toISOString()}</p>
    `;

    return await sendEmail(testEmail, subject, html);
  } catch (error) {
    logger.error('Test email configuration error:', error);
    return false;
  }
};

export default {
  sendCheckInReminderEmail,
  sendFeedbackReminderEmail,
  sendRiskAlertEmail,
  sendProjectAssignmentEmail,
  sendIssueFlaggedEmail,
  sendProjectStatusChangeEmail,
  testEmailConfiguration,
};