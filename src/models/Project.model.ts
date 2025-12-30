import mongoose, { Schema, Document, Model } from 'mongoose';
import { ProjectStatus } from '../config/constants';

export interface IProject extends Document {
  name: string;
  description: string;
  startDate: Date;
  endDate: Date;
  status: ProjectStatus;
  clientId: mongoose.Types.ObjectId;
  employeeIds: mongoose.Types.ObjectId[];
  healthScore?: number;
  lastHealthScoreUpdate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const projectSchema = new Schema<IProject>(
  {
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      minlength: [3, 'Project name must be at least 3 characters long'],
      maxlength: [200, 'Project name cannot exceed 200 characters'],
    },
    description: {
      type: String,
      required: [true, 'Project description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters long'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required'],
      validate: {
        validator: function (this: IProject, value: Date) {
          return value > this.startDate;
        },
        message: 'End date must be after start date',
      },
    },
    status: {
      type: String,
      enum: Object.values(ProjectStatus),
      default: ProjectStatus.ON_TRACK,
    },
    clientId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Client is required'],
    },
    employeeIds: [{
      type: Schema.Types.ObjectId,
      ref: 'User',
    }],
    healthScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 100,
    },
    lastHealthScoreUpdate: {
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
projectSchema.index({ status: 1 });
projectSchema.index({ clientId: 1 });
projectSchema.index({ employeeIds: 1 });
projectSchema.index({ startDate: 1, endDate: 1 });
projectSchema.index({ healthScore: 1 });
projectSchema.index({ createdAt: -1 });

// Compound indexes
projectSchema.index({ status: 1, healthScore: 1 });
projectSchema.index({ clientId: 1, status: 1 });

// Virtual for client details
projectSchema.virtual('client', {
  ref: 'User',
  localField: 'clientId',
  foreignField: '_id',
  justOne: true,
});

// Virtual for employee details
projectSchema.virtual('employees', {
  ref: 'User',
  localField: 'employeeIds',
  foreignField: '_id',
});

// Virtual for check-ins
projectSchema.virtual('checkIns', {
  ref: 'CheckIn',
  localField: '_id',
  foreignField: 'projectId',
});

// Virtual for feedback
projectSchema.virtual('feedback', {
  ref: 'Feedback',
  localField: '_id',
  foreignField: 'projectId',
});

// Virtual for risks
projectSchema.virtual('risks', {
  ref: 'Risk',
  localField: '_id',
  foreignField: 'projectId',
});

// Method to check if project is overdue
projectSchema.methods.isOverdue = function (): boolean {
  return new Date() > this.endDate && this.status !== ProjectStatus.COMPLETED;
};

// Method to get project duration in days
projectSchema.methods.getDuration = function (): number {
  const diffTime = Math.abs(this.endDate.getTime() - this.startDate.getTime());
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

// Method to get days remaining
projectSchema.methods.getDaysRemaining = function (): number {
  const today = new Date();
  if (today > this.endDate) return 0;
  const diffTime = this.endDate.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

// Method to get completion percentage based on time
projectSchema.methods.getTimeBasedCompletion = function (): number {
  const today = new Date();
  const totalTime = this.endDate.getTime() - this.startDate.getTime();
  const elapsedTime = today.getTime() - this.startDate.getTime();
  
  if (elapsedTime <= 0) return 0;
  if (elapsedTime >= totalTime) return 100;
  
  return Math.round((elapsedTime / totalTime) * 100);
};

// Static method to find projects by client
projectSchema.statics.findByClient = function (clientId: string) {
  return this.find({ clientId })
    .populate('client', 'name email company')
    .populate('employees', 'name email department position')
    .sort({ createdAt: -1 });
};

// Static method to find projects by employee
projectSchema.statics.findByEmployee = function (employeeId: string) {
  return this.find({ employeeIds: employeeId })
    .populate('client', 'name email company')
    .populate('employees', 'name email department position')
    .sort({ createdAt: -1 });
};

// Static method to find active projects
projectSchema.statics.findActive = function () {
  return this.find({ 
    status: { $ne: ProjectStatus.COMPLETED } 
  })
    .populate('client', 'name email company')
    .populate('employees', 'name email department position')
    .sort({ healthScore: 1, endDate: 1 });
};

// Static method to find critical projects
projectSchema.statics.findCritical = function () {
  return this.find({ 
    status: ProjectStatus.CRITICAL 
  })
    .populate('client', 'name email company')
    .populate('employees', 'name email department position')
    .sort({ healthScore: 1 });
};

// Pre-save middleware to validate employee and client roles
projectSchema.pre('save', async function (next) {
  if (this.isModified('clientId') || this.isModified('employeeIds')) {
    const User = mongoose.model('User');
    
    // Validate client
    if (this.clientId) {
      const client = await User.findById(this.clientId);
      if (!client || client.role !== 'client') {
        throw new Error('Invalid client ID');
      }
    }
    
    // Validate employees
    if (this.employeeIds && this.employeeIds.length > 0) {
      const employees = await User.find({ 
        _id: { $in: this.employeeIds } 
      });
      
      const invalidEmployees = employees.filter(emp => emp.role !== 'employee');
      if (invalidEmployees.length > 0) {
        throw new Error('All assigned team members must be employees');
      }
    }
  }
  
  next();
});

const Project: Model<IProject> = mongoose.model<IProject>('Project', projectSchema);

export default Project;