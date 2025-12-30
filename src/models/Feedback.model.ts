import mongoose, { Schema, Document, Model } from 'mongoose';
import { RATING_MIN, RATING_MAX } from '../config/constants';

export interface IFeedback extends Document {
  projectId: mongoose.Types.ObjectId;
  clientId: mongoose.Types.ObjectId;
  weekStartDate: Date;
  satisfactionRating: number;
  communicationRating: number;
  comments?: string;
  issueFlag: boolean;
  submittedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const feedbackSchema = new Schema<IFeedback>(
  {
    projectId: {
      type: Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Project ID is required'],
    },
    clientId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Client ID is required'],
    },
    weekStartDate: {
      type: Date,
      required: [true, 'Week start date is required'],
    },
    satisfactionRating: {
      type: Number,
      required: [true, 'Satisfaction rating is required'],
      min: [RATING_MIN, `Rating must be at least ${RATING_MIN}`],
      max: [RATING_MAX, `Rating cannot exceed ${RATING_MAX}`],
    },
    communicationRating: {
      type: Number,
      required: [true, 'Communication rating is required'],
      min: [RATING_MIN, `Rating must be at least ${RATING_MIN}`],
      max: [RATING_MAX, `Rating cannot exceed ${RATING_MAX}`],
    },
    comments: {
      type: String,
      trim: true,
      maxlength: [2000, 'Comments cannot exceed 2000 characters'],
    },
    issueFlag: {
      type: Boolean,
      default: false,
    },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: function (doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      virtuals: true,
    },
  }
);

// Indexes
feedbackSchema.index({ projectId: 1, weekStartDate: -1 });
feedbackSchema.index({ clientId: 1, weekStartDate: -1 });
feedbackSchema.index({ projectId: 1, clientId: 1, weekStartDate: 1 }, { unique: true });
feedbackSchema.index({ submittedAt: -1 });
feedbackSchema.index({ issueFlag: 1 });
feedbackSchema.index({ satisfactionRating: 1 });

// Virtual for project details
feedbackSchema.virtual('project', {
  ref: 'Project',
  localField: 'projectId',
  foreignField: '_id',
  justOne: true,
});

// Virtual for client details
feedbackSchema.virtual('client', {
  ref: 'User',
  localField: 'clientId',
  foreignField: '_id',
  justOne: true,
});

// Virtual for average rating
feedbackSchema.virtual('averageRating').get(function () {
  return (this.satisfactionRating + this.communicationRating) / 2;
});

// Method to check if feedback is recent (within last 7 days)
feedbackSchema.methods.isRecent = function (): boolean {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  return this.submittedAt >= sevenDaysAgo;
};

// Method to check if feedback is positive
feedbackSchema.methods.isPositive = function (): boolean {
  return this.satisfactionRating >= 4 && this.communicationRating >= 4;
};

// Method to check if feedback is negative
feedbackSchema.methods.isNegative = function (): boolean {
  return this.satisfactionRating <= 2 || this.communicationRating <= 2;
};

// Static method to find feedback by project
feedbackSchema.statics.findByProject = function (projectId: string, limit?: number) {
  const query = this.find({ projectId })
    .populate('client', 'name email company')
    .sort({ weekStartDate: -1 });
  
  if (limit) {
    query.limit(limit);
  }
  
  return query;
};

// Static method to find recent feedback for a project
feedbackSchema.statics.findRecentByProject = function (projectId: string, weeks = 4) {
  const weeksAgo = new Date();
  weeksAgo.setDate(weeksAgo.getDate() - (weeks * 7));
  
  return this.find({
    projectId,
    weekStartDate: { $gte: weeksAgo },
  })
    .populate('client', 'name email company')
    .sort({ weekStartDate: -1 });
};

// Static method to find flagged issues
feedbackSchema.statics.findFlaggedIssues = function (projectId?: string) {
  const query: any = { issueFlag: true };
  
  if (projectId) {
    query.projectId = projectId;
  }
  
  return this.find(query)
    .populate('project', 'name status')
    .populate('client', 'name email company')
    .sort({ submittedAt: -1 });
};

// Static method to get average satisfaction for a project
feedbackSchema.statics.getAverageSatisfaction = async function (projectId: string, weeks = 4) {
  const weeksAgo = new Date();
  weeksAgo.setDate(weeksAgo.getDate() - (weeks * 7));
  
  const result = await this.aggregate([
    {
      $match: {
        projectId: new mongoose.Types.ObjectId(projectId),
        weekStartDate: { $gte: weeksAgo },
      },
    },
    {
      $group: {
        _id: null,
        avgSatisfaction: { $avg: '$satisfactionRating' },
        avgCommunication: { $avg: '$communicationRating' },
      },
    },
  ]);
  
  return result.length > 0 ? result[0] : { avgSatisfaction: 0, avgCommunication: 0 };
};

// Static method to find pending feedback for a client
feedbackSchema.statics.findPendingByClient = async function (clientId: string) {
  const Project = mongoose.model('Project');
  
  // Find projects where client is assigned
  const projects = await Project.find({ 
    clientId,
    status: { $ne: 'completed' },
  });
  
  const projectIds = projects.map(p => p._id);
  
  // Get current week start date
  const currentWeekStart = new Date();
  currentWeekStart.setDate(currentWeekStart.getDate() - currentWeekStart.getDay());
  currentWeekStart.setHours(0, 0, 0, 0);
  
  // Find which projects already have feedback for current week
  const submittedFeedback = await this.find({
    projectId: { $in: projectIds },
    clientId,
    weekStartDate: currentWeekStart,
  });
  
  const submittedProjectIds = submittedFeedback.map(f => f.projectId.toString());
  
  // Return projects without feedback for current week
  return projects.filter(p => !submittedProjectIds.includes(p._id.toString()));
};

// Static method to get feedback statistics
feedbackSchema.statics.getStatistics = async function (projectId: string) {
  const feedback = await this.find({ projectId });
  
  if (feedback.length === 0) {
    return {
      total: 0,
      avgSatisfaction: 0,
      avgCommunication: 0,
      flaggedCount: 0,
      positiveCount: 0,
      negativeCount: 0,
    };
  }
  
  const stats = {
    total: feedback.length,
    avgSatisfaction: feedback.reduce((sum, f) => sum + f.satisfactionRating, 0) / feedback.length,
    avgCommunication: feedback.reduce((sum, f) => sum + f.communicationRating, 0) / feedback.length,
    flaggedCount: feedback.filter(f => f.issueFlag).length,
    positiveCount: feedback.filter(f => f.satisfactionRating >= 4 && f.communicationRating >= 4).length,
    negativeCount: feedback.filter(f => f.satisfactionRating <= 2 || f.communicationRating <= 2).length,
  };
  
  return stats;
};

// Pre-save middleware to validate client is assigned to project
feedbackSchema.pre('save', async function (next) {
  if (this.isNew || this.isModified('projectId') || this.isModified('clientId')) {
    const Project = mongoose.model('Project');
    const project = await Project.findById(this.projectId);
    
    if (!project) {
      throw new Error('Project not found');
    }
    
    if (project.clientId.toString() !== this.clientId.toString()) {
      throw new Error('Client is not assigned to this project');
    }
  }
  
  next();
});

const Feedback: Model<IFeedback> = mongoose.model<IFeedback>('Feedback', feedbackSchema);

export default Feedback;