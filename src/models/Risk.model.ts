import mongoose, { Schema, Document, Model } from 'mongoose';
import { RiskSeverity, RiskStatus } from '../config/constants';

export interface IRisk extends Document {
  projectId: mongoose.Types.ObjectId;
  reportedBy: mongoose.Types.ObjectId;
  title: string;
  description: string;
  severity: RiskSeverity;
  status: RiskStatus;
  mitigationPlan?: string;
  resolvedAt?: Date;
  resolvedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const riskSchema = new Schema<IRisk>(
  {
    projectId: {
      type: Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Project ID is required'],
    },
    reportedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reported by user ID is required'],
    },
    title: {
      type: String,
      required: [true, 'Risk title is required'],
      trim: true,
      minlength: [5, 'Title must be at least 5 characters long'],
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      required: [true, 'Risk description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters long'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    severity: {
      type: String,
      enum: Object.values(RiskSeverity),
      required: [true, 'Risk severity is required'],
      default: RiskSeverity.MEDIUM,
    },
    status: {
      type: String,
      enum: Object.values(RiskStatus),
      default: RiskStatus.OPEN,
    },
    mitigationPlan: {
      type: String,
      trim: true,
      maxlength: [2000, 'Mitigation plan cannot exceed 2000 characters'],
    },
    resolvedAt: {
      type: Date,
    },
    resolvedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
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
riskSchema.index({ projectId: 1, status: 1 });
riskSchema.index({ severity: 1, status: 1 });
riskSchema.index({ reportedBy: 1 });
riskSchema.index({ createdAt: -1 });

// Compound indexes
riskSchema.index({ projectId: 1, severity: 1, status: 1 });

// Virtual for project details
riskSchema.virtual('project', {
  ref: 'Project',
  localField: 'projectId',
  foreignField: '_id',
  justOne: true,
});

// Virtual for reporter details
riskSchema.virtual('reporter', {
  ref: 'User',
  localField: 'reportedBy',
  foreignField: '_id',
  justOne: true,
});

// Virtual for resolver details
riskSchema.virtual('resolver', {
  ref: 'User',
  localField: 'resolvedBy',
  foreignField: '_id',
  justOne: true,
});

// Virtual for days since creation
riskSchema.virtual('daysOpen').get(function () {
  const endDate = this.resolvedAt || new Date();
  const diffTime = Math.abs(endDate.getTime() - this.createdAt.getTime());
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

// Method to check if risk is open
riskSchema.methods.isOpen = function (): boolean {
  return this.status === RiskStatus.OPEN || this.status === RiskStatus.IN_PROGRESS;
};

// Method to check if risk is critical (high severity and open)
riskSchema.methods.isCritical = function (): boolean {
  return this.severity === RiskSeverity.HIGH && this.isOpen();
};

// Method to mark risk as resolved
riskSchema.methods.markAsResolved = async function (userId: string) {
  this.status = RiskStatus.RESOLVED;
  this.resolvedAt = new Date();
  this.resolvedBy = new mongoose.Types.ObjectId(userId);
  return this.save();
};

// Method to get severity priority (for sorting)
riskSchema.methods.getSeverityPriority = function (): number {
  const priorities = {
    [RiskSeverity.HIGH]: 3,
    [RiskSeverity.MEDIUM]: 2,
    [RiskSeverity.LOW]: 1,
  };
  return priorities[this.severity] || 0;
};

// Static method to find risks by project
riskSchema.statics.findByProject = function (projectId: string, status?: RiskStatus) {
  const query: any = { projectId };
  
  if (status) {
    query.status = status;
  }
  
  return this.find(query)
    .populate('reportedBy', 'name email department position')
    .populate('resolvedBy', 'name email')
    .sort({ severity: -1, createdAt: -1 });
};

// Static method to find open risks
riskSchema.statics.findOpenRisks = function (projectId?: string) {
  const query: any = { 
    status: { $in: [RiskStatus.OPEN, RiskStatus.IN_PROGRESS] } 
  };
  
  if (projectId) {
    query.projectId = projectId;
  }
  
  return this.find(query)
    .populate('project', 'name status')
    .populate('reportedBy', 'name email department position')
    .sort({ severity: -1, createdAt: -1 });
};

// Static method to find high severity risks
riskSchema.statics.findHighSeverityRisks = function (projectId?: string) {
  const query: any = { 
    severity: RiskSeverity.HIGH,
    status: { $in: [RiskStatus.OPEN, RiskStatus.IN_PROGRESS] },
  };
  
  if (projectId) {
    query.projectId = projectId;
  }
  
  return this.find(query)
    .populate('project', 'name status')
    .populate('reportedBy', 'name email department position')
    .sort({ createdAt: -1 });
};

// Static method to find projects with high risks
riskSchema.statics.findHighRiskProjects = async function () {
  const highRisks = await this.aggregate([
    {
      $match: {
        severity: RiskSeverity.HIGH,
        status: { $in: [RiskStatus.OPEN, RiskStatus.IN_PROGRESS] },
      },
    },
    {
      $group: {
        _id: '$projectId',
        riskCount: { $sum: 1 },
        highestSeverity: { $max: '$severity' },
      },
    },
    {
      $sort: { riskCount: -1 },
    },
  ]);
  
  const Project = mongoose.model('Project');
  const projectIds = highRisks.map(r => r._id);
  
  const projects = await Project.find({ _id: { $in: projectIds } })
    .populate('client', 'name email company')
    .populate('employees', 'name email');
  
  return projects.map(project => {
    const riskData = highRisks.find(r => r._id.toString() === project._id.toString());
    return {
      ...project.toObject(),
      highRiskCount: riskData?.riskCount || 0,
    };
  });
};

// Static method to get risk statistics for a project
riskSchema.statics.getStatistics = async function (projectId: string) {
  const risks = await this.find({ projectId });
  
  if (risks.length === 0) {
    return {
      total: 0,
      open: 0,
      inProgress: 0,
      resolved: 0,
      closed: 0,
      high: 0,
      medium: 0,
      low: 0,
    };
  }
  
  const stats = {
    total: risks.length,
    open: risks.filter(r => r.status === RiskStatus.OPEN).length,
    inProgress: risks.filter(r => r.status === RiskStatus.IN_PROGRESS).length,
    resolved: risks.filter(r => r.status === RiskStatus.RESOLVED).length,
    closed: risks.filter(r => r.status === RiskStatus.CLOSED).length,
    high: risks.filter(r => r.severity === RiskSeverity.HIGH).length,
    medium: risks.filter(r => r.severity === RiskSeverity.MEDIUM).length,
    low: risks.filter(r => r.severity === RiskSeverity.LOW).length,
  };
  
  return stats;
};

// Static method to get risk count by severity for a project
riskSchema.statics.countBySeverity = async function (projectId: string) {
  const result = await this.aggregate([
    {
      $match: {
        projectId: new mongoose.Types.ObjectId(projectId),
        status: { $in: [RiskStatus.OPEN, RiskStatus.IN_PROGRESS] },
      },
    },
    {
      $group: {
        _id: '$severity',
        count: { $sum: 1 },
      },
    },
  ]);
  
  const counts = {
    [RiskSeverity.HIGH]: 0,
    [RiskSeverity.MEDIUM]: 0,
    [RiskSeverity.LOW]: 0,
  };
  
  result.forEach(r => {
    counts[r._id as RiskSeverity] = r.count;
  });
  
  return counts;
};

// Pre-save middleware to set resolvedAt when status changes to resolved
riskSchema.pre('save', function (next) {
  if (this.isModified('status')) {
    if (this.status === RiskStatus.RESOLVED && !this.resolvedAt) {
      this.resolvedAt = new Date();
    }
  }
  next();
});

const Risk: Model<IRisk> = mongoose.model<IRisk>('Risk', riskSchema);

export default Risk;