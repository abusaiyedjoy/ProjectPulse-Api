import mongoose, { Schema, Document, Model } from 'mongoose';
import { NotificationType } from '../config/constants';

export interface INotification extends Document {
  userId: mongoose.Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  relatedProject?: mongoose.Types.ObjectId;
  relatedEntity?: {
    type: string;
    id: mongoose.Types.ObjectId;
  };
  isRead: boolean;
  readAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
    },
    type: {
      type: String,
      enum: Object.values(NotificationType),
      required: [true, 'Notification type is required'],
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    message: {
      type: String,
      required: [true, 'Message is required'],
      trim: true,
      maxlength: [1000, 'Message cannot exceed 1000 characters'],
    },
    relatedProject: {
      type: Schema.Types.ObjectId,
      ref: 'Project',
    },
    relatedEntity: {
      type: {
        type: String,
        enum: ['checkin', 'feedback', 'risk', 'project', 'user'],
      },
      id: Schema.Types.ObjectId,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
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
notificationSchema.index({ userId: 1, isRead: 1 });
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ type: 1 });
notificationSchema.index({ relatedProject: 1 });

// Virtual for user details
notificationSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});

// Virtual for project details
notificationSchema.virtual('project', {
  ref: 'Project',
  localField: 'relatedProject',
  foreignField: '_id',
  justOne: true,
});

// Method to mark as read
notificationSchema.methods.markAsRead = async function () {
  if (!this.isRead) {
    this.isRead = true;
    this.readAt = new Date();
    return this.save();
  }
  return this;
};

// Static method to find unread notifications
notificationSchema.statics.findUnread = function (userId: string) {
  return this.find({ userId, isRead: false })
    .populate('relatedProject', 'name status')
    .sort({ createdAt: -1 });
};

// Static method to find all notifications for a user
notificationSchema.statics.findByUser = function (userId: string, limit?: number) {
  const query = this.find({ userId })
    .populate('relatedProject', 'name status')
    .sort({ createdAt: -1 });
  
  if (limit) {
    query.limit(limit);
  }
  
  return query;
};

// Static method to mark all as read for a user
notificationSchema.statics.markAllAsRead = async function (userId: string) {
  return this.updateMany(
    { userId, isRead: false },
    { 
      $set: { 
        isRead: true, 
        readAt: new Date() 
      } 
    }
  );
};

// Static method to create notification
notificationSchema.statics.createNotification = async function (data: {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  relatedProject?: string;
  relatedEntity?: {
    type: string;
    id: string;
  };
}) {
  return this.create({
    userId: data.userId,
    type: data.type,
    title: data.title,
    message: data.message,
    relatedProject: data.relatedProject || null,
    relatedEntity: data.relatedEntity || null,
  });
};

// Static method to get unread count
notificationSchema.statics.getUnreadCount = async function (userId: string) {
  return this.countDocuments({ userId, isRead: false });
};

// Static method to delete old read notifications (cleanup)
notificationSchema.statics.deleteOldRead = async function (daysOld = 30) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysOld);
  
  return this.deleteMany({
    isRead: true,
    readAt: { $lt: cutoffDate },
  });
};

const Notification: Model<INotification> = mongoose.model<INotification>(
  'Notification',
  notificationSchema
);

export default Notification;