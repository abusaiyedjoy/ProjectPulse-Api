import mongoose, { Schema, Document, Model } from 'mongoose';
import { CONFIDENCE_MIN, CONFIDENCE_MAX, COMPLETION_MIN, COMPLETION_MAX } from '../config/constants';

export interface ICheckIn extends Document {
  projectId: mongoose.Types.ObjectId;
  employeeId: mongoose.Types.ObjectId;
  weekStartDate: Date;
  progressSummary: string;
  blockers?: string;
  confidenceLevel: number;
  estimatedCompletion: number;
  submittedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const checkInSchema = new Schema<ICheckIn>(
  {
    projectId: {
      type: Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Project ID is required'],
    },
    employeeId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Employee ID is required'],
    },
    weekStartDate: {
      type: Date,
      required: [true, 'Week start date is required'],
    },
    progressSummary: {
      type: String,
      required: [true, 'Progress summary is required'],
      trim: true,
      minlength: [10, 'Progress summary must be at least 10 characters long'],
      maxlength: [2000, 'Progress summary cannot exceed 2000 characters'],
    },
    blockers: {
      type: String,
      trim: true,
      maxlength: [1000, 'Blockers description cannot exceed 1000 characters'],
    },
    confidenceLevel: {
      type: Number,
      required: [true, 'Confidence level is required'],
      min: [CONFIDENCE_MIN, `Confidence level must be at least ${CONFIDENCE_MIN}`],
      max: [CONFIDENCE_MAX, `Confidence level cannot exceed ${CONFIDENCE_MAX}`],
    },
    estimatedCompletion: {
      type: Number,
      required: [true, 'Estimated completion percentage is required'],
      min: [COMPLETION_MIN, `Completion must be at least ${COMPLETION_MIN}%`],
      max: [COMPLETION_MAX, `Completion cannot exceed ${COMPLETION_MAX}%`],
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
checkInSchema.index({ projectId: 1, weekStartDate: -1 });
checkInSchema.index({ employeeId: 1, weekStartDate: -1 });
checkInSchema.index({ projectId: 1, employeeId: 1, weekStartDate: 1 }, { unique: true });
checkInSchema.index({ submittedAt: -1 });
checkInSchema.index({ confidenceLevel: 1 });

// Virtual for project details
checkInSchema.virtual('project', {
  ref: 'Project',
  localField: 'projectId',
  foreignField: '_id',
  justOne: true,
});

// Virtual for employee details
checkInSchema.virtual('employee', {
  ref: 'User',
  localField: 'employeeId',
  foreignField: '_id',
  justOne: true,
});

// Method to check if check-in is recent (within last 7 days)
checkInSchema.methods.isRecent = function (): boolean {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  return this.submittedAt >= sevenDaysAgo;
};

// Method to get week number
checkInSchema.methods.getWeekNumber = function (): number {
  const startDate = new Date(this.weekStartDate);
  const oneJan = new Date(startDate.getFullYear(), 0, 1);
  const numberOfDays = Math.floor((startDate.getTime() - oneJan.getTime()) / (24 * 60 * 60 * 1000));
  return Math.ceil((startDate.getDay() + 1 + numberOfDays) / 7);
};

// Static method to find check-ins by project
checkInSchema.statics.findByProject = function (projectId: string, limit?: number) {
  const query = this.find({ projectId })
    .populate('employee', 'name email department position')
    .sort({ weekStartDate: -1 });
  
  if (limit) {
    query.limit(limit);
  }
  
  return query;
};

// Static method to find recent check-ins for a project
checkInSchema.statics.findRecentByProject = function (projectId: string, weeks = 4) {
  const weeksAgo = new Date();
  weeksAgo.setDate(weeksAgo.getDate() - (weeks * 7));
  
  return this.find({
    projectId,
    weekStartDate: { $gte: weeksAgo },
  })
    .populate('employee', 'name email department position')
    .sort({ weekStartDate: -1 });
};

// Static method to find pending check-ins for an employee
checkInSchema.statics.findPendingByEmployee = function (employeeId: string) {
  const Project = mongoose.model('Project');
  
  // This is a complex query that would need to check which projects
  // the employee is assigned to and haven't submitted check-ins for current week
  const currentWeekStart = new Date();
  currentWeekStart.setDate(currentWeekStart.getDate() - currentWeekStart.getDay());
  currentWeekStart.setHours(0, 0, 0, 0);
  
  return Project.find({ 
    employeeIds: employeeId,
    status: { $ne: 'completed' },
  }).then(async (projects) => {
    const projectIds = projects.map(p => p._id);
    
    const submittedCheckIns = await this.find({
      projectId: { $in: projectIds },
      employeeId,
      weekStartDate: currentWeekStart,
    });
    
    const submittedProjectIds = submittedCheckIns.map(c => c.projectId.toString());
    
    return projects.filter(p => !submittedProjectIds.includes(p._id.toString()));
  });
};

// Static method to get average confidence for a project
checkInSchema.statics.getAverageConfidence = async function (projectId: string, weeks = 4) {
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
        avgConfidence: { $avg: '$confidenceLevel' },
      },
    },
  ]);
  
  return result.length > 0 ? result[0].avgConfidence : 0;
};

// Pre-save middleware to validate employee is assigned to project
checkInSchema.pre('save', async function (next) {
  if (this.isNew || this.isModified('projectId') || this.isModified('employeeId')) {
    const Project = mongoose.model('Project');
    const project = await Project.findById(this.projectId);
    
    if (!project) {
      throw new Error('Project not found');
    }
    
    const isAssigned = project.employeeIds.some(
      (id: any) => id.toString() === this.employeeId.toString()
    );
    
    if (!isAssigned) {
      throw new Error('Employee is not assigned to this project');
    }
  }
  
  next();
});

const CheckIn: Model<ICheckIn> = mongoose.model<ICheckIn>('CheckIn', checkInSchema);

export default CheckIn;