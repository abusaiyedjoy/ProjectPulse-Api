import mongoose, { Schema, Document, Model } from 'mongoose';
import { ActivityType } from '../config/constants';

export interface ITimeline extends Document {
  projectId: mongoose.Types.ObjectId;
  activityType: ActivityType;
  description: string;
  performedBy?: mongoose.Types.ObjectId;
  metadata?: Record<string, any>;
  timestamp: Date;
  createdAt: Date;
}

const timelineSchema = new Schema<ITimeline>(
  {
    projectId: {
      type: Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Project ID is required'],
    },
    activityType: {
      type: String,
      enum: Object.values(ActivityType),
      required: [true, 'Activity type is required'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    performedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    metadata: {
      type: Schema.Types.Mixed,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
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
timelineSchema.index({ projectId: 1, timestamp: -1 });
timelineSchema.index({ activityType: 1 });
timelineSchema.index({ performedBy: 1 });
timelineSchema.index({ timestamp: -1 });

// Virtual for project details
timelineSchema.virtual('project', {
  ref: 'Project',
  localField: 'projectId',
  foreignField: '_id',
  justOne: true,
});

// Virtual for user details
timelineSchema.virtual('user', {
  ref: 'User',
  localField: 'performedBy',
  foreignField: '_id',
  justOne: true,
});

// Virtual for time ago
timelineSchema.virtual('timeAgo').get(function () {
  const now = new Date();
  const diff = now.getTime() - this.timestamp.getTime();
  
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const weeks = Math.floor(days / 7);
  const months = Math.floor(days / 30);
  
  if (months > 0) return `${months} month${months > 1 ? 's' : ''} ago`;
  if (weeks > 0) return `${weeks} week${weeks > 1 ? 's' : ''} ago`;
  if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
  if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  return 'Just now';
});

// Static method to find timeline by project
timelineSchema.statics.findByProject = function (projectId: string, limit?: number) {
  const query = this.find({ projectId })
    .populate('performedBy', 'name email role')
    .sort({ timestamp: -1 });
  
  if (limit) {
    query.limit(limit);
  }
  
  return query;
};

// Static method to find recent activities
timelineSchema.statics.findRecent = function (limit = 20) {
  return this.find()
    .populate('project', 'name status')
    .populate('performedBy', 'name email role')
    .sort({ timestamp: -1 })
    .limit(limit);
};

// Static method to find activities by type
timelineSchema.statics.findByType = function (activityType: ActivityType, projectId?: string) {
  const query: any = { activityType };
  
  if (projectId) {
    query.projectId = projectId;
  }
  
  return this.find(query)
    .populate('project', 'name status')
    .populate('performedBy', 'name email role')
    .sort({ timestamp: -1 });
};

// Static method to find activities by user
timelineSchema.statics.findByUser = function (userId: string, limit?: number) {
  const query = this.find({ performedBy: userId })
    .populate('project', 'name status')
    .sort({ timestamp: -1 });
  
  if (limit) {
    query.limit(limit);
  }
  
  return query;
};

// Static method to create activity log
timelineSchema.statics.createActivity = async function (data: {
  projectId: string;
  activityType: ActivityType;
  description: string;
  performedBy?: string;
  metadata?: Record<string, any>;
}) {
  return this.create({
    projectId: data.projectId,
    activityType: data.activityType,
    description: data.description,
    performedBy: data.performedBy || null,
    metadata: data.metadata || {},
    timestamp: new Date(),
  });
};

// Static method to get activity statistics
timelineSchema.statics.getStatistics = async function (projectId?: string) {
  const match: any = {};
  
  if (projectId) {
    match.projectId = new mongoose.Types.ObjectId(projectId);
  }
  
  const result = await this.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$activityType',
        count: { $sum: 1 },
      },
    },
  ]);
  
  const stats: Record<string, number> = {};
  
  result.forEach(r => {
    stats[r._id] = r.count;
  });
  
  return stats;
};

// Static method to get timeline for date range
timelineSchema.statics.findByDateRange = function (
  projectId: string,
  startDate: Date,
  endDate: Date
) {
  return this.find({
    projectId,
    timestamp: {
      $gte: startDate,
      $lte: endDate,
    },
  })
    .populate('performedBy', 'name email role')
    .sort({ timestamp: -1 });
};

const Timeline: Model<ITimeline> = mongoose.model<ITimeline>('Timeline', timelineSchema);

export default Timeline;